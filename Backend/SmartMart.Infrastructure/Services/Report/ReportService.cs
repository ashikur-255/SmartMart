using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.Interfaces.Report;
using SmartMart.Domain.Entities.Sales;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Report.ReportDtos;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Report
{
    public class ReportService : IReportService
    {
        private readonly AppDbContext _db;
        public ReportService(AppDbContext db) => _db = db;

        // ════════════════════════════════════════════════
        //  DASHBOARD — প্রথম পাতায় যা দেখাবে
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<DashboardDto>> GetDashboardAsync()
        {
            var today = DateTime.UtcNow.Date;
            var tomorrow = today.AddDays(1);
            var monthStart = new DateTime(today.Year, today.Month, 1);
            var last7Start = today.AddDays(-6);

            // ── আজকের Sales ──────────────────────────────
            var todaySales = await _db.Sales
                .Where(s => s.SaleDate >= today && s.SaleDate < tomorrow
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            // ── আজকের COGS ────────────────────────────────
            var todaySaleIds = todaySales.Select(s => s.SaleId).ToList();
            var todayCOGS = await _db.SaleDetails
                .Where(d => todaySaleIds.Contains(d.SaleId))
                .SumAsync(d => (decimal?)d.UnitCost * d.Quantity) ?? 0;

            // ── আজকের Expense ─────────────────────────────
            var todayExpense = await _db.Expenses
                .Where(e => e.ExpenseDate >= today && e.ExpenseDate < tomorrow)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;

            // ── এই মাসের Sales ────────────────────────────
            var monthSales = await _db.Sales
                .Where(s => s.SaleDate >= monthStart && s.SaleDate < tomorrow
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var monthSaleIds = monthSales.Select(s => s.SaleId).ToList();
            var monthCOGS = await _db.SaleDetails
                .Where(d => monthSaleIds.Contains(d.SaleId))
                .SumAsync(d => (decimal?)d.UnitCost * d.Quantity) ?? 0;

            var monthExpense = await _db.Expenses
                .Where(e => e.ExpenseDate >= monthStart && e.ExpenseDate < tomorrow)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;

            // ── Stock Alerts ───────────────────────────────
            var allProducts = await _db.Products.Where(p => p.IsActive).ToListAsync();
            var lowStock = allProducts.Count(p => p.CurrentStockQty > 0 && p.CurrentStockQty <= p.ReorderLevel);
            var outOfStock = allProducts.Count(p => p.CurrentStockQty <= 0);

            // ── Due Summaries ──────────────────────────────
            var totalSupplierDue = await _db.Suppliers.SumAsync(s => (decimal?)s.CurrentDue) ?? 0;
            var totalCustomerDue = await _db.Customers.SumAsync(c => (decimal?)c.CurrentDue) ?? 0;

            // ── Last 7 Days Sales (Chart Data) ─────────────
            var last7Sales = await _db.Sales
                .Where(s => s.SaleDate >= last7Start && s.SaleDate < tomorrow
                         && s.SaleStatus == SaleStatus.Completed)
                .GroupBy(s => s.SaleDate.Date)
                .Select(g => new SalesSummaryDto
                {
                    Date = g.Key,
                    Label = g.Key.ToString("dd MMM"),
                    TotalInvoices = g.Count(),
                    GrandTotal = g.Sum(s => s.GrandTotal),
                    PaidAmount = g.Sum(s => s.PaidAmount),
                    DueAmount = g.Sum(s => s.DueAmount),
                    Discount = g.Sum(s => s.DiscountAmount),
                    SubTotal = g.Sum(s => s.SubTotal)
                })
                .OrderBy(x => x.Date)
                .ToListAsync();

            // ── সব ৭ দিনের data পূরণ করা (বিক্রয় না থাকলে 0 দেখাবে) ──
            var last7Filled = Enumerable.Range(0, 7)
                .Select(i => last7Start.AddDays(i))
                .Select(date => last7Sales.FirstOrDefault(s => s.Date.Date == date.Date)
                    ?? new SalesSummaryDto { Date = date, Label = date.ToString("dd MMM") })
                .ToList();

            // ── Top 5 Products (এই মাসে) ──────────────────
            var topProducts = await _db.SaleDetails
                .Where(d => monthSaleIds.Contains(d.SaleId))
                .GroupBy(d => new { d.ProductId, d.Product.ProductName })
                .Select(g => new SaleItemSummaryDto
                {
                    ProductId = g.Key.ProductId,
                    ProductName = g.Key.ProductName,
                    Qty = g.Sum(x => x.Quantity),
                    Amount = g.Sum(x => x.LineTotal)
                })
                .OrderByDescending(x => x.Amount)
                .Take(5)
                .ToListAsync();

            var todayNet = todaySales.Sum(s => s.GrandTotal);
            var monthNet = monthSales.Sum(s => s.GrandTotal);
            var todayProfit = todayNet - todayCOGS - todayExpense;
            var monthProfit = monthNet - monthCOGS - monthExpense;

            return ApiResponse<DashboardDto>.Ok(new DashboardDto
            {
                TodaySales = todayNet,
                TodayProfit = todayProfit,
                TodayInvoices = todaySales.Count,
                TodayExpense = todayExpense,
                MonthSales = monthNet,
                MonthProfit = monthProfit,
                MonthInvoices = monthSales.Count,
                MonthExpense = monthExpense,
                LowStockCount = lowStock,
                OutOfStockCount = outOfStock,
                TotalSupplierDue = totalSupplierDue,
                TotalCustomerDue = totalCustomerDue,
                Last7DaysSales = last7Filled,
                TopProducts = topProducts
            });
        }

        // ════════════════════════════════════════════════
        //  DAILY SALES REPORT — একটি নির্দিষ্ট দিনের বিস্তারিত
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<DailySalesReportDto>> GetDailySalesAsync(DateTime date)
        {
            var start = date.Date;
            var end = start.AddDays(1);

            var sales = await _db.Sales
                .AsNoTracking()
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .OrderBy(s => s.SaleDate)
                .ToListAsync();

            var saleDetails = sales
                .SelectMany(s => s.SaleDetails ?? new List<SaleDetail>())
                .ToList();

            var cogs = saleDetails.Sum(d => (decimal?)(d.UnitCost * d.Quantity)) ?? 0m;

            var hourlySales = Enumerable.Range(0, 24).Select(hour =>
            {
                var hourSales = sales.Where(s => s.SaleDate.Hour == hour).ToList();
                return new HourlySalesDto
                {
                    Hour = hour,
                    HourLabel = $"{hour:D2}:00",
                    Invoices = hourSales.Count,
                    Amount = hourSales.Sum(s => s.GrandTotal)
                };
            }).ToList();

            var topProducts = saleDetails
                .Where(d => d.Product != null)
                .GroupBy(d => new
                {
                    d.ProductId,
                    ProductName = d.Product?.ProductName ?? "Unknown"
                })
                .Select(g => new SaleItemSummaryDto
                {
                    ProductId = g.Key.ProductId,
                    ProductName = g.Key.ProductName,
                    Qty = g.Sum(x => x.Quantity),
                    Amount = g.Sum(x => x.LineTotal)
                })
                .OrderByDescending(x => x.Amount)
                .Take(5)
                .ToList();

            var grossSales = sales.Sum(s => s.SubTotal);
            var discount = sales.Sum(s => s.DiscountAmount);
            var netSales = sales.Sum(s => s.GrandTotal);
            var grossProfit = netSales - cogs;

            return ApiResponse<DailySalesReportDto>.Ok(new DailySalesReportDto
            {
                Date = start,
                TotalInvoices = sales.Count,
                TotalSales = grossSales,
                TotalDiscount = discount,
                NetSales = netSales,
                TotalPaid = sales.Sum(s => s.PaidAmount),
                TotalDue = sales.Sum(s => s.DueAmount),
                TotalCOGS = cogs,
                GrossProfit = grossProfit,
                HourlySales = hourlySales,
                TopProducts = topProducts
            });
        }

        // ════════════════════════════════════════════════
        //  MONTHLY SALES REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<MonthlySalesReportDto>> GetMonthlySalesAsync(int year, int month)
        {
            var start = new DateTime(year, month, 1);
            var end = start.AddMonths(1);
            var daysInMonth = DateTime.DaysInMonth(year, month);

            var sales = await _db.Sales
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            // প্রতিটা দিনের summary
            var dailySales = Enumerable.Range(1, daysInMonth).Select(day =>
            {
                var dayDate = new DateTime(year, month, day);
                var daySales = sales.Where(s => s.SaleDate.Date == dayDate).ToList();
                var dayCOGS = daySales.SelectMany(s => s.SaleDetails)
                                       .Sum(d => d.UnitCost * d.Quantity);
                return new SalesSummaryDto
                {
                    Date = dayDate,
                    Label = dayDate.ToString("dd MMM"),
                    TotalInvoices = daySales.Count,
                    SubTotal = daySales.Sum(s => s.SubTotal),
                    Discount = daySales.Sum(s => s.DiscountAmount),
                    GrandTotal = daySales.Sum(s => s.GrandTotal),
                    PaidAmount = daySales.Sum(s => s.PaidAmount),
                    DueAmount = daySales.Sum(s => s.DueAmount)
                };
            }).ToList();

            var totalCOGS = sales.SelectMany(s => s.SaleDetails).Sum(d => d.UnitCost * d.Quantity);
            var totalSales = sales.Sum(s => s.GrandTotal);
            var totalProfit = totalSales - totalCOGS;

            return ApiResponse<MonthlySalesReportDto>.Ok(new MonthlySalesReportDto
            {
                Month = month,
                Year = year,
                MonthName = start.ToString("MMMM yyyy"),
                TotalSales = totalSales,
                TotalProfit = totalProfit,
                TotalOrders = sales.Count,
                DailySales = dailySales
            });
        }

        // ════════════════════════════════════════════════
        //  YEARLY SALES REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<YearlySalesReportDto>> GetYearlySalesAsync(int year)
        {
            var start = new DateTime(year, 1, 1);
            var end = new DateTime(year + 1, 1, 1);

            var sales = await _db.Sales
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var monthlySales = Enumerable.Range(1, 12).Select(month =>
            {
                var mStart = new DateTime(year, month, 1);
                var mEnd = mStart.AddMonths(1);
                var mSales = sales.Where(s => s.SaleDate >= mStart && s.SaleDate < mEnd).ToList();
                var mCOGS = mSales.SelectMany(s => s.SaleDetails).Sum(d => d.UnitCost * d.Quantity);
                var mTotal = mSales.Sum(s => s.GrandTotal);

                return new MonthlySummaryDto
                {
                    Month = month,
                    MonthName = mStart.ToString("MMMM"),
                    TotalSales = mTotal,
                    TotalProfit = mTotal - mCOGS,
                    TotalOrders = mSales.Count
                };
            }).ToList();

            var totalCOGS = sales.SelectMany(s => s.SaleDetails).Sum(d => d.UnitCost * d.Quantity);
            var totalSales = sales.Sum(s => s.GrandTotal);

            return ApiResponse<YearlySalesReportDto>.Ok(new YearlySalesReportDto
            {
                Year = year,
                TotalSales = totalSales,
                TotalProfit = totalSales - totalCOGS,
                TotalOrders = sales.Count,
                MonthlySales = monthlySales
            });
        }

        // ════════════════════════════════════════════════
        //  SALES BY DATE RANGE
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<SalesSummaryDto>>> GetSalesByRangeAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var result = await _db.Sales
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .GroupBy(s => s.SaleDate.Date)
                .Select(g => new SalesSummaryDto
                {
                    Date = g.Key,
                    Label = g.Key.ToString("dd MMM yyyy"),
                    TotalInvoices = g.Count(),
                    SubTotal = g.Sum(s => s.SubTotal),
                    Discount = g.Sum(s => s.DiscountAmount),
                    GrandTotal = g.Sum(s => s.GrandTotal),
                    PaidAmount = g.Sum(s => s.PaidAmount),
                    DueAmount = g.Sum(s => s.DueAmount)
                })
                .OrderBy(x => x.Date)
                .ToListAsync();

            return ApiResponse<List<SalesSummaryDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  PRODUCT-WISE SALES REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<ProductSalesReportDto>>> GetSalesByProductAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var result = await _db.SaleDetails
                .Include(d => d.Product).ThenInclude(p => p.Category)
                .Include(d => d.Product).ThenInclude(p => p.UOM)
                .Include(d => d.Sale)
                .Where(d => d.Sale.SaleDate >= start && d.Sale.SaleDate < end
                         && d.Sale.SaleStatus == SaleStatus.Completed)
                .GroupBy(d => new
                {
                    d.ProductId,
                    d.Product.ProductName,
                    CategoryName = d.Product.Category.CategoryName,
                    UOMName = d.Product.UOM.UOMName
                })
                .Select(g => new ProductSalesReportDto
                {
                    ProductId = g.Key.ProductId,
                    ProductName = g.Key.ProductName,
                    CategoryName = g.Key.CategoryName,
                    UOMName = g.Key.UOMName,
                    TotalQty = g.Sum(x => x.Quantity),
                    TotalSales = g.Sum(x => x.LineTotal),
                    TotalCOGS = g.Sum(x => x.UnitCost * x.Quantity),
                    GrossProfit = g.Sum(x => x.LineTotal) - g.Sum(x => x.UnitCost * x.Quantity),
                    ProfitMargin = g.Sum(x => x.LineTotal) > 0
                        ? Math.Round((g.Sum(x => x.LineTotal) - g.Sum(x => x.UnitCost * x.Quantity))
                                      / g.Sum(x => x.LineTotal) * 100, 2)
                        : 0
                })
                .OrderByDescending(x => x.TotalSales)
                .ToListAsync();

            return ApiResponse<List<ProductSalesReportDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  PAYMENT METHOD REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<PaymentMethodReportDto>>> GetSalesByPaymentAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var payments = await _db.SalePayments
                .Include(p => p.Sale)
                .Where(p => p.Sale.SaleDate >= start && p.Sale.SaleDate < end
                         && p.Sale.SaleStatus == SaleStatus.Completed)
                .GroupBy(p => p.PaymentMethod)
                .Select(g => new
                {
                    PaymentMethod = g.Key,
                    Total = g.Sum(p => p.Amount),
                    Count = g.Count()
                })
                .ToListAsync();

            var grandTotal = payments.Sum(p => p.Total);

            var result = payments.Select(p => new PaymentMethodReportDto
            {
                PaymentMethod = p.PaymentMethod,
                PaymentMethodName = p.PaymentMethod.ToString(),
                TotalTransactions = p.Count,
                TotalAmount = p.Total,
                Percentage = grandTotal > 0
                    ? Math.Round(p.Total / grandTotal * 100, 2)
                    : 0
            })
            .OrderByDescending(x => x.TotalAmount)
            .ToList();

            return ApiResponse<List<PaymentMethodReportDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  PROFIT & LOSS REPORT — সবচেয়ে গুরুত্বপূর্ণ
        //
        //  Income:  Net Sales
        //  COGS:    UnitCost × Qty (SaleDetail থেকে — accurate FIFO cost)
        //  Expense: সব ExpenseCategory মিলিয়ে
        //  Profit:  Net Sales - COGS - Expenses
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ProfitLossReportDto>> GetProfitLossAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            // ── Sales ─────────────────────────────────────
            var sales = await _db.Sales
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var grossSales = sales.Sum(s => s.SubTotal);
            var discount = sales.Sum(s => s.DiscountAmount);
            var netSales = sales.Sum(s => s.GrandTotal);
            var cogs = sales.SelectMany(s => s.SaleDetails)
                                   .Sum(d => d.UnitCost * d.Quantity);
            var grossProfit = netSales - cogs;

            // ── Sale Returns ───────────────────────────────
            var returnTotal = await _db.SaleReturns
                .Include(r => r.Sale)
                .Where(r => r.ReturnDate >= start && r.ReturnDate < end)
                .SumAsync(r => (decimal?)r.TotalAmount) ?? 0;

            // ── Expenses ───────────────────────────────────
            var expenses = await _db.Expenses
                .Include(e => e.ExpenseCategory)
                .Where(e => e.ExpenseDate >= start && e.ExpenseDate < end)
                .GroupBy(e => e.ExpenseCategory.CategoryName)
                .Select(g => new ExpenseCategorySummaryDto
                {
                    CategoryName = g.Key,
                    Amount = g.Sum(x => x.Amount)
                })
                .ToListAsync();

            var totalExpense = expenses.Sum(e => e.Amount);
            var totalExp = totalExpense == 0 ? 1 : totalExpense;   // division by zero এড়াতে

            // Expense percentage হিসাব
            expenses.ForEach(e => e.Percentage = Math.Round(e.Amount / totalExp * 100, 2));

            var finalNetSales = netSales - returnTotal;
            var netProfit = grossProfit - totalExpense;
            var margin = finalNetSales > 0
                ? Math.Round(netProfit / finalNetSales * 100, 2)
                : 0;

            return ApiResponse<ProfitLossReportDto>.Ok(new ProfitLossReportDto
            {
                FromDate = start,
                ToDate = end.AddDays(-1),
                GrossSales = grossSales,
                SalesDiscount = discount,
                SalesReturn = returnTotal,
                NetSales = finalNetSales,
                CostOfGoodsSold = cogs,
                GrossProfit = grossProfit,
                TotalExpenses = totalExpense,
                ExpenseBreakdown = expenses,
                NetProfit = netProfit,
                ProfitMargin = margin
            });
        }

        // ════════════════════════════════════════════════
        //  PURCHASE REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<PurchaseReportDto>> GetPurchaseReportAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var purchases = await _db.Purchases
                .Include(p => p.Supplier)
                .Where(p => p.PurchaseDate >= start && p.PurchaseDate < end)
                .OrderByDescending(p => p.PurchaseDate)
                .ToListAsync();

            var items = purchases.Select(p => new PurchaseSummaryItemDto
            {
                PurchaseId = p.PurchaseId,
                PurchaseNo = p.PurchaseNo,
                SupplierName = p.Supplier.SupplierName,
                PurchaseDate = p.PurchaseDate,
                GrandTotal = p.GrandTotal,
                PaidAmount = p.PaidAmount,
                DueAmount = p.DueAmount,
                Status = p.Status.ToString()
            }).ToList();

            return ApiResponse<PurchaseReportDto>.Ok(new PurchaseReportDto
            {
                FromDate = start,
                ToDate = end.AddDays(-1),
                TotalPurchases = purchases.Count,
                TotalAmount = purchases.Sum(p => p.GrandTotal),
                TotalPaid = purchases.Sum(p => p.PaidAmount),
                TotalDue = purchases.Sum(p => p.DueAmount),
                Items = items
            });
        }

        // ════════════════════════════════════════════════
        //  SUPPLIER DUE REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<SupplierDueReportDto>>> GetSupplierDueReportAsync()
        {
            var result = await _db.Suppliers
                .Where(s => s.CurrentDue > 0)
                .Select(s => new SupplierDueReportDto
                {
                    SupplierId = s.SupplierId,
                    SupplierName = s.SupplierName,
                    Phone = s.Phone,
                    OpeningDue = s.OpeningDue,
                    TotalPurchase = s.Purchases.Sum(p => p.GrandTotal),
                    TotalPaid = s.Purchases.Sum(p => p.PaidAmount),
                    CurrentDue = s.CurrentDue
                })
                .OrderByDescending(s => s.CurrentDue)
                .ToListAsync();

            return ApiResponse<List<SupplierDueReportDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  STOCK REPORT — বর্তমান স্টকের সম্পূর্ণ তালিকা
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<StockReportDto>>> GetStockReportAsync()
        {
            var result = await _db.Products
                .Include(p => p.Category)
                .Include(p => p.Brand)
                .Include(p => p.UOM)
                .Where(p => p.IsActive)
                .OrderBy(p => p.ProductName)
                .Select(p => new StockReportDto
                {
                    ProductId = p.ProductId,
                    ProductName = p.ProductName,
                    CategoryName = p.Category.CategoryName,
                    BrandName = p.Brand.BrandName,
                    UOMShortName = p.UOM.ShortName,
                    Barcode = p.Barcode,
                    CostPrice = p.CostPrice,
                    SellingPrice = p.SellingPrice,
                    CurrentStock = p.CurrentStockQty,
                    ReorderLevel = p.ReorderLevel,
                    StockValue = p.CurrentStockQty * p.CostPrice,
                    IsLowStock = p.CurrentStockQty <= p.ReorderLevel
                })
                .ToListAsync();

            return ApiResponse<List<StockReportDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  LOW STOCK REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<StockReportDto>>> GetLowStockReportAsync()
        {
            var result = await _db.Products
                .Include(p => p.Category)
                .Include(p => p.Brand)
                .Include(p => p.UOM)
                .Where(p => p.IsActive && p.CurrentStockQty <= p.ReorderLevel)
                .OrderBy(p => p.CurrentStockQty)
                .Select(p => new StockReportDto
                {
                    ProductId = p.ProductId,
                    ProductName = p.ProductName,
                    CategoryName = p.Category.CategoryName,
                    BrandName = p.Brand.BrandName,
                    UOMShortName = p.UOM.ShortName,
                    Barcode = p.Barcode,
                    CostPrice = p.CostPrice,
                    SellingPrice = p.SellingPrice,
                    CurrentStock = p.CurrentStockQty,
                    ReorderLevel = p.ReorderLevel,
                    StockValue = p.CurrentStockQty * p.CostPrice,
                    IsLowStock = true
                })
                .ToListAsync();

            return ApiResponse<List<StockReportDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  EXPENSE REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ExpenseReportDto>> GetExpenseReportAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var expenses = await _db.Expenses
                .Include(e => e.ExpenseCategory)
                .Where(e => e.ExpenseDate >= start && e.ExpenseDate < end)
                .OrderByDescending(e => e.ExpenseDate)
                .ToListAsync();

            var totalExpense = expenses.Sum(e => e.Amount);
            var totalExp = totalExpense == 0 ? 1 : totalExpense;

            var byCategory = expenses
                .GroupBy(e => e.ExpenseCategory.CategoryName)
                .Select(g => new ExpenseCategorySummaryDto
                {
                    CategoryName = g.Key,
                    Amount = g.Sum(x => x.Amount),
                    Percentage = Math.Round(g.Sum(x => x.Amount) / totalExp * 100, 2)
                })
                .OrderByDescending(x => x.Amount)
                .ToList();

            var items = expenses.Select(e => new ExpenseItemDto
            {
                ExpenseNo = e.ExpenseNo,
                CategoryName = e.ExpenseCategory.CategoryName,
                Title = e.Title,
                Amount = e.Amount,
                ExpenseDate = e.ExpenseDate,
                PaymentMethod = e.PaymentMethod.ToString()
            }).ToList();

            return ApiResponse<ExpenseReportDto>.Ok(new ExpenseReportDto
            {
                FromDate = start,
                ToDate = end.AddDays(-1),
                TotalExpense = totalExpense,
                ByCategory = byCategory,
                Items = items
            });
        }

        // ════════════════════════════════════════════════
        //  CUSTOMER DUE REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<CustomerDueReportDto>>> GetCustomerDueReportAsync()
        {
            var result = await _db.Customers
                .Where(c => c.CurrentDue > 0)
                .Select(c => new CustomerDueReportDto
                {
                    CustomerId = c.CustomerId,
                    CustomerName = c.CustomerName,
                    Phone = c.Phone,
                    OpeningDue = c.OpeningDue,
                    TotalSale = c.Sales.Where(s => s.SaleStatus == SaleStatus.Completed).Sum(s => s.GrandTotal),
                    TotalPaid = c.Sales.Where(s => s.SaleStatus == SaleStatus.Completed).Sum(s => s.PaidAmount),
                    CurrentDue = c.CurrentDue
                })
                .OrderByDescending(c => c.CurrentDue)
                .ToListAsync();

            return ApiResponse<List<CustomerDueReportDto>>.Ok(result);
        }
    }
}
