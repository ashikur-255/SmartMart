using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Return;
using SmartMart.Application.Interfaces.Return;
using SmartMart.Domain.Entities.Return;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Return
{
    public class RefundService : IRefundService
    {
        private readonly AppDbContext _db;
        public RefundService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<RefundListItemDto>>> GetAllAsync(
            DateTime? fromDate = null,
            DateTime? toDate = null,
            int? method = null,
            string? search = null)
        {
            var query = _db.SaleReturns
                .AsNoTracking()
                .Include(r => r.Sale).ThenInclude(s => s.Customer)
                .Include(r => r.SaleReturnDetails).ThenInclude(d => d.Product)
                .AsQueryable();

            if (fromDate.HasValue)
            {
                var start = fromDate.Value.Date;
                query = query.Where(r => r.ReturnDate >= start);
            }

            if (toDate.HasValue)
            {
                var end = toDate.Value.Date.AddDays(1);
                query = query.Where(r => r.ReturnDate < end);
            }

            if (method.HasValue && method.Value > 0)
            {
                query = query.Where(r => (int)r.RefundMethod == method.Value);
            }

            var records = await query
                .OrderByDescending(r => r.ReturnDate)
                .ToListAsync();

            var items = records.Select(MapToRefundDto).ToList();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var kw = search.Trim().ToLowerInvariant();
                items = items.Where(x =>
                    x.ReturnNumber.ToLowerInvariant().Contains(kw) ||
                    x.InvoiceNo.ToLowerInvariant().Contains(kw) ||
                    x.CustomerName.ToLowerInvariant().Contains(kw) ||
                    x.RefundTransactionId.ToLowerInvariant().Contains(kw) ||
                    x.RefundMethodName.ToLowerInvariant().Contains(kw)
                ).ToList();
            }

            return ApiResponse<List<RefundListItemDto>>.Ok(items);
        }

        public async Task<ApiResponse<RefundListItemDto>> GetByIdAsync(int id)
        {
            var r = await _db.SaleReturns
                .AsNoTracking()
                .Include(x => x.Sale).ThenInclude(s => s.Customer)
                .Include(x => x.SaleReturnDetails).ThenInclude(d => d.Product)
                .FirstOrDefaultAsync(x => x.SaleReturnId == id);

            if (r == null)
                return ApiResponse<RefundListItemDto>.Fail("Refund record not found.");

            return ApiResponse<RefundListItemDto>.Ok(MapToRefundDto(r));
        }

        public async Task<ApiResponse<RefundSummaryDto>> GetSummaryAsync(DateTime? fromDate = null, DateTime? toDate = null)
        {
            var query = _db.SaleReturns
                .AsNoTracking()
                .Include(r => r.Sale).ThenInclude(s => s.Customer)
                .Include(r => r.SaleReturnDetails).ThenInclude(d => d.Product)
                .AsQueryable();

            if (fromDate.HasValue)
            {
                var start = fromDate.Value.Date;
                query = query.Where(r => r.ReturnDate >= start);
            }

            if (toDate.HasValue)
            {
                var end = toDate.Value.Date.AddDays(1);
                query = query.Where(r => r.ReturnDate < end);
            }

            var records = await query.OrderByDescending(r => r.ReturnDate).ToListAsync();
            var mapped = records.Select(MapToRefundDto).ToList();

            var totalAmount = mapped.Sum(m => m.RefundAmount);
            var totalDiv = totalAmount > 0 ? totalAmount : 1m;

            var byMethod = mapped
                .GroupBy(m => new { m.RefundMethod, m.RefundMethodName })
                .Select(g =>
                {
                    var amt = g.Sum(x => x.RefundAmount);
                    return new RefundMethodSummaryDto
                    {
                        Method = g.Key.RefundMethod,
                        MethodDisplay = g.Key.RefundMethodName,
                        Count = g.Count(),
                        TotalAmount = amt,
                        Percentage = totalAmount > 0 ? Math.Round(amt / totalDiv * 100, 1) : 0
                    };
                })
                .OrderByDescending(m => m.TotalAmount)
                .ToList();

            var dailyTrend = mapped
                .GroupBy(m => m.RefundDate.Date)
                .OrderBy(g => g.Key)
                .TakeLast(14)
                .Select(g => new RefundTrendDto
                {
                    DateLabel = g.Key.ToString("dd MMM"),
                    Count = g.Count(),
                    Amount = g.Sum(x => x.RefundAmount)
                })
                .ToList();

            var summary = new RefundSummaryDto
            {
                TotalRefunds = mapped.Count,
                TotalRefundAmount = totalAmount,
                AverageRefundAmount = mapped.Count > 0 ? Math.Round(totalAmount / mapped.Count, 2) : 0,
                CashRefunds = mapped.Count(m => m.RefundMethod == 1),
                OnlineRefunds = mapped.Count(m => m.RefundMethod is 2 or 3 or 4 or 5),
                StoreCredits = mapped.Count(m => m.RefundMethod == 6),
                RefundMethods = byMethod,
                DailyTrend = dailyTrend,
                RecentRefunds = mapped.Take(8).ToList()
            };

            return ApiResponse<RefundSummaryDto>.Ok(summary);
        }

        public async Task<ApiResponse<RefundResponseDto>> ProcessAsync(ProcessRefundDto dto)
        {
            var saleReturn = await _db.SaleReturns
                .Include(r => r.Sale).ThenInclude(s => s.Customer)
                .FirstOrDefaultAsync(r => r.SaleReturnId == dto.SaleReturnId);

            if (saleReturn == null)
                return ApiResponse<RefundResponseDto>.Fail("Sale return record not found.");

            if (dto.RefundAmount <= 0)
                return ApiResponse<RefundResponseDto>.Fail("Refund amount must be greater than zero.");

            saleReturn.TotalAmount = dto.RefundAmount;
            saleReturn.RefundMethod = (RefundMethod)dto.RefundMethod;
            if (!string.IsNullOrWhiteSpace(dto.RefundNote))
                saleReturn.Reason = dto.RefundNote;

            decimal currentDue = saleReturn.Sale?.Customer?.CurrentDue ?? 0;

            if (dto.UpdateCustomerDue && saleReturn.Sale?.Customer != null && saleReturn.Sale.DueAmount > 0)
            {
                var deduction = Math.Min(dto.RefundAmount, saleReturn.Sale.DueAmount);
                saleReturn.Sale.DueAmount -= deduction;
                saleReturn.Sale.Customer.CurrentDue = Math.Max(0, saleReturn.Sale.Customer.CurrentDue - deduction);
                currentDue = saleReturn.Sale.Customer.CurrentDue;
            }

            await _db.SaveChangesAsync();

            var txId = string.IsNullOrWhiteSpace(dto.RefundTransactionId)
                ? $"REF-{saleReturn.ReturnDate:yyyyMMdd}-{saleReturn.SaleReturnId:D4}"
                : dto.RefundTransactionId;

            return ApiResponse<RefundResponseDto>.Ok(new RefundResponseDto
            {
                SaleReturnId = saleReturn.SaleReturnId,
                ReturnNumber = $"RET-{saleReturn.ReturnDate:yyyyMMdd}-{saleReturn.SaleReturnId:D4}",
                RefundAmount = saleReturn.TotalAmount,
                RefundMethod = (int)saleReturn.RefundMethod,
                RefundTransactionId = txId,
                RefundDate = saleReturn.ReturnDate,
                RefundNote = saleReturn.Reason,
                IsSuccess = true,
                Message = "Refund processed successfully!",
                CustomerCurrentDue = currentDue
            }, "Refund processed successfully!");
        }

        public async Task<ApiResponse<RefundResponseDto>> ProcessCashRefundAsync(int id)
        {
            var r = await _db.SaleReturns.AsNoTracking().FirstOrDefaultAsync(x => x.SaleReturnId == id);
            if (r == null)
                return ApiResponse<RefundResponseDto>.Fail("Refund record not found.");

            return await ProcessAsync(new ProcessRefundDto
            {
                SaleReturnId = id,
                RefundAmount = r.TotalAmount,
                RefundMethod = (int)RefundMethod.Cash,
                RefundNote = r.Reason ?? "Cash refund completed",
                UpdateCustomerDue = true
            });
        }

        public async Task<ApiResponse<bool>> ProcessStoreCreditAsync(int id)
        {
            var r = await _db.SaleReturns.FirstOrDefaultAsync(x => x.SaleReturnId == id);
            if (r == null)
                return ApiResponse<bool>.Fail("Refund record not found.");

            r.RefundMethod = (RefundMethod)6;
            r.Reason = string.IsNullOrWhiteSpace(r.Reason) ? "Store credit issued" : r.Reason;
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Store credit processed successfully.");
        }

        private static RefundListItemDto MapToRefundDto(SaleReturn r)
        {
            var methodInt = (int)r.RefundMethod;
            return new RefundListItemDto
            {
                SaleReturnId = r.SaleReturnId,
                SaleId = r.SaleId,
                ReturnNumber = $"RET-{r.ReturnDate:yyyyMMdd}-{r.SaleReturnId:D4}",
                InvoiceNo = r.Sale?.InvoiceNo ?? $"INV-{r.SaleId}",
                RefundDate = r.ReturnDate,
                CustomerId = r.Sale?.CustomerId,
                CustomerName = r.Sale?.Customer?.CustomerName ?? "Walk-in",
                CustomerPhone = r.Sale?.Customer?.Phone,
                CustomerEmail = r.Sale?.Customer?.Email,
                RefundAmount = r.TotalAmount,
                TotalReturnAmount = r.TotalAmount,
                RefundMethod = methodInt,
                RefundMethodName = GetMethodLabel(methodInt),
                RefundTransactionId = $"REF-{r.ReturnDate:yyyyMMdd}-{r.SaleReturnId:D4}",
                RefundNote = r.Reason,
                Status = "Completed",
                IsRefundProcessed = true,
                Items = r.SaleReturnDetails.Select(d => new RefundItemDto
                {
                    ProductId = d.ProductId,
                    ProductName = d.Product?.ProductName ?? $"Product #{d.ProductId}",
                    Quantity = d.Quantity,
                    UnitPrice = d.UnitPrice,
                    ReturnAmount = d.Quantity * d.UnitPrice,
                    IsRestocked = true
                }).ToList()
            };
        }

        private static string GetMethodLabel(int method) => method switch
        {
            1 => "Cash Refund",
            2 => "Exchange / bKash",
            3 => "Nagad",
            4 => "Rocket",
            5 => "Bank Transfer",
            6 => "Store Credit",
            _ => "Cash Refund"
        };
    }
}
