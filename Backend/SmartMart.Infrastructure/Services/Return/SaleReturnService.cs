using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Return;
using SmartMart.Application.DTOs.StockAdjustmentDtos;
using SmartMart.Application.Interfaces.Return;
using SmartMart.Domain.Entities.Return;
using SmartMart.Domain.Entities.Stock;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Return
{
    public class SaleReturnService : ISaleReturnService
    {
        private readonly AppDbContext _db;
        public SaleReturnService(AppDbContext db) => _db = db;

        // ════════════════════════════════════════════════
        //  GET ALL
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<SaleReturnDto>>> GetAllAsync()
        {
            var list = await _db.SaleReturns.AsNoTracking()
                .Include(r => r.Sale).ThenInclude(s => s.Customer)
                .Include(r => r.SaleReturnDetails).ThenInclude(d => d.Product)
                .OrderByDescending(r => r.ReturnDate)
                .Select(r => MapToDto(r))
                .ToListAsync();

            return ApiResponse<List<SaleReturnDto>>.Ok(list);
        }

        public async Task<ApiResponse<SaleReturnDto>> GetByIdAsync(int id)
        {
            var r = await _db.SaleReturns.AsNoTracking()
                .Include(x => x.Sale).ThenInclude(s => s.Customer)
                .Include(x => x.SaleReturnDetails).ThenInclude(d => d.Product)
                .FirstOrDefaultAsync(x => x.SaleReturnId == id);

            if (r == null) return ApiResponse<SaleReturnDto>.Fail("Return record not found.");
            return ApiResponse<SaleReturnDto>.Ok(MapToDto(r));
        }

        public async Task<ApiResponse<bool>> UpdateStatusAsync(int id, int status, string? note = null)
        {
            var r = await _db.SaleReturns.FindAsync(id);
            if (r == null) return ApiResponse<bool>.Fail("Return record not found.");
            if (!string.IsNullOrWhiteSpace(note))
                r.Reason = note;
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Return status updated successfully.");
        }

        // ════════════════════════════════════════════════
        //  CREATE — বিক্রয় ফেরত
        //
        //  ধাপ:
        //  1. মূল Sale যাচাই (sale exist করে, return qty বিক্রিত qty এর বেশি না)
        //  2. SaleReturn header তৈরি
        //  3. প্রতিটা item এর জন্য FIFO অনুযায়ী batch এ stock ফেরত
        //     (যে batch থেকে বিক্রি হয়েছিল, ঠিক সেগুলোতেই ফেরত — FIFO reverse)
        //  4. Product.CurrentStockQty বৃদ্ধি
        //  5. StockAdjustment log
        //  6. Customer Due কমানো (যদি Credit sale ছিল এবং এখনো বাকি আছে)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<SaleReturnDto>> CreateAsync(CreateSaleReturnDto dto)
        {
            var sale = await _db.Sales
                .Include(s => s.SaleDetails)
                .Include(s => s.Customer)
                .FirstOrDefaultAsync(s => s.SaleId == dto.SaleId);

            if (sale == null) return ApiResponse<SaleReturnDto>.Fail("Sale record not found.");
            if (sale.SaleStatus == SaleStatus.Cancelled)
                return ApiResponse<SaleReturnDto>.Fail("Cannot process return for a cancelled sale.");

            if (dto.Items == null || dto.Items.Count == 0)
                return ApiResponse<SaleReturnDto>.Fail("Please add at least one product.");

            // ── ইতিমধ্যে কতটা return হয়েছে তা বের করা (একই product বারবার return আটকাতে) ──
            var alreadyReturned = await _db.SaleReturnDetails
                .Where(d => d.SaleReturn.SaleId == dto.SaleId)
                .GroupBy(d => d.ProductId)
                .Select(g => new { ProductId = g.Key, Qty = g.Sum(x => x.Quantity) })
                .ToDictionaryAsync(x => x.ProductId, x => x.Qty);

            foreach (var item in dto.Items)
            {
                var soldDetail = sale.SaleDetails.Where(d => d.ProductId == item.ProductId).ToList();
                if (soldDetail.Count == 0)
                    return ApiResponse<SaleReturnDto>.Fail($"Product ID {item.ProductId} is not part of this sale.");

                var totalSoldQty = soldDetail.Sum(d => d.Quantity);
                var alreadyReturnedQty = alreadyReturned.GetValueOrDefault(item.ProductId, 0);
                var availableToReturn = totalSoldQty - alreadyReturnedQty;

                if (item.Quantity > availableToReturn)
                    return ApiResponse<SaleReturnDto>.Fail(
                        $"Maximum {availableToReturn} item(s) can be returned for Product ID {item.ProductId}.");
            }

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                var saleReturn = new SaleReturn
                {
                    SaleId = dto.SaleId,
                    ReturnDate = DateTime.UtcNow,
                    RefundMethod = dto.RefundMethod,
                    Reason = dto.Reason,
                    TotalAmount = 0   // নিচে calculate হবে
                };
                _db.SaleReturns.Add(saleReturn);
                await _db.SaveChangesAsync();

                decimal totalAmount = 0;

                foreach (var item in dto.Items)
                {
                    var soldDetails = sale.SaleDetails
                        .Where(d => d.ProductId == item.ProductId)
                        .OrderBy(d => d.SaleDetailId)   // যে order এ বিক্রি হয়েছিল, সেই order এ ফেরত
                        .ToList();

                    var unitPrice = soldDetails.First().UnitPrice;   // একই product এর দাম same থাকার কথা
                    var remainingToReturn = item.Quantity;

                    // ── FIFO Reverse: যে batch থেকে বিক্রি হয়েছিল, সেগুলোতেই ফেরত ──
                    foreach (var soldDetail in soldDetails)
                    {
                        if (remainingToReturn <= 0) break;

                        var returnQtyFromThisDetail = Math.Min(soldDetail.Quantity, remainingToReturn);

                        if (soldDetail.BatchId.HasValue)
                        {
                            var batch = await _db.ProductBatches.FindAsync(soldDetail.BatchId.Value);
                            if (batch != null)
                                batch.RemainingQty += returnQtyFromThisDetail;
                        }

                        remainingToReturn -= returnQtyFromThisDetail;
                    }

                    // ── SaleReturnDetail তৈরি ──
                    var lineTotal = unitPrice * item.Quantity;
                    _db.SaleReturnDetails.Add(new SaleReturnDetail
                    {
                        SaleReturnId = saleReturn.SaleReturnId,
                        ProductId = item.ProductId,
                        Quantity = item.Quantity,
                        UnitPrice = unitPrice
                    });

                    totalAmount += lineTotal;

                    // ── Product Stock বৃদ্ধি ──
                    var product = await _db.Products.FindAsync(item.ProductId);
                    if (product != null)
                    {
                        product.CurrentStockQty += item.Quantity;

                        _db.StockAdjustments.Add(new StockAdjustment
                        {
                            ProductId = item.ProductId,
                            AdjustmentNo = await GenerateAdjustmentNoAsync(),
                            AdjustmentDate = DateTime.UtcNow,
                            AdjustmentType = AdjustmentType.Correction,
                            Quantity = item.Quantity,   // (+) ফেরত
                            StockAfter = product.CurrentStockQty,
                            ReferenceType = "SaleReturn",
                            ReferenceId = saleReturn.SaleReturnId,
                            Reason = dto.Reason ?? "Sale Return",
                            Note = $"Invoice: {sale.InvoiceNo}"
                        });
                    }
                }

                saleReturn.TotalAmount = totalAmount;

                // ── Customer Due কমানো (যদি বাকি বিক্রয় ছিল) ──
                if (sale.CustomerId.HasValue && sale.DueAmount > 0 && dto.RefundMethod == RefundMethod.Cash)
                {
                    var customer = sale.Customer;
                    if (customer != null)
                    {
                        var deduction = Math.Min(totalAmount, sale.DueAmount);
                        customer.CurrentDue -= deduction;
                        sale.DueAmount -= deduction;
                        if (customer.CurrentDue < 0) customer.CurrentDue = 0;
                    }
                }

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return await GetByIdAsync(saleReturn.SaleReturnId);
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<SaleReturnDto>.Fail("Failed to process return. Please try again.");
            }
        }

        // ════════════════════════════════════════════════
        //  HELPERS
        // ════════════════════════════════════════════════
        private async Task<string> GenerateAdjustmentNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.StockAdjustments.CountAsync(a => a.AdjustmentNo.Contains(today));
            return $"ADJ-{today}-{(countToday + 1):D4}";
        }

        private static SaleReturnDto MapToDto(SaleReturn r) => new()
        {
            SaleReturnId = r.SaleReturnId,
            SaleId = r.SaleId,
            InvoiceNo = r.Sale?.InvoiceNo ?? $"INV-{r.SaleId}",
            ReturnNumber = $"RET-{r.ReturnDate:yyyyMMdd}-{r.SaleReturnId:D4}",
            CustomerId = r.Sale?.CustomerId,
            CustomerName = r.Sale?.Customer?.CustomerName ?? "Walk-in",
            ReturnDate = r.ReturnDate,
            ReturnType = 2,
            Status = 4,
            RefundMethod = r.RefundMethod,
            TotalAmount = r.TotalAmount,
            TotalReturnAmount = r.TotalAmount,
            RefundAmount = r.TotalAmount,
            IsRefundProcessed = true,
            Reason = r.Reason,
            Items = r.SaleReturnDetails.Select(d => new SaleReturnItemDto
            {
                ProductId = d.ProductId,
                ProductName = d.Product?.ProductName ?? $"Product #{d.ProductId}",
                Quantity = d.Quantity,
                UnitPrice = d.UnitPrice
            }).ToList()
        };
    }
}
