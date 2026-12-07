using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Purchase;
using SmartMart.Application.Interfaces.Purchase;
using SmartMart.Domain.Entities.Purchase;
using SmartMart.Domain.Entities.Stock;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Purchase
{
    public class PurchaseReturnService : IPurchaseReturnService
    {
        private readonly AppDbContext _db;

        public PurchaseReturnService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<PurchaseReturnDto>>> GetAllAsync()
        {
            var list = await _db.PurchaseReturns.AsNoTracking()
                .Include(r => r.Purchase)
                .Include(r => r.Supplier)
                .Include(r => r.Details).ThenInclude(d => d.Product)
                .Where(r => !r.IsDeleted)
                .OrderByDescending(r => r.ReturnDate)
                .Select(r => MapToDto(r))
                .ToListAsync();

            return ApiResponse<List<PurchaseReturnDto>>.Ok(list);
        }

        public async Task<ApiResponse<PurchaseReturnDto>> GetByIdAsync(int id)
        {
            var r = await _db.PurchaseReturns.AsNoTracking()
                .Include(x => x.Purchase)
                .Include(x => x.Supplier)
                .Include(x => x.Details).ThenInclude(d => d.Product)
                .FirstOrDefaultAsync(x => x.PurchaseReturnId == id);

            if (r == null) return ApiResponse<PurchaseReturnDto>.Fail("Purchase return not found.");
            return ApiResponse<PurchaseReturnDto>.Ok(MapToDto(r));
        }

        public async Task<ApiResponse<PurchaseReturnDto>> CreateAsync(CreatePurchaseReturnDto dto, string? userName = null)
        {
            if (dto.ReturnDetails == null || dto.ReturnDetails.Count == 0)
                return ApiResponse<PurchaseReturnDto>.Fail("Please add at least one item to return.");

            var purchase = await _db.Purchases
                .Include(p => p.PurchaseDetails)
                .Include(p => p.Supplier)
                .FirstOrDefaultAsync(p => p.PurchaseId == dto.PurchaseId);

            if (purchase == null) return ApiResponse<PurchaseReturnDto>.Fail("Purchase record not found.");
            if (purchase.Status == PurchaseStatus.Cancelled)
                return ApiResponse<PurchaseReturnDto>.Fail("Cannot create a return for a cancelled purchase.");

            var alreadyReturned = await _db.PurchaseReturnDetails
                .Where(d => d.PurchaseReturn.PurchaseId == dto.PurchaseId &&
                            !d.PurchaseReturn.IsDeleted &&
                            d.PurchaseReturn.Status != 2 &&
                            d.PurchaseReturn.Status != 3)
                .GroupBy(d => d.ProductId)
                .Select(g => new { ProductId = g.Key, Qty = g.Sum(x => x.ReturnQuantity) })
                .ToDictionaryAsync(x => x.ProductId, x => x.Qty);

            foreach (var item in dto.ReturnDetails)
            {
                if (item.ReturnQuantity <= 0)
                    return ApiResponse<PurchaseReturnDto>.Fail("Return quantity must be greater than 0.");

                var purchasedQty = purchase.PurchaseDetails
                    .Where(d => d.ProductId == item.ProductId)
                    .Sum(d => d.Quantity);

                if (purchasedQty == 0)
                    return ApiResponse<PurchaseReturnDto>.Fail($"Product ID {item.ProductId} is not part of this purchase.");

                var returnedQty = alreadyReturned.GetValueOrDefault(item.ProductId, 0);
                var availableQty = purchasedQty - returnedQty;
                if (item.ReturnQuantity > availableQty)
                    return ApiResponse<PurchaseReturnDto>.Fail($"Only {availableQty} unit(s) available to return for Product ID {item.ProductId}.");
            }

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                var returnNumber = await GenerateReturnNumberAsync();
                var pr = new PurchaseReturn
                {
                    ReturnNumber = returnNumber,
                    PurchaseId = purchase.PurchaseId,
                    SupplierId = purchase.SupplierId,
                    ReturnDate = DateTime.UtcNow,
                    ReturnType = dto.ReturnType,
                    Status = 0, // Pending
                    RefundMethod = dto.RefundMethod,
                    ReasonNote = dto.ReasonNote,
                    CreatedAt = DateTime.UtcNow
                };

                decimal totalAmount = 0;
                foreach (var item in dto.ReturnDetails)
                {
                    var purchasedLine = purchase.PurchaseDetails.First(d => d.ProductId == item.ProductId);
                    var unitCost = purchasedLine.UnitCost;
                    var lineAmount = item.ReturnAmount > 0 ? item.ReturnAmount : item.ReturnQuantity * unitCost;
                    totalAmount += lineAmount;

                    // Reduce stock from product and batches
                    var stockReduced = false;
                    var product = await _db.Products.FindAsync(item.ProductId);
                    if (product != null && product.CurrentStockQty >= item.ReturnQuantity)
                    {
                        var remainingToDeduct = item.ReturnQuantity;
                        var batches = await _db.ProductBatches
                            .Where(b => b.ProductId == item.ProductId && b.RemainingQty > 0)
                            .OrderByDescending(b => b.CreatedAt)
                            .ToListAsync();

                        foreach (var batch in batches)
                        {
                            if (remainingToDeduct <= 0) break;
                            var deduct = Math.Min(batch.RemainingQty, remainingToDeduct);
                            batch.RemainingQty -= deduct;
                            remainingToDeduct -= deduct;
                        }

                        product.CurrentStockQty -= item.ReturnQuantity;
                        stockReduced = true;

                        _db.StockAdjustments.Add(new StockAdjustment
                        {
                            ProductId = item.ProductId,
                            AdjustmentNo = await GenerateAdjustmentNoAsync(),
                            AdjustmentDate = DateTime.UtcNow,
                            AdjustmentType = AdjustmentType.Correction,
                            Quantity = -item.ReturnQuantity,
                            StockAfter = product.CurrentStockQty,
                            ReferenceType = "PurchaseReturn",
                            ReferenceId = purchase.PurchaseId,
                            Reason = $"Purchase Return ({returnNumber})",
                            Note = item.ReasonNote ?? dto.ReasonNote
                        });
                    }

                    pr.Details.Add(new PurchaseReturnDetail
                    {
                        ProductId = item.ProductId,
                        ReturnQuantity = item.ReturnQuantity,
                        UnitCost = unitCost,
                        ReturnAmount = lineAmount,
                        Reason = item.Reason,
                        ReasonNote = item.ReasonNote,
                        Condition = item.Condition,
                        IsStockReduced = stockReduced
                    });
                }

                pr.TotalReturnAmount = totalAmount;
                pr.Histories.Add(new PurchaseReturnHistory
                {
                    PreviousStatus = 0,
                    PreviousStatusDisplay = "Created",
                    NewStatus = 0,
                    NewStatusDisplay = "Pending",
                    Note = string.IsNullOrWhiteSpace(dto.ReasonNote)
                        ? $"Purchase return {returnNumber} created"
                        : dto.ReasonNote,
                    AmountChanged = totalAmount,
                    CreatedAt = DateTime.UtcNow,
                    CreatedBy = string.IsNullOrWhiteSpace(userName) ? "Admin" : userName
                });

                _db.PurchaseReturns.Add(pr);
                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return await GetByIdAsync(pr.PurchaseReturnId);
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<PurchaseReturnDto>.Fail("Failed to create purchase return.");
            }
        }

        public async Task<ApiResponse<bool>> UpdateStatusAsync(int id, UpdatePurchaseReturnStatusDto dto, string? userName = null)
        {
            var pr = await _db.PurchaseReturns
                .Include(r => r.Details)
                .FirstOrDefaultAsync(r => r.PurchaseReturnId == id);

            if (pr == null) return ApiResponse<bool>.Fail("Purchase return not found.");

            var prevStatus = pr.Status;
            if (prevStatus == dto.Status)
                return ApiResponse<bool>.Fail("Return is already in this status.");

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                // Revert reduced stock if rejected (2) or cancelled (3)
                if ((dto.Status == 2 || dto.Status == 3) && pr.Details.Any(d => d.IsStockReduced))
                {
                    foreach (var d in pr.Details.Where(x => x.IsStockReduced))
                    {
                        var product = await _db.Products.FindAsync(d.ProductId);
                        if (product != null)
                        {
                            product.CurrentStockQty += d.ReturnQuantity;
                            _db.StockAdjustments.Add(new StockAdjustment
                            {
                                ProductId = d.ProductId,
                                AdjustmentNo = await GenerateAdjustmentNoAsync(),
                                AdjustmentDate = DateTime.UtcNow,
                                AdjustmentType = AdjustmentType.Correction,
                                Quantity = d.ReturnQuantity,
                                StockAfter = product.CurrentStockQty,
                                ReferenceType = "PurchaseReturnRevert",
                                ReferenceId = pr.PurchaseId,
                                Reason = $"Purchase Return {GetStatusLabel(dto.Status)}",
                                Note = pr.ReturnNumber
                            });
                        }
                        d.IsStockReduced = false;
                    }
                }

                pr.Status = dto.Status;
                _db.PurchaseReturnHistories.Add(new PurchaseReturnHistory
                {
                    PurchaseReturnId = pr.PurchaseReturnId,
                    PreviousStatus = prevStatus,
                    PreviousStatusDisplay = GetStatusLabel(prevStatus),
                    NewStatus = dto.Status,
                    NewStatusDisplay = GetStatusLabel(dto.Status),
                    Note = string.IsNullOrWhiteSpace(dto.Note)
                        ? $"Status updated from {GetStatusLabel(prevStatus)} to {GetStatusLabel(dto.Status)}"
                        : dto.Note,
                    CreatedAt = DateTime.UtcNow,
                    CreatedBy = string.IsNullOrWhiteSpace(userName) ? "Admin" : userName
                });

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();
                return ApiResponse<bool>.Ok(true, $"Return marked as {GetStatusLabel(dto.Status)}.");
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<bool>.Fail("Failed to update return status.");
            }
        }

        public async Task<ApiResponse<bool>> ProcessRefundAsync(int id, string? userName = null)
        {
            var pr = await _db.PurchaseReturns
                .Include(r => r.Purchase)
                .Include(r => r.Supplier)
                .FirstOrDefaultAsync(r => r.PurchaseReturnId == id);

            if (pr == null) return ApiResponse<bool>.Fail("Purchase return not found.");
            if (pr.IsRefundProcessed) return ApiResponse<bool>.Fail("Refund has already been processed.");
            if (pr.Status != 1 && pr.Status != 0)
                return ApiResponse<bool>.Fail("Only Pending or Approved returns can be refunded.");

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                var prevStatus = pr.Status;
                var refundAmt = pr.TotalReturnAmount;

                pr.RefundAmount = refundAmt;
                pr.RefundDate = DateTime.UtcNow;
                pr.RefundTransactionId = $"TXN-{DateTime.UtcNow:yyyyMMddHHmmss}";
                pr.IsRefundProcessed = true;
                pr.Status = 4; // Completed

                if (pr.Purchase != null && pr.Purchase.DueAmount > 0)
                {
                    var dueOffset = Math.Min(pr.Purchase.DueAmount, refundAmt);
                    pr.Purchase.DueAmount -= dueOffset;
                    if (pr.Supplier != null)
                        pr.Supplier.CurrentDue = Math.Max(0, pr.Supplier.CurrentDue - dueOffset);
                }

                _db.PurchaseReturnHistories.Add(new PurchaseReturnHistory
                {
                    PurchaseReturnId = pr.PurchaseReturnId,
                    PreviousStatus = prevStatus,
                    PreviousStatusDisplay = GetStatusLabel(prevStatus),
                    NewStatus = 4,
                    NewStatusDisplay = "Completed",
                    Note = $"Refund of ৳{refundAmt:N2} processed ({pr.RefundTransactionId})",
                    AmountChanged = refundAmt,
                    CreatedAt = DateTime.UtcNow,
                    CreatedBy = string.IsNullOrWhiteSpace(userName) ? "Admin" : userName
                });

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();
                return ApiResponse<bool>.Ok(true, "Supplier refund processed successfully.");
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<bool>.Fail("Failed to process refund.");
            }
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id, string? userName = null)
        {
            var pr = await _db.PurchaseReturns.FindAsync(id);
            if (pr == null) return ApiResponse<bool>.Fail("Purchase return not found.");

            pr.IsDeleted = true;
            _db.PurchaseReturnHistories.Add(new PurchaseReturnHistory
            {
                PurchaseReturnId = pr.PurchaseReturnId,
                PreviousStatus = pr.Status,
                PreviousStatusDisplay = GetStatusLabel(pr.Status),
                NewStatus = pr.Status,
                NewStatusDisplay = "Deleted",
                Note = "Return record moved to archive",
                CreatedAt = DateTime.UtcNow,
                CreatedBy = string.IsNullOrWhiteSpace(userName) ? "Admin" : userName
            });
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Purchase return deleted successfully.");
        }

        public async Task<ApiResponse<bool>> RestoreAsync(int id, string? userName = null)
        {
            var pr = await _db.PurchaseReturns.FindAsync(id);
            if (pr == null) return ApiResponse<bool>.Fail("Purchase return not found.");

            pr.IsDeleted = false;
            _db.PurchaseReturnHistories.Add(new PurchaseReturnHistory
            {
                PurchaseReturnId = pr.PurchaseReturnId,
                PreviousStatus = pr.Status,
                PreviousStatusDisplay = "Deleted",
                NewStatus = pr.Status,
                NewStatusDisplay = GetStatusLabel(pr.Status),
                Note = "Return record restored",
                CreatedAt = DateTime.UtcNow,
                CreatedBy = string.IsNullOrWhiteSpace(userName) ? "Admin" : userName
            });
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Purchase return restored successfully.");
        }

        public async Task<ApiResponse<List<PurchaseReturnHistoryDto>>> GetHistoryAsync(int id)
        {
            var list = await _db.PurchaseReturnHistories.AsNoTracking()
                .Where(h => h.PurchaseReturnId == id)
                .OrderByDescending(h => h.CreatedAt)
                .Select(h => new PurchaseReturnHistoryDto
                {
                    PurchaseReturnHistoryId = h.PurchaseReturnHistoryId,
                    PreviousStatus = h.PreviousStatus,
                    PreviousStatusDisplay = h.PreviousStatusDisplay,
                    NewStatus = h.NewStatus,
                    NewStatusDisplay = h.NewStatusDisplay,
                    Note = h.Note,
                    AmountChanged = h.AmountChanged,
                    CreatedAt = h.CreatedAt,
                    CreatedBy = h.CreatedBy
                })
                .ToListAsync();

            return ApiResponse<List<PurchaseReturnHistoryDto>>.Ok(list);
        }

        public async Task<ApiResponse<bool>> AddNoteAsync(int id, string note, string? userName = null)
        {
            var pr = await _db.PurchaseReturns.FindAsync(id);
            if (pr == null) return ApiResponse<bool>.Fail("Purchase return not found.");

            pr.SupplierNote = note;
            _db.PurchaseReturnHistories.Add(new PurchaseReturnHistory
            {
                PurchaseReturnId = pr.PurchaseReturnId,
                PreviousStatus = pr.Status,
                PreviousStatusDisplay = GetStatusLabel(pr.Status),
                NewStatus = pr.Status,
                NewStatusDisplay = GetStatusLabel(pr.Status),
                Note = note,
                CreatedAt = DateTime.UtcNow,
                CreatedBy = string.IsNullOrWhiteSpace(userName) ? "Admin" : userName
            });

            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Note added successfully.");
        }

        public async Task<ApiResponse<bool>> ValidateAsync(ValidatePurchaseReturnDto dto)
        {
            var purchase = await _db.Purchases
                .Include(p => p.PurchaseDetails)
                .FirstOrDefaultAsync(p => p.PurchaseId == dto.PurchaseId);

            if (purchase == null) return ApiResponse<bool>.Fail("Purchase record not found.");
            if (purchase.Status == PurchaseStatus.Cancelled)
                return ApiResponse<bool>.Fail("Cannot return a cancelled purchase.");

            return ApiResponse<bool>.Ok(true, "Return items validated.");
        }

        private static string GetStatusLabel(int status) => status switch
        {
            0 => "Pending",
            1 => "Approved",
            2 => "Rejected",
            3 => "Cancelled",
            4 => "Completed",
            _ => "Unknown"
        };

        private static PurchaseReturnDto MapToDto(PurchaseReturn r) => new()
        {
            PurchaseReturnId = r.PurchaseReturnId,
            ReturnNumber = r.ReturnNumber,
            PurchaseId = r.PurchaseId,
            PurchaseNo = r.Purchase?.PurchaseNo ?? string.Empty,
            SupplierId = r.SupplierId,
            SupplierName = r.Supplier?.SupplierName ?? string.Empty,
            ReturnDate = r.ReturnDate,
            ReturnType = r.ReturnType,
            Status = r.Status,
            TotalReturnAmount = r.TotalReturnAmount,
            RefundAmount = r.RefundAmount,
            RefundMethod = r.RefundMethod,
            RefundDate = r.RefundDate,
            RefundTransactionId = r.RefundTransactionId,
            IsRefundProcessed = r.IsRefundProcessed,
            ReasonNote = r.ReasonNote,
            SupplierNote = r.SupplierNote,
            IsDeleted = r.IsDeleted,
            Details = r.Details.Select(d => new PurchaseReturnDetailDto
            {
                PurchaseReturnDetailId = d.PurchaseReturnDetailId,
                ProductId = d.ProductId,
                ProductName = d.Product?.ProductName ?? string.Empty,
                ReturnQuantity = d.ReturnQuantity,
                UnitCost = d.UnitCost,
                ReturnAmount = d.ReturnAmount,
                Reason = d.Reason,
                ReasonNote = d.ReasonNote,
                Condition = d.Condition,
                IsStockReduced = d.IsStockReduced
            }).ToList()
        };

        private async Task<string> GenerateReturnNumberAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var count = await _db.PurchaseReturns.CountAsync(x => x.ReturnNumber.Contains(today));
            return $"PR-{today}-{(count + 1):D4}";
        }

        private async Task<string> GenerateAdjustmentNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var count = await _db.StockAdjustments.CountAsync(a => a.AdjustmentNo.Contains(today));
            return $"ADJ-{today}-{(count + 1):D4}";
        }
    }
}
