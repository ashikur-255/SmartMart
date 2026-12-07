using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Audit;
using SmartMart.Application.Interfaces.Audit;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Audit
{
    public class AuditService : IAuditService
    {
        private readonly AppDbContext _db;
        public AuditService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<PaginatedAuditResponseDto>> GetHistoryAsync(AuditFilterDto filter)
        {
            var allLogs = await BuildAllActivityLogsAsync();
            var filtered = ApplyFilters(allLogs, filter);

            var page = Math.Max(1, filter.Page);
            var pageSize = Math.Clamp(filter.PageSize <= 0 ? 25 : filter.PageSize, 1, 200);
            var totalCount = filtered.Count;
            var totalPages = Math.Max(1, (int)Math.Ceiling(totalCount / (double)pageSize));
            var items = filtered.Skip((page - 1) * pageSize).Take(pageSize).ToList();

            return ApiResponse<PaginatedAuditResponseDto>.Ok(new PaginatedAuditResponseDto
            {
                Items = items,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = totalPages,
                HasNext = page < totalPages,
                HasPrevious = page > 1
            });
        }

        public async Task<ApiResponse<AuditSummaryDto>> GetSummaryAsync()
        {
            var allLogs = await BuildAllActivityLogsAsync();
            var today = DateTime.UtcNow.Date;
            var weekAgo = today.AddDays(-7);
            var monthStart = new DateTime(today.Year, today.Month, 1);

            var byEntity = allLogs
                .GroupBy(l => l.EntityTypeName)
                .OrderByDescending(g => g.Count())
                .ToDictionary(g => g.Key, g => g.Count());

            var byAction = allLogs
                .GroupBy(l => l.ActionName)
                .OrderByDescending(g => g.Count())
                .ToDictionary(g => g.Key, g => g.Count());

            return ApiResponse<AuditSummaryDto>.Ok(new AuditSummaryDto
            {
                TotalActivities = allLogs.Count,
                TodayActivities = allLogs.Count(l => l.CreatedAt.Date == today),
                WeekActivities = allLogs.Count(l => l.CreatedAt.Date >= weekAgo),
                MonthActivities = allLogs.Count(l => l.CreatedAt.Date >= monthStart),
                ByEntityType = byEntity,
                ByAction = byAction
            });
        }

        public async Task<ApiResponse<AuditLogDto>> GetDetailAsync(int id)
        {
            var allLogs = await BuildAllActivityLogsAsync();
            var log = allLogs.FirstOrDefault(l => l.AuditLogId == id);
            if (log == null)
                return ApiResponse<AuditLogDto>.Fail("Activity record not found.");

            return ApiResponse<AuditLogDto>.Ok(log);
        }

        public async Task<ApiResponse<List<AuditLogDto>>> GetRecentAsync(int limit = 50)
        {
            var allLogs = await BuildAllActivityLogsAsync();
            return ApiResponse<List<AuditLogDto>>.Ok(allLogs.Take(Math.Clamp(limit, 1, 200)).ToList());
        }

        public async Task<ApiResponse<List<AuditLogDto>>> GetEntityHistoryAsync(int entityType, int entityId, int limit = 50)
        {
            var allLogs = await BuildAllActivityLogsAsync();
            var items = allLogs
                .Where(l => l.EntityType == entityType && l.EntityId == entityId)
                .Take(Math.Clamp(limit, 1, 200))
                .ToList();
            return ApiResponse<List<AuditLogDto>>.Ok(items);
        }

        public async Task<ApiResponse<int>> GetTodayCountAsync()
        {
            var allLogs = await BuildAllActivityLogsAsync();
            var today = DateTime.UtcNow.Date;
            return ApiResponse<int>.Ok(allLogs.Count(l => l.CreatedAt.Date == today));
        }

        private static List<AuditLogDto> ApplyFilters(List<AuditLogDto> logs, AuditFilterDto filter)
        {
            IEnumerable<AuditLogDto> query = logs;

            if (filter.EntityType.HasValue)
                query = query.Where(l => l.EntityType == filter.EntityType.Value);

            if (filter.EntityId.HasValue)
                query = query.Where(l => l.EntityId == filter.EntityId.Value);

            if (filter.Action.HasValue)
                query = query.Where(l => l.Action == filter.Action.Value);

            if (filter.FromDate.HasValue)
            {
                var start = filter.FromDate.Value.Date;
                query = query.Where(l => l.CreatedAt >= start);
            }

            if (filter.ToDate.HasValue)
            {
                var end = filter.ToDate.Value.Date.AddDays(1);
                query = query.Where(l => l.CreatedAt < end);
            }

            if (!string.IsNullOrWhiteSpace(filter.PerformedBy))
            {
                var user = filter.PerformedBy.Trim().ToLowerInvariant();
                query = query.Where(l => (l.PerformedBy ?? "").ToLowerInvariant().Contains(user));
            }

            if (!string.IsNullOrWhiteSpace(filter.SearchTerm))
            {
                var kw = filter.SearchTerm.Trim().ToLowerInvariant();
                query = query.Where(l =>
                    l.EntityTypeName.ToLowerInvariant().Contains(kw) ||
                    l.ActionName.ToLowerInvariant().Contains(kw) ||
                    (l.PerformedBy ?? "").ToLowerInvariant().Contains(kw) ||
                    (l.ChangedFields ?? "").ToLowerInvariant().Contains(kw) ||
                    (l.AdditionalInfo ?? "").ToLowerInvariant().Contains(kw) ||
                    l.EntityId.ToString().Contains(kw));
            }

            return query.ToList();
        }

        private async Task<List<AuditLogDto>> BuildAllActivityLogsAsync()
        {
            var logs = new List<AuditLogDto>();

            // 0 = Sale
            var sales = await _db.Sales.AsNoTracking()
                .Include(s => s.Customer)
                .OrderByDescending(s => s.SaleDate)
                .Take(200)
                .ToListAsync();
            foreach (var s in sales)
            {
                var action = s.SaleStatus == SaleStatus.Completed ? 12 : (s.SaleStatus == SaleStatus.Hold ? 11 : 10);
                var actionName = s.SaleStatus == SaleStatus.Completed ? "Completed" : (s.SaleStatus == SaleStatus.Hold ? "Hold" : "Cancelled");
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 1000000 + s.SaleId,
                    EntityType = 0,
                    EntityTypeName = "Sale",
                    EntityId = s.SaleId,
                    Action = action,
                    ActionName = actionName,
                    ChangedFields = $"Invoice {s.InvoiceNo} · ৳{s.GrandTotal:N2}",
                    AdditionalInfo = $"Customer: {s.Customer?.CustomerName ?? "Walk-in"} | Paid: ৳{s.PaidAmount:N2} | Due: ৳{s.DueAmount:N2}",
                    NewValue = $"{{\"invoiceNo\":\"{s.InvoiceNo}\",\"grandTotal\":{s.GrandTotal},\"paidAmount\":{s.PaidAmount},\"dueAmount\":{s.DueAmount}}}",
                    PerformedBy = "POS Cashier",
                    IpAddress = "127.0.0.1",
                    CreatedAt = s.SaleDate
                });
            }

            // 1 = Purchase
            var purchases = await _db.Purchases.AsNoTracking()
                .Include(p => p.Supplier)
                .OrderByDescending(p => p.PurchaseDate)
                .Take(200)
                .ToListAsync();
            foreach (var p in purchases)
            {
                var action = p.Status == PurchaseStatus.Received ? 9 : (p.Status == PurchaseStatus.Cancelled ? 10 : 0);
                var actionName = p.Status == PurchaseStatus.Received ? "Received" : (p.Status == PurchaseStatus.Cancelled ? "Cancelled" : "Created");
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 2000000 + p.PurchaseId,
                    EntityType = 1,
                    EntityTypeName = "Purchase",
                    EntityId = p.PurchaseId,
                    Action = action,
                    ActionName = actionName,
                    ChangedFields = $"PO {p.PurchaseNo} · ৳{p.GrandTotal:N2}",
                    AdditionalInfo = $"Supplier: {p.Supplier?.SupplierName ?? "Unknown"} | Paid: ৳{p.PaidAmount:N2} | Due: ৳{p.DueAmount:N2}",
                    NewValue = $"{{\"purchaseNo\":\"{p.PurchaseNo}\",\"grandTotal\":{p.GrandTotal},\"status\":\"{p.Status}\"}}",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = p.PurchaseDate
                });
            }

            // 2 = Payment
            var payments = await _db.SalePayments.AsNoTracking()
                .Include(p => p.Sale)
                .OrderByDescending(p => p.SalePaymentId)
                .Take(150)
                .ToListAsync();
            foreach (var pm in payments)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 3000000 + pm.SalePaymentId,
                    EntityType = 2,
                    EntityTypeName = "Payment",
                    EntityId = pm.SalePaymentId,
                    Action = 4,
                    ActionName = "Paid",
                    ChangedFields = $"{pm.PaymentMethod} · ৳{pm.Amount:N2}",
                    AdditionalInfo = $"Invoice: {pm.Sale?.InvoiceNo ?? $"#{pm.SaleId}"}" + (string.IsNullOrEmpty(pm.TransactionRef) ? "" : $" | Ref: {pm.TransactionRef}"),
                    NewValue = $"{{\"method\":\"{pm.PaymentMethod}\",\"amount\":{pm.Amount}}}",
                    PerformedBy = "POS Cashier",
                    IpAddress = "127.0.0.1",
                    CreatedAt = pm.Sale?.SaleDate ?? DateTime.UtcNow
                });
            }

            // 3 = SaleReturn
            var returns = await _db.SaleReturns.AsNoTracking()
                .Include(r => r.Sale)
                .OrderByDescending(r => r.ReturnDate)
                .Take(100)
                .ToListAsync();
            foreach (var r in returns)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 4000000 + r.SaleReturnId,
                    EntityType = 3,
                    EntityTypeName = "Sale Return",
                    EntityId = r.SaleReturnId,
                    Action = 5,
                    ActionName = "Refunded",
                    ChangedFields = $"Return #{r.SaleReturnId} · ৳{r.TotalAmount:N2}",
                    AdditionalInfo = $"Invoice: {r.Sale?.InvoiceNo ?? $"#{r.SaleId}"} | Method: {r.RefundMethod}" + (string.IsNullOrEmpty(r.Reason) ? "" : $" | Reason: {r.Reason}"),
                    NewValue = $"{{\"refundMethod\":\"{r.RefundMethod}\",\"totalAmount\":{r.TotalAmount}}}",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = r.ReturnDate
                });
            }

            // 4 = Expense
            var expenses = await _db.Expenses.AsNoTracking()
                .Include(e => e.ExpenseCategory)
                .OrderByDescending(e => e.ExpenseDate)
                .Take(150)
                .ToListAsync();
            foreach (var e in expenses)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 5000000 + e.ExpenseId,
                    EntityType = 4,
                    EntityTypeName = "Expense",
                    EntityId = e.ExpenseId,
                    Action = 0,
                    ActionName = "Created",
                    ChangedFields = $"{e.Title} ({e.ExpenseCategory?.CategoryName ?? "Expense"}) · ৳{e.Amount:N2}",
                    AdditionalInfo = $"Expense No: {e.ExpenseNo} | Method: {e.PaymentMethod}",
                    NewValue = $"{{\"expenseNo\":\"{e.ExpenseNo}\",\"title\":\"{e.Title}\",\"amount\":{e.Amount}}}",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = e.ExpenseDate
                });
            }

            // 5 = Product
            var products = await _db.Products.AsNoTracking()
                .Include(p => p.Category)
                .OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt)
                .Take(150)
                .ToListAsync();
            foreach (var pr in products)
            {
                var isUpdate = pr.UpdatedAt.HasValue;
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 6000000 + pr.ProductId,
                    EntityType = 5,
                    EntityTypeName = "Product",
                    EntityId = pr.ProductId,
                    Action = isUpdate ? 1 : 0,
                    ActionName = isUpdate ? "Updated" : "Created",
                    ChangedFields = $"{pr.ProductName} (Stock: {pr.CurrentStockQty})",
                    AdditionalInfo = $"Category: {pr.Category?.CategoryName ?? "-"} | Price: ৳{pr.SellingPrice:N2}",
                    NewValue = $"{{\"productName\":\"{pr.ProductName}\",\"stock\":{pr.CurrentStockQty},\"sellingPrice\":{pr.SellingPrice}}}",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = pr.UpdatedAt ?? pr.CreatedAt
                });
            }

            // 6 = Customer
            var customers = await _db.Customers.AsNoTracking()
                .OrderByDescending(c => c.UpdatedAt ?? c.CreatedAt)
                .Take(100)
                .ToListAsync();
            foreach (var c in customers)
            {
                var isUpdate = c.UpdatedAt.HasValue;
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 7000000 + c.CustomerId,
                    EntityType = 6,
                    EntityTypeName = "Customer",
                    EntityId = c.CustomerId,
                    Action = isUpdate ? 1 : 0,
                    ActionName = isUpdate ? "Updated" : "Created",
                    ChangedFields = $"{c.CustomerName}" + (string.IsNullOrEmpty(c.Phone) ? "" : $" ({c.Phone})"),
                    AdditionalInfo = $"Current Due: ৳{c.CurrentDue:N2}",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = c.UpdatedAt ?? c.CreatedAt
                });
            }

            // 7 = Supplier
            var suppliers = await _db.Suppliers.AsNoTracking()
                .OrderByDescending(s => s.UpdatedAt ?? s.CreatedAt)
                .Take(100)
                .ToListAsync();
            foreach (var sup in suppliers)
            {
                var isUpdate = sup.UpdatedAt.HasValue;
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 8000000 + sup.SupplierId,
                    EntityType = 7,
                    EntityTypeName = "Supplier",
                    EntityId = sup.SupplierId,
                    Action = isUpdate ? 1 : 0,
                    ActionName = isUpdate ? "Updated" : "Created",
                    ChangedFields = $"{sup.SupplierName}" + (string.IsNullOrEmpty(sup.Phone) ? "" : $" ({sup.Phone})"),
                    AdditionalInfo = $"Current Due: ৳{sup.CurrentDue:N2}",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = sup.UpdatedAt ?? sup.CreatedAt
                });
            }

            // 8 = StockAdjustment
            var adjustments = await _db.StockAdjustments.AsNoTracking()
                .Include(a => a.Product)
                .OrderByDescending(a => a.AdjustmentDate)
                .Take(100)
                .ToListAsync();
            foreach (var a in adjustments)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 9000000 + a.AdjustmentId,
                    EntityType = 8,
                    EntityTypeName = "Stock Adjustment",
                    EntityId = a.AdjustmentId,
                    Action = 6,
                    ActionName = "Stock Adjusted",
                    ChangedFields = $"{a.Product?.ProductName ?? $"Product #{a.ProductId}"} ({a.AdjustmentType}: {a.Quantity:+#;-#;0})",
                    AdditionalInfo = $"Ref: {a.AdjustmentNo} | Stock After: {a.StockAfter}" + (string.IsNullOrEmpty(a.Reason) ? "" : $" | {a.Reason}"),
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = a.AdjustmentDate
                });
            }

            // 9 = Category, 10 = Brand, 12 = User
            var categories = await _db.Categories.AsNoTracking().OrderByDescending(c => c.CreatedAt).Take(50).ToListAsync();
            foreach (var cat in categories)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 10000000 + cat.CategoryId,
                    EntityType = 9,
                    EntityTypeName = "Category",
                    EntityId = cat.CategoryId,
                    Action = cat.UpdatedAt.HasValue ? 1 : 0,
                    ActionName = cat.UpdatedAt.HasValue ? "Updated" : "Created",
                    ChangedFields = cat.CategoryName,
                    AdditionalInfo = "Master category record",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = cat.UpdatedAt ?? cat.CreatedAt
                });
            }

            var brands = await _db.Brands.AsNoTracking().OrderByDescending(b => b.CreatedAt).Take(50).ToListAsync();
            foreach (var br in brands)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 11000000 + br.BrandId,
                    EntityType = 10,
                    EntityTypeName = "Brand",
                    EntityId = br.BrandId,
                    Action = br.UpdatedAt.HasValue ? 1 : 0,
                    ActionName = br.UpdatedAt.HasValue ? "Updated" : "Created",
                    ChangedFields = br.BrandName,
                    AdditionalInfo = "Master brand record",
                    PerformedBy = "Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = br.UpdatedAt ?? br.CreatedAt
                });
            }

            var users = await _db.ApplicationUsers.AsNoTracking().OrderByDescending(u => u.CreatedAt).Take(50).ToListAsync();
            foreach (var u in users)
            {
                logs.Add(new AuditLogDto
                {
                    AuditLogId = 13000000 + u.UserId,
                    EntityType = 12,
                    EntityTypeName = "User",
                    EntityId = u.UserId,
                    Action = u.UpdatedAt.HasValue ? 1 : 0,
                    ActionName = u.UpdatedAt.HasValue ? "Updated" : "Created",
                    ChangedFields = $"{u.FullName} (@{u.UserName})",
                    AdditionalInfo = $"Email: {u.Email} | Active: {u.IsActive}",
                    PerformedBy = "System Admin",
                    IpAddress = "127.0.0.1",
                    CreatedAt = u.UpdatedAt ?? u.CreatedAt
                });
            }

            return logs.OrderByDescending(l => l.CreatedAt).ToList();
        }
    }
}
