using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.Interfaces.Report;
using SmartMart.Domain.Entities.Sales;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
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
        //  DASHBOARD
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<DashboardDto>> GetDashboardAsync()
        {
            var today = DateTime.UtcNow.Date;
            var tomorrow = today.AddDays(1);
            var monthStart = new DateTime(today.Year, today.Month, 1);
            var last7Start = today.AddDays(-6);

            var todaySales = await _db.Sales
                .AsNoTracking()
                .Where(s => s.SaleDate >= today && s.SaleDate < tomorrow
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var todaySaleIds = todaySales.Select(s => s.SaleId).ToList();
            var todayCOGS = await _db.SaleDetails
                .AsNoTracking()
                .Where(d => todaySaleIds.Contains(d.SaleId))
                .SumAsync(d => (decimal?)d.UnitCost * d.Quantity) ?? 0;

            var todayExpense = await _db.Expenses
                .AsNoTracking()
                .Where(e => e.ExpenseDate >= today && e.ExpenseDate < tomorrow)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;

            var monthSales = await _db.Sales
                .AsNoTracking()
                .Where(s => s.SaleDate >= monthStart && s.SaleDate < tomorrow
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var monthSaleIds = monthSales.Select(s => s.SaleId).ToList();
            var monthCOGS = await _db.SaleDetails
                .AsNoTracking()
                .Where(d => monthSaleIds.Contains(d.SaleId))
                .SumAsync(d => (decimal?)d.UnitCost * d.Quantity) ?? 0;

            var monthExpense = await _db.Expenses
                .AsNoTracking()
                .Where(e => e.ExpenseDate >= monthStart && e.ExpenseDate < tomorrow)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;

            var allProducts = await _db.Products.AsNoTracking().Where(p => p.IsActive).ToListAsync();
            var lowStock = allProducts.Count(p => p.CurrentStockQty > 0 && p.CurrentStockQty <= p.ReorderLevel);
            var outOfStock = allProducts.Count(p => p.CurrentStockQty <= 0);

            var totalSupplierDue = await _db.Suppliers.SumAsync(s => (decimal?)s.CurrentDue) ?? 0;
            var totalCustomerDue = await _db.Customers.SumAsync(c => (decimal?)c.CurrentDue) ?? 0;

            var last7Sales = await _db.Sales
                .AsNoTracking()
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

            var last7Filled = Enumerable.Range(0, 7)
                .Select(i => last7Start.AddDays(i))
                .Select(date => last7Sales.FirstOrDefault(s => s.Date.Date == date.Date)
                    ?? new SalesSummaryDto { Date = date, Label = date.ToString("dd MMM") })
                .ToList();

            var topProducts = await _db.SaleDetails
                .AsNoTracking()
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

            return ApiResponse<DashboardDto>.Ok(new DashboardDto
            {
                TodaySales = todayNet,
                TodayProfit = todayNet - todayCOGS - todayExpense,
                TodayInvoices = todaySales.Count,
                TodayExpense = todayExpense,
                MonthSales = monthNet,
                MonthProfit = monthNet - monthCOGS - monthExpense,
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
        //  DAILY SALES REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<DailySalesReportDto>> GetDailySalesAsync(DateTime date)
        {
            var start = date.Date;
            var end = start.AddDays(1);

            var sales = await _db.Sales
                .AsNoTracking()
                .Include(s => s.Customer)
                .Include(s => s.SaleDetails)
                    .ThenInclude(d => d.Product)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .OrderByDescending(s => s.SaleDate)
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
                .Take(10)
                .ToList();

            var invoices = sales.Select(s => new SaleInvoiceBriefDto
            {
                SaleId = s.SaleId,
                InvoiceNo = s.InvoiceNo,
                SaleDate = s.SaleDate,
                CustomerName = s.Customer?.CustomerName ?? "Walk-in",
                SubTotal = s.SubTotal,
                DiscountAmount = s.DiscountAmount,
                GrandTotal = s.GrandTotal,
                PaidAmount = s.PaidAmount,
                DueAmount = s.DueAmount,
                Status = s.DueAmount > 0 ? "Due" : "Completed"
            }).ToList();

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
                TopProducts = topProducts,
                Invoices = invoices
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
                .AsNoTracking()
                .Include(s => s.Customer)
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .OrderByDescending(s => s.SaleDate)
                .ToListAsync();

            var dailySales = Enumerable.Range(1, daysInMonth).Select(day =>
            {
                var dayDate = new DateTime(year, month, day);
                var daySales = sales.Where(s => s.SaleDate.Date == dayDate).ToList();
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

            var invoices = sales.Select(s => new SaleInvoiceBriefDto
            {
                SaleId = s.SaleId,
                InvoiceNo = s.InvoiceNo,
                SaleDate = s.SaleDate,
                CustomerName = s.Customer?.CustomerName ?? "Walk-in",
                SubTotal = s.SubTotal,
                DiscountAmount = s.DiscountAmount,
                GrandTotal = s.GrandTotal,
                PaidAmount = s.PaidAmount,
                DueAmount = s.DueAmount,
                Status = s.DueAmount > 0 ? "Due" : "Completed"
            }).ToList();

            return ApiResponse<MonthlySalesReportDto>.Ok(new MonthlySalesReportDto
            {
                Month = month,
                Year = year,
                MonthName = start.ToString("MMMM yyyy"),
                TotalSales = totalSales,
                TotalProfit = totalSales - totalCOGS,
                TotalOrders = sales.Count,
                TotalPaid = sales.Sum(s => s.PaidAmount),
                TotalDue = sales.Sum(s => s.DueAmount),
                DailySales = dailySales,
                Invoices = invoices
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
                .AsNoTracking()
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
                    TotalOrders = mSales.Count,
                    PaidAmount = mSales.Sum(s => s.PaidAmount),
                    DueAmount = mSales.Sum(s => s.DueAmount)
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
                TotalPaid = sales.Sum(s => s.PaidAmount),
                TotalDue = sales.Sum(s => s.DueAmount),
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

            var sales = await _db.Sales
                .AsNoTracking()
                .Include(s => s.Customer)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .OrderByDescending(s => s.SaleDate)
                .ToListAsync();

            var result = sales
                .GroupBy(s => s.SaleDate.Date)
                .OrderBy(g => g.Key)
                .Select(g => new SalesSummaryDto
                {
                    Date = g.Key,
                    Label = g.Key.ToString("dd MMM yyyy"),
                    TotalInvoices = g.Count(),
                    SubTotal = g.Sum(s => s.SubTotal),
                    Discount = g.Sum(s => s.DiscountAmount),
                    GrandTotal = g.Sum(s => s.GrandTotal),
                    PaidAmount = g.Sum(s => s.PaidAmount),
                    DueAmount = g.Sum(s => s.DueAmount),
                    Invoices = g.Select(s => new SaleInvoiceBriefDto
                    {
                        SaleId = s.SaleId,
                        InvoiceNo = s.InvoiceNo,
                        SaleDate = s.SaleDate,
                        CustomerName = s.Customer?.CustomerName ?? "Walk-in",
                        SubTotal = s.SubTotal,
                        DiscountAmount = s.DiscountAmount,
                        GrandTotal = s.GrandTotal,
                        PaidAmount = s.PaidAmount,
                        DueAmount = s.DueAmount,
                        Status = s.DueAmount > 0 ? "Due" : "Completed"
                    }).ToList()
                })
                .ToList();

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
                .AsNoTracking()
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
                .AsNoTracking()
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
        //  PROFIT & LOSS REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ProfitLossReportDto>> GetProfitLossAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var sales = await _db.Sales
                .AsNoTracking()
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= start && s.SaleDate < end
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var grossSales = sales.Sum(s => s.SubTotal);
            var discount = sales.Sum(s => s.DiscountAmount);
            var netSalesBeforeReturns = sales.Sum(s => s.GrandTotal);
            var cogs = sales.SelectMany(s => s.SaleDetails)
                            .Sum(d => d.UnitCost * d.Quantity);

            var returnTotal = await _db.SaleReturns
                .AsNoTracking()
                .Where(r => r.ReturnDate >= start && r.ReturnDate < end)
                .SumAsync(r => (decimal?)r.TotalAmount) ?? 0;

            var finalNetSales = netSalesBeforeReturns - returnTotal;
            var grossProfit = finalNetSales - cogs;

            var expenses = await _db.Expenses
                .AsNoTracking()
                .Include(e => e.ExpenseCategory)
                .Where(e => e.ExpenseDate >= start && e.ExpenseDate < end)
                .GroupBy(e => e.ExpenseCategory.CategoryName)
                .Select(g => new ExpenseCategorySummaryDto
                {
                    CategoryName = g.Key,
                    Amount = g.Sum(x => x.Amount)
                })
                .OrderByDescending(x => x.Amount)
                .ToListAsync();

            var totalExpense = expenses.Sum(e => e.Amount);
            var totalExpDivisor = totalExpense == 0 ? 1 : totalExpense;
            expenses.ForEach(e => e.Percentage = Math.Round(e.Amount / totalExpDivisor * 100, 2));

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
        //  PURCHASE REPORT (with supplier summary & line items)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<PurchaseReportDto>> GetPurchaseReportAsync(DateTime from, DateTime to)
        {
            var start = from.Date;
            var end = to.Date.AddDays(1);

            var purchases = await _db.Purchases
                .AsNoTracking()
                .Include(p => p.Supplier)
                .Include(p => p.PurchaseDetails)
                    .ThenInclude(d => d.Product).ThenInclude(pr => pr.Category)
                .Include(p => p.PurchaseDetails)
                    .ThenInclude(d => d.Product).ThenInclude(pr => pr.Brand)
                .Include(p => p.PurchaseDetails)
                    .ThenInclude(d => d.Product).ThenInclude(pr => pr.UOM)
                .Where(p => p.PurchaseDate >= start && p.PurchaseDate < end)
                .OrderByDescending(p => p.PurchaseDate)
                .ToListAsync();

            var totalAmount = purchases.Sum(p => p.GrandTotal);
            var totalAmountDiv = totalAmount > 0 ? totalAmount : 1m;

            var supplierSummary = purchases
                .GroupBy(p => new
                {
                    p.SupplierId,
                    SupplierName = p.Supplier?.SupplierName ?? "Unknown",
                    p.Supplier?.Phone,
                    p.Supplier?.Email
                })
                .Select(g =>
                {
                    var sTotal = g.Sum(x => x.GrandTotal);
                    return new SupplierPurchaseSummaryDto
                    {
                        SupplierId = g.Key.SupplierId,
                        SupplierName = g.Key.SupplierName,
                        Phone = g.Key.Phone,
                        Email = g.Key.Email,
                        TotalPurchases = g.Count(),
                        TotalAmount = sTotal,
                        TotalPaid = g.Sum(x => x.PaidAmount),
                        TotalDue = g.Sum(x => x.DueAmount),
                        Percentage = totalAmount > 0 ? Math.Round(sTotal / totalAmountDiv * 100, 1) : 0
                    };
                })
                .OrderByDescending(s => s.TotalAmount)
                .ToList();

            var items = purchases.Select(p => new PurchaseSummaryItemDto
            {
                PurchaseId = p.PurchaseId,
                PurchaseNo = p.PurchaseNo,
                PurchaseDate = p.PurchaseDate,
                SupplierId = p.SupplierId,
                SupplierName = p.Supplier?.SupplierName ?? "Unknown",
                SupplierPhone = p.Supplier?.Phone,
                SupplierEmail = p.Supplier?.Email,
                SupplierAddress = p.Supplier?.Address,
                SubTotal = p.SubTotal,
                DiscountAmount = p.DiscountAmount,
                GrandTotal = p.GrandTotal,
                PaidAmount = p.PaidAmount,
                DueAmount = p.DueAmount,
                Status = p.DueAmount <= 0 ? "Paid" : (p.PaidAmount > 0 ? "Partial" : p.Status.ToString()),
                Items = p.PurchaseDetails.Select(d => new PurchaseItemDetailDto
                {
                    ProductId = d.ProductId,
                    ProductName = d.Product?.ProductName ?? "Product",
                    ProductCode = d.Product?.SKU ?? d.Product?.Barcode,
                    CategoryName = d.Product?.Category?.CategoryName,
                    BrandName = d.Product?.Brand?.BrandName,
                    UomName = d.Product?.UOM?.ShortName ?? d.Product?.UOM?.UOMName ?? "pcs",
                    Quantity = d.Quantity,
                    UnitCost = d.UnitCost,
                    TotalCost = d.LineTotal
                }).ToList()
            }).ToList();

            return ApiResponse<PurchaseReportDto>.Ok(new PurchaseReportDto
            {
                FromDate = start,
                ToDate = end.AddDays(-1),
                TotalPurchases = purchases.Count,
                TotalAmount = totalAmount,
                TotalPaid = purchases.Sum(p => p.PaidAmount),
                TotalDue = purchases.Sum(p => p.DueAmount),
                TotalSuppliers = supplierSummary.Count,
                AveragePurchaseAmount = purchases.Count > 0 ? Math.Round(totalAmount / purchases.Count, 2) : 0,
                SupplierSummary = supplierSummary,
                Items = items
            });
        }

        // ════════════════════════════════════════════════
        //  SUPPLIER DUE REPORT (all active/due suppliers)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<SupplierDueReportDto>>> GetSupplierDueReportAsync()
        {
            var result = await _db.Suppliers
                .AsNoTracking()
                .Select(s => new SupplierDueReportDto
                {
                    SupplierId = s.SupplierId,
                    SupplierName = s.SupplierName,
                    Phone = s.Phone,
                    Email = s.Email,
                    Address = s.Address,
                    OpeningDue = s.OpeningDue,
                    TotalPurchase = s.Purchases.Sum(p => (decimal?)p.GrandTotal) ?? 0,
                    TotalPaid = s.Purchases.Sum(p => (decimal?)p.PaidAmount) ?? 0,
                    CurrentDue = s.CurrentDue
                })
                .OrderByDescending(s => s.CurrentDue)
                .ThenBy(s => s.SupplierName)
                .ToListAsync();

            return ApiResponse<List<SupplierDueReportDto>>.Ok(result);
        }

        // ════════════════════════════════════════════════
        //  STOCK REPORT (with movement history & turnover)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<StockReportDto>>> GetStockReportAsync()
        {
            return await BuildStockReportAsync(lowStockOnly: false);
        }

        public async Task<ApiResponse<List<StockReportDto>>> GetLowStockReportAsync()
        {
            return await BuildStockReportAsync(lowStockOnly: true);
        }

        private async Task<ApiResponse<List<StockReportDto>>> BuildStockReportAsync(bool lowStockOnly)
        {
            var productsQuery = _db.Products
                .AsNoTracking()
                .Include(p => p.Category)
                .Include(p => p.Brand)
                .Include(p => p.UOM)
                .Where(p => p.IsActive);

            if (lowStockOnly)
                productsQuery = productsQuery.Where(p => p.CurrentStockQty <= p.ReorderLevel);

            var products = await productsQuery
                .OrderBy(p => lowStockOnly ? p.CurrentStockQty : 0)
                .ThenBy(p => p.ProductName)
                .ToListAsync();

            var productIds = products.Select(p => p.ProductId).ToList();

            var purchaseHistory = await _db.PurchaseDetails
                .AsNoTracking()
                .Include(d => d.Purchase)
                .Where(d => productIds.Contains(d.ProductId))
                .Select(d => new
                {
                    d.ProductId,
                    Date = d.Purchase.PurchaseDate,
                    d.Quantity,
                    Ref = d.Purchase.PurchaseNo
                })
                .ToListAsync();

            var saleHistory = await _db.SaleDetails
                .AsNoTracking()
                .Include(d => d.Sale)
                .Where(d => productIds.Contains(d.ProductId) && d.Sale.SaleStatus == SaleStatus.Completed)
                .Select(d => new
                {
                    d.ProductId,
                    Date = d.Sale.SaleDate,
                    d.Quantity,
                    Ref = d.Sale.InvoiceNo
                })
                .ToListAsync();

            var adjustments = await _db.StockAdjustments
                .AsNoTracking()
                .Where(a => productIds.Contains(a.ProductId))
                .OrderByDescending(a => a.AdjustmentDate)
                .ToListAsync();

            var purchasesByProd = purchaseHistory.GroupBy(x => x.ProductId).ToDictionary(g => g.Key, g => g.ToList());
            var salesByProd = saleHistory.GroupBy(x => x.ProductId).ToDictionary(g => g.Key, g => g.ToList());
            var adjByProd = adjustments.GroupBy(x => x.ProductId).ToDictionary(g => g.Key, g => g.ToList());

            var result = products.Select(p =>
            {
                var pList = purchasesByProd.GetValueOrDefault(p.ProductId) ?? new();
                var sList = salesByProd.GetValueOrDefault(p.ProductId) ?? new();
                var aList = adjByProd.GetValueOrDefault(p.ProductId) ?? new();

                var history = new List<StockEntryHistoryDto>();

                foreach (var ph in pList)
                {
                    history.Add(new StockEntryHistoryDto
                    {
                        EntryDate = ph.Date,
                        EntryType = "Purchase",
                        Quantity = ph.Quantity,
                        PreviousStock = 0,
                        NewStock = ph.Quantity,
                        PerformedBy = "Admin",
                        ReferenceNo = ph.Ref,
                        Note = "Stock received via purchase"
                    });
                }

                foreach (var sh in sList)
                {
                    history.Add(new StockEntryHistoryDto
                    {
                        EntryDate = sh.Date,
                        EntryType = "Sale",
                        Quantity = -sh.Quantity,
                        PreviousStock = 0,
                        NewStock = 0,
                        PerformedBy = "POS",
                        ReferenceNo = sh.Ref,
                        Note = "Sold via POS"
                    });
                }

                foreach (var ah in aList)
                {
                    var isDamage = ah.AdjustmentType == AdjustmentType.Damage || ah.AdjustmentType == AdjustmentType.Loss;
                    var signedQty = isDamage ? -Math.Abs(ah.Quantity) : ah.Quantity;
                    history.Add(new StockEntryHistoryDto
                    {
                        EntryDate = ah.AdjustmentDate,
                        EntryType = isDamage ? "Damage" : "Adjustment",
                        Quantity = signedQty,
                        PreviousStock = ah.StockAfter - signedQty,
                        NewStock = ah.StockAfter,
                        PerformedBy = "System",
                        ReferenceNo = ah.AdjustmentNo,
                        Note = ah.Reason ?? ah.Note
                    });
                }

                history = history.OrderByDescending(h => h.EntryDate).Take(15).ToList();

                var totalIn = pList.Sum(x => x.Quantity) + aList.Where(a => a.Quantity > 0 && a.AdjustmentType != AdjustmentType.Damage && a.AdjustmentType != AdjustmentType.Loss).Sum(a => a.Quantity);
                var totalOut = sList.Sum(x => x.Quantity);
                var damaged = aList.Where(a => a.AdjustmentType == AdjustmentType.Damage || a.AdjustmentType == AdjustmentType.Loss).Sum(a => Math.Abs(a.Quantity));
                var lastEntry = history.FirstOrDefault()?.EntryDate ?? p.UpdatedAt ?? p.CreatedAt;
                var turnover = p.CurrentStockQty > 0 ? Math.Round((decimal)totalOut / p.CurrentStockQty, 2) : (totalOut > 0 ? totalOut : 0);

                return new StockReportDto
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
                    IsLowStock = p.CurrentStockQty <= p.ReorderLevel,
                    LastStockEntryDate = lastEntry,
                    LastStockEntryBy = history.FirstOrDefault()?.PerformedBy ?? "System",
                    TotalStockEntries = totalIn,
                    TotalStockOut = totalOut,
                    DamagedStock = damaged,
                    StockTurnover = turnover,
                    StockHistory = history
                };
            }).ToList();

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
                .AsNoTracking()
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
                .AsNoTracking()
                .Select(c => new CustomerDueReportDto
                {
                    CustomerId = c.CustomerId,
                    CustomerName = c.CustomerName,
                    Phone = c.Phone,
                    Email = c.Email,
                    OpeningDue = c.OpeningDue,
                    TotalSale = c.Sales.Where(s => s.SaleStatus == SaleStatus.Completed).Sum(s => (decimal?)s.GrandTotal) ?? 0,
                    TotalPaid = c.Sales.Where(s => s.SaleStatus == SaleStatus.Completed).Sum(s => (decimal?)s.PaidAmount) ?? 0,
                    Discount = c.Sales.Where(s => s.SaleStatus == SaleStatus.Completed).Sum(s => (decimal?)s.DiscountAmount) ?? 0,
                    CurrentDue = c.CurrentDue,
                    LastTransactionDate = c.Sales
                        .Where(s => s.SaleStatus == SaleStatus.Completed)
                        .OrderByDescending(s => s.SaleDate)
                        .Select(s => (DateTime?)s.SaleDate)
                        .FirstOrDefault()
                })
                .OrderByDescending(c => c.CurrentDue)
                .ThenBy(c => c.CustomerName)
                .ToListAsync();

            return ApiResponse<List<CustomerDueReportDto>>.Ok(result);
        }

        public async Task<ApiResponse<object>> SendCustomerDueReminderAsync(int customerId)
        {
            var customer = await _db.Customers.AsNoTracking().FirstOrDefaultAsync(c => c.CustomerId == customerId);
            if (customer == null)
                return ApiResponse<object>.Fail("Customer not found.");

            return ApiResponse<object>.Ok(new
            {
                customer.CustomerId,
                customer.CustomerName,
                customer.Phone,
                customer.CurrentDue,
                SentAt = DateTime.UtcNow,
                Status = "Queued"
            }, $"Payment reminder recorded for {customer.CustomerName}.");
        }

        // ════════════════════════════════════════════════
        //  COMPARISON REPORT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ComparisonReportDto>> GetComparisonReportAsync(string type, int period1, int period2)
        {
            var normalizedType = string.IsNullOrWhiteSpace(type) ? "month" : type.ToLowerInvariant();
            var (p1Start, p1End, p1Label) = ResolvePeriodRange(normalizedType, period1);
            var (p2Start, p2End, p2Label) = ResolvePeriodRange(normalizedType, period2);

            var p1Sales = await _db.Sales.AsNoTracking()
                .Include(s => s.SaleDetails).ThenInclude(d => d.Product).ThenInclude(p => p.Category)
                .Where(s => s.SaleDate >= p1Start && s.SaleDate < p1End && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var p2Sales = await _db.Sales.AsNoTracking()
                .Include(s => s.SaleDetails).ThenInclude(d => d.Product).ThenInclude(p => p.Category)
                .Where(s => s.SaleDate >= p2Start && s.SaleDate < p2End && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var p1Expense = await _db.Expenses.AsNoTracking()
                .Where(e => e.ExpenseDate >= p1Start && e.ExpenseDate < p1End)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;

            var p2Expense = await _db.Expenses.AsNoTracking()
                .Where(e => e.ExpenseDate >= p2Start && e.ExpenseDate < p2End)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;

            var p1Purchase = await _db.Purchases.AsNoTracking()
                .Where(p => p.PurchaseDate >= p1Start && p.PurchaseDate < p1End)
                .SumAsync(p => (decimal?)p.GrandTotal) ?? 0;

            var p2Purchase = await _db.Purchases.AsNoTracking()
                .Where(p => p.PurchaseDate >= p2Start && p.PurchaseDate < p2End)
                .SumAsync(p => (decimal?)p.GrandTotal) ?? 0;

            var p1Total = p1Sales.Sum(s => s.GrandTotal);
            var p2Total = p2Sales.Sum(s => s.GrandTotal);
            var p1Cogs = p1Sales.SelectMany(s => s.SaleDetails).Sum(d => d.UnitCost * d.Quantity);
            var p2Cogs = p2Sales.SelectMany(s => s.SaleDetails).Sum(d => d.UnitCost * d.Quantity);
            var p1Profit = p1Total - p1Cogs - p1Expense;
            var p2Profit = p2Total - p2Cogs - p2Expense;
            var p1Avg = p1Sales.Count > 0 ? Math.Round(p1Total / p1Sales.Count, 2) : 0;
            var p2Avg = p2Sales.Count > 0 ? Math.Round(p2Total / p2Sales.Count, 2) : 0;

            decimal CalcGrowth(decimal v1, decimal v2)
            {
                if (v2 == 0) return v1 > 0 ? 100 : 0;
                return Math.Round((v1 - v2) / Math.Abs(v2) * 100, 1);
            }

            var growth = CalcGrowth(p1Total, p2Total);
            var diff = p1Total - p2Total;

            var summaries = new List<ComparisonSummaryDto>
            {
                BuildSummary("Total Sales", p1Total, p2Total, "💰", higherIsBetter: true),
                BuildSummary("Net Profit", p1Profit, p2Profit, "📈", higherIsBetter: true),
                BuildSummary("Total Orders", p1Sales.Count, p2Sales.Count, "🧾", higherIsBetter: true),
                BuildSummary("Avg Order Value", p1Avg, p2Avg, "🛒", higherIsBetter: true),
                BuildSummary("Total Purchases", p1Purchase, p2Purchase, "📦", higherIsBetter: false),
                BuildSummary("Total Expenses", p1Expense, p2Expense, "💸", higherIsBetter: false)
            };

            var p1Cats = p1Sales.SelectMany(s => s.SaleDetails)
                .GroupBy(d => d.Product?.Category?.CategoryName ?? "Uncategorized")
                .ToDictionary(g => g.Key, g => g.Sum(x => x.LineTotal));

            var p2Cats = p2Sales.SelectMany(s => s.SaleDetails)
                .GroupBy(d => d.Product?.Category?.CategoryName ?? "Uncategorized")
                .ToDictionary(g => g.Key, g => g.Sum(x => x.LineTotal));

            var allCategories = p1Cats.Keys.Union(p2Cats.Keys).Distinct().OrderBy(x => x);
            var details = allCategories.Select(cat =>
            {
                var v1 = p1Cats.GetValueOrDefault(cat, 0);
                var v2 = p2Cats.GetValueOrDefault(cat, 0);
                var gPct = CalcGrowth(v1, v2);
                return new ComparisonDetailDto
                {
                    ItemName = cat,
                    Period1Value = v1,
                    Period2Value = v2,
                    Difference = v1 - v2,
                    GrowthPercent = gPct,
                    IsPositive = v1 >= v2
                };
            }).OrderByDescending(d => d.Period1Value + d.Period2Value).ToList();

            return ApiResponse<ComparisonReportDto>.Ok(new ComparisonReportDto
            {
                ComparisonType = normalizedType,
                Period1Label = p1Label,
                Period2Label = p2Label,
                Period1Value = p1Total,
                Period2Value = p2Total,
                Difference = diff,
                GrowthPercent = growth,
                IsPositive = diff >= 0,
                Trend = diff > 0 ? "Upward Growth" : (diff < 0 ? "Decline" : "Stable"),
                Details = details,
                Summaries = summaries
            });

            ComparisonSummaryDto BuildSummary(string metric, decimal v1, decimal v2, string icon, bool higherIsBetter)
            {
                var g = CalcGrowth(v1, v2);
                var isBetter = higherIsBetter ? v1 >= v2 : v1 <= v2;
                return new ComparisonSummaryDto
                {
                    Metric = metric,
                    Period1Value = v1,
                    Period2Value = v2,
                    GrowthPercent = g,
                    Status = v1 == v2 ? "Same" : (isBetter ? "Better" : "Worse"),
                    Icon = icon
                };
            }
        }

        private static (DateTime Start, DateTime End, string Label) ResolvePeriodRange(string type, int offset)
        {
            var now = DateTime.UtcNow.Date;
            offset = Math.Max(0, offset);

            if (type == "week")
            {
                var diffToMon = ((int)now.DayOfWeek + 6) % 7;
                var thisWeekStart = now.AddDays(-diffToMon);
                var start = thisWeekStart.AddDays(-7 * offset);
                var end = start.AddDays(7);
                var label = offset == 0 ? $"This Week ({start:dd MMM})" : $"{start:dd MMM} - {end.AddDays(-1):dd MMM}";
                return (start, end, label);
            }

            if (type == "year")
            {
                var year = now.Year - offset;
                var start = new DateTime(year, 1, 1);
                var end = start.AddYears(1);
                return (start, end, $"Year {year}");
            }

            // default: month
            var monthStart = new DateTime(now.Year, now.Month, 1).AddMonths(-offset);
            return (monthStart, monthStart.AddMonths(1), monthStart.ToString("MMMM yyyy"));
        }

        // ════════════════════════════════════════════════
        //  SALES ANALYTICS
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<SalesAnalyticsDto>> GetSalesAnalyticsAsync(DateTime? date = null)
        {
            var refDate = (date ?? DateTime.UtcNow).Date;
            var tomorrow = refDate.AddDays(1);
            var yesterday = refDate.AddDays(-1);
            var weekStart = refDate.AddDays(-6);
            var prevWeekStart = refDate.AddDays(-13);
            var monthStart = new DateTime(refDate.Year, refDate.Month, 1);
            var prevMonthStart = monthStart.AddMonths(-1);
            var yearStart = new DateTime(refDate.Year, 1, 1);

            var allYearSales = await _db.Sales
                .AsNoTracking()
                .Include(s => s.SaleDetails).ThenInclude(d => d.Product).ThenInclude(p => p.Category)
                .Where(s => s.SaleDate >= (prevMonthStart < yearStart ? prevMonthStart : yearStart)
                         && s.SaleDate < tomorrow
                         && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var todaySalesList = allYearSales.Where(s => s.SaleDate >= refDate && s.SaleDate < tomorrow).ToList();
            var yesterdaySalesList = allYearSales.Where(s => s.SaleDate >= yesterday && s.SaleDate < refDate).ToList();
            var weekSalesList = allYearSales.Where(s => s.SaleDate >= weekStart && s.SaleDate < tomorrow).ToList();
            var prevWeekSalesList = allYearSales.Where(s => s.SaleDate >= prevWeekStart && s.SaleDate < weekStart).ToList();
            var monthSalesList = allYearSales.Where(s => s.SaleDate >= monthStart && s.SaleDate < tomorrow).ToList();
            var prevMonthSalesList = allYearSales.Where(s => s.SaleDate >= prevMonthStart && s.SaleDate < monthStart).ToList();
            var yearSalesList = allYearSales.Where(s => s.SaleDate >= yearStart && s.SaleDate < tomorrow).ToList();

            var todaySum = todaySalesList.Sum(s => s.GrandTotal);
            var yesterdaySum = yesterdaySalesList.Sum(s => s.GrandTotal);
            var weekSum = weekSalesList.Sum(s => s.GrandTotal);
            var prevWeekSum = prevWeekSalesList.Sum(s => s.GrandTotal);
            var monthSum = monthSalesList.Sum(s => s.GrandTotal);
            var prevMonthSum = prevMonthSalesList.Sum(s => s.GrandTotal);
            var yearSum = yearSalesList.Sum(s => s.GrandTotal);

            decimal Pct(decimal cur, decimal prev) => prev == 0 ? (cur > 0 ? 100 : 0) : Math.Round((cur - prev) / prev * 100, 1);

            var avgOrder = monthSalesList.Count > 0 ? Math.Round(monthSum / monthSalesList.Count, 2) : 0;
            var prevAvgOrder = prevMonthSalesList.Count > 0 ? Math.Round(prevMonthSum / prevMonthSalesList.Count, 2) : 0;

            var trend = Enumerable.Range(0, 14).Select(i =>
            {
                var d = refDate.AddDays(-13 + i);
                var dayList = allYearSales.Where(s => s.SaleDate.Date == d).ToList();
                var prevDayList = allYearSales.Where(s => s.SaleDate.Date == d.AddDays(-1)).ToList();
                var dayTotal = dayList.Sum(s => s.GrandTotal);
                var prevTotal = prevDayList.Sum(s => s.GrandTotal);
                return new SalesTrendDto
                {
                    Date = d.ToString("dd MMM"),
                    Sales = dayTotal,
                    Orders = dayList.Count,
                    GrowthPercent = Pct(dayTotal, prevTotal)
                };
            }).ToList();

            var topProducts = monthSalesList.SelectMany(s => s.SaleDetails)
                .GroupBy(d => new { d.ProductId, Name = d.Product?.ProductName ?? "Product" })
                .Select(g =>
                {
                    var rev = g.Sum(x => x.LineTotal);
                    var cost = g.Sum(x => x.UnitCost * x.Quantity);
                    var profit = rev - cost;
                    return new TopProductAnalyticsDto
                    {
                        ProductId = g.Key.ProductId,
                        ProductName = g.Key.Name,
                        Quantity = g.Sum(x => x.Quantity),
                        Revenue = rev,
                        Profit = profit,
                        ProfitMargin = rev > 0 ? Math.Round(profit / rev * 100, 1) : 0
                    };
                })
                .OrderByDescending(x => x.Revenue)
                .Take(10)
                .Select((x, idx) => { x.Rank = idx + 1; return x; })
                .ToList();

            var monthOrderTotal = Math.Max(monthSum, 1m);
            var peakHours = Enumerable.Range(8, 14).Select(h =>
            {
                var hSales = monthSalesList.Where(s => s.SaleDate.Hour == h).ToList();
                var amt = hSales.Sum(s => s.GrandTotal);
                return new PeakHourDto
                {
                    Hour = h,
                    HourLabel = $"{h:D2}:00",
                    Orders = hSales.Count,
                    Amount = amt,
                    Percentage = monthSum > 0 ? Math.Round(amt / monthOrderTotal * 100, 1) : 0
                };
            }).OrderByDescending(x => x.Amount).Take(8).ToList();

            var salesByCat = monthSalesList.SelectMany(s => s.SaleDetails)
                .GroupBy(d => d.Product?.Category?.CategoryName ?? "Uncategorized")
                .ToDictionary(g => g.Key, g => g.Sum(x => x.LineTotal));

            var avgDaily = weekSum / 7m;

            return ApiResponse<SalesAnalyticsDto>.Ok(new SalesAnalyticsDto
            {
                Date = refDate,
                TodaySales = todaySum,
                YesterdaySales = yesterdaySum,
                WeekSales = weekSum,
                MonthSales = monthSum,
                YearSales = yearSum,
                DayGrowthPercent = Pct(todaySum, yesterdaySum),
                WeekGrowthPercent = Pct(weekSum, prevWeekSum),
                MonthGrowthPercent = Pct(monthSum, prevMonthSum),
                TodayOrders = todaySalesList.Count,
                WeekOrders = weekSalesList.Count,
                MonthOrders = monthSalesList.Count,
                AverageOrderValue = avgOrder,
                AverageOrderValueGrowth = Pct(avgOrder, prevAvgOrder),
                SalesTrend = trend,
                TopProducts = topProducts,
                PeakHours = peakHours,
                SalesByCategory = salesByCat,
                Forecast = new SalesForecastDto
                {
                    ForecastDate = refDate.AddDays(1),
                    PredictedSales = Math.Round(avgDaily * 1.05m, 2),
                    LowerBound = Math.Round(avgDaily * 0.85m, 2),
                    UpperBound = Math.Round(avgDaily * 1.25m, 2),
                    ConfidenceLevel = 85,
                    Details = new List<ForecastDetailDto>(),
                    Suggestions = new List<ForecastSuggestionDto>
                    {
                        new()
                        {
                            Type = "Revenue",
                            Message = monthSum >= prevMonthSum
                                ? "Monthly sales are trending above last month."
                                : "Boost promotional offers on top-selling items to exceed last month.",
                            Priority = "Medium",
                            Action = "/reports/sales"
                        }
                    }
                }
            });
        }

        // ════════════════════════════════════════════════
        //  INVENTORY ANALYTICS
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<InventoryAnalyticsDto>> GetInventoryAnalyticsAsync()
        {
            var now = DateTime.UtcNow;
            var monthAgo = now.AddDays(-30);

            var products = await _db.Products
                .AsNoTracking()
                .Include(p => p.Category)
                .Include(p => p.Brand)
                .Include(p => p.UOM)
                .ToListAsync();

            var recentSales = await _db.SaleDetails
                .AsNoTracking()
                .Include(d => d.Sale)
                .Where(d => d.Sale.SaleDate >= monthAgo && d.Sale.SaleStatus == SaleStatus.Completed)
                .GroupBy(d => d.ProductId)
                .Select(g => new { ProductId = g.Key, Qty = g.Sum(x => x.Quantity), Revenue = g.Sum(x => x.LineTotal) })
                .ToDictionaryAsync(x => x.ProductId);

            var statuses = products.Where(p => p.IsActive).Select(p =>
            {
                var sold = recentSales.GetValueOrDefault(p.ProductId);
                var monthlyQty = sold?.Qty ?? 0;
                var monthlyRev = sold?.Revenue ?? 0;
                var dailyQty = Math.Round(monthlyQty / 30m, 2);
                var status = p.CurrentStockQty <= 0 ? "Out of Stock"
                    : (p.CurrentStockQty <= p.ReorderLevel ? "Low Stock"
                    : (p.CurrentStockQty > Math.Max(p.ReorderLevel, 10) * 3 ? "Overstock" : "Optimal"));
                var color = status == "Out of Stock" ? "#ef4444" : (status == "Low Stock" ? "#f59e0b" : (status == "Overstock" ? "#3b82f6" : "#22c55e"));
                var daysLeft = dailyQty > 0 ? (int)Math.Round(p.CurrentStockQty / dailyQty) : 999;

                return new StockStatusDto
                {
                    ProductId = p.ProductId,
                    ProductName = p.ProductName,
                    CategoryName = p.Category?.CategoryName ?? "Uncategorized",
                    BrandName = p.Brand?.BrandName ?? "-",
                    Uom = p.UOM?.ShortName ?? "pcs",
                    Barcode = p.Barcode ?? "-",
                    CurrentStock = p.CurrentStockQty,
                    ReorderLevel = p.ReorderLevel,
                    SafetyStock = p.ReorderLevel,
                    MaxStock = Math.Max(p.ReorderLevel * 4, 20),
                    QuantityToOrder = p.CurrentStockQty <= p.ReorderLevel ? Math.Max(p.ReorderLevel * 2 - p.CurrentStockQty, 1) : 0,
                    DaysInStock = Math.Max(1, (int)(now - p.CreatedAt).TotalDays),
                    CostPrice = p.CostPrice,
                    SellingPrice = p.SellingPrice,
                    StockValue = p.CurrentStockQty * p.CostPrice,
                    PotentialProfit = p.CurrentStockQty * (p.SellingPrice - p.CostPrice),
                    Status = status,
                    StatusColor = color,
                    ExpiryDate = p.ExpiryDate,
                    IsExpiring = p.HasExpiry && p.ExpiryDate.HasValue && p.ExpiryDate.Value <= now.AddDays(30),
                    MonthlySales = monthlyRev,
                    MonthlySalesQty = monthlyQty,
                    DailySales = Math.Round(monthlyRev / 30m, 2),
                    DailySalesQty = dailyQty,
                    DaysUntilOutOfStock = daysLeft
                };
            }).ToList();

            var totalVal = statuses.Sum(s => s.StockValue);
            var potentialRev = statuses.Sum(s => s.CurrentStock * s.SellingPrice);
            var potentialProfit = potentialRev - totalVal;

            return ApiResponse<InventoryAnalyticsDto>.Ok(new InventoryAnalyticsDto
            {
                TotalProducts = products.Count,
                ActiveProducts = statuses.Count,
                InactiveProducts = products.Count(p => !p.IsActive),
                OutOfStockProducts = statuses.Count(s => s.Status == "Out of Stock"),
                LowStockProducts = statuses.Count(s => s.Status == "Low Stock"),
                OverstockProducts = statuses.Count(s => s.Status == "Overstock"),
                OptimalStockProducts = statuses.Count(s => s.Status == "Optimal"),
                TotalStockValue = totalVal,
                AverageStockValue = statuses.Count > 0 ? Math.Round(totalVal / statuses.Count, 2) : 0,
                TotalCostPrice = statuses.Sum(s => s.CostPrice),
                TotalSellingPrice = statuses.Sum(s => s.SellingPrice),
                PotentialRevenue = potentialRev,
                PotentialProfit = potentialProfit,
                ProfitMargin = potentialRev > 0 ? Math.Round(potentialProfit / potentialRev * 100, 1) : 0,
                StockTurnoverRate = totalVal > 0 ? Math.Round(statuses.Sum(s => s.MonthlySales) / totalVal, 2) : 0,
                AverageDaysInStock = statuses.Count > 0 ? Math.Round((decimal)statuses.Average(s => s.DaysInStock), 0) : 0,
                FastestMovingProducts = statuses.Count(s => s.MonthlySalesQty >= 10),
                SlowestMovingProducts = statuses.Count(s => s.MonthlySalesQty == 0),
                Products = statuses,
                Alerts = statuses.Where(s => s.Status == "Out of Stock" || s.Status == "Low Stock")
                    .Take(10)
                    .Select(s => new StockAlertDto
                    {
                        ProductId = s.ProductId,
                        ProductName = s.ProductName,
                        AlertType = s.Status,
                        Message = $"{s.ProductName} has {s.CurrentStock} {s.Uom} remaining (Reorder: {s.ReorderLevel})",
                        Severity = s.Status == "Out of Stock" ? "Critical" : "Warning",
                        CreatedAt = now,
                        ActionLink = "/reports/stock"
                    }).ToList(),
                StockByCategory = statuses.GroupBy(s => s.CategoryName).ToDictionary(g => g.Key, g => g.Sum(x => x.CurrentStock)),
                ValueByCategory = statuses.GroupBy(s => s.CategoryName).ToDictionary(g => g.Key, g => g.Sum(x => x.StockValue)),
                TopMovements = new TopProductMovementDto
                {
                    FastestMoving = statuses.OrderByDescending(s => s.MonthlySalesQty).Take(5).ToList(),
                    SlowestMoving = statuses.OrderBy(s => s.MonthlySalesQty).Take(5).ToList(),
                    MostProfitable = statuses.OrderByDescending(s => s.PotentialProfit).Take(5).ToList(),
                    LeastProfitable = statuses.OrderBy(s => s.PotentialProfit).Take(5).ToList()
                }
            });
        }

        // ════════════════════════════════════════════════
        //  KPI DASHBOARD
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<KpiDashboardDto>> GetKpiDashboardAsync()
        {
            var now = DateTime.UtcNow.Date;
            var tomorrow = now.AddDays(1);
            var monthStart = new DateTime(now.Year, now.Month, 1);
            var yearStart = new DateTime(now.Year, 1, 1);

            var yearSales = await _db.Sales.AsNoTracking()
                .Include(s => s.SaleDetails)
                .Where(s => s.SaleDate >= yearStart && s.SaleDate < tomorrow && s.SaleStatus == SaleStatus.Completed)
                .ToListAsync();

            var todaySales = yearSales.Where(s => s.SaleDate >= now).ToList();
            var monthSales = yearSales.Where(s => s.SaleDate >= monthStart).ToList();

            var monthRevenue = monthSales.Sum(s => s.GrandTotal);
            var monthCogs = monthSales.SelectMany(s => s.SaleDetails).Sum(d => d.UnitCost * d.Quantity);
            var monthExpense = await _db.Expenses.AsNoTracking()
                .Where(e => e.ExpenseDate >= monthStart && e.ExpenseDate < tomorrow)
                .SumAsync(e => (decimal?)e.Amount) ?? 0;
            var grossProfit = monthRevenue - monthCogs;
            var netProfit = grossProfit - monthExpense;

            var products = await _db.Products.AsNoTracking().Where(p => p.IsActive).ToListAsync();
            var invValue = products.Sum(p => p.CurrentStockQty * p.CostPrice);
            var totalCustomers = await _db.Customers.CountAsync();
            var newCustomersMonth = await _db.Customers.CountAsync(c => c.CreatedAt >= monthStart);
            var totalEmployees = Math.Max(1, await _db.ApplicationUsers.CountAsync(u => u.IsActive));

            var todaySum = todaySales.Sum(s => s.GrandTotal);
            var yearSum = yearSales.Sum(s => s.GrandTotal);

            var todayTarget = 50000m;
            var monthTarget = 1000000m;
            var yearTarget = 12000000m;

            decimal Ach(decimal val, decimal target) => target > 0 ? Math.Min(100, Math.Round(val / target * 100, 1)) : 0;

            return ApiResponse<KpiDashboardDto>.Ok(new KpiDashboardDto
            {
                TodaySales = todaySum,
                TodayTarget = todayTarget,
                TodayAchievementPercent = Ach(todaySum, todayTarget),
                TodayStatus = todaySum >= todayTarget ? "✅ On Track" : "⚠️ Behind",
                MonthSales = monthRevenue,
                MonthTarget = monthTarget,
                MonthAchievementPercent = Ach(monthRevenue, monthTarget),
                MonthStatus = monthRevenue >= monthTarget ? "✅ On Track" : "⚠️ Behind",
                YearSales = yearSum,
                YearTarget = yearTarget,
                YearAchievementPercent = Ach(yearSum, yearTarget),
                YearStatus = yearSum >= yearTarget ? "✅ On Track" : "⚠️ Behind",
                TodayCustomers = todaySales.Select(s => s.CustomerId).Where(id => id.HasValue).Distinct().Count(),
                TotalCustomers = totalCustomers,
                CustomerGrowthRate = totalCustomers > 0 ? Math.Round((decimal)newCustomersMonth / totalCustomers * 100, 1) : 0,
                NewCustomersThisMonth = newCustomersMonth,
                RepeatCustomers = monthSales.GroupBy(s => s.CustomerId).Count(g => g.Key.HasValue && g.Count() > 1),
                RepeatCustomerRate = 0,
                GrossProfit = grossProfit,
                GrossProfitMargin = monthRevenue > 0 ? Math.Round(grossProfit / monthRevenue * 100, 1) : 0,
                NetProfit = netProfit,
                NetProfitMargin = monthRevenue > 0 ? Math.Round(netProfit / monthRevenue * 100, 1) : 0,
                OperatingExpense = monthExpense,
                OperatingExpenseRatio = monthRevenue > 0 ? Math.Round(monthExpense / monthRevenue * 100, 1) : 0,
                AverageOrderValue = monthSales.Count > 0 ? Math.Round(monthRevenue / monthSales.Count, 2) : 0,
                AverageOrderValueGrowth = 0,
                OrderFulfillmentRate = 100,
                OrderAccuracyRate = 100,
                ReturnRate = 0,
                CustomerSatisfactionScore = 95,
                AverageResponseTime = 2,
                StockTurnoverRate = invValue > 0 ? Math.Round(monthRevenue / invValue, 2) : 0,
                DaysOfInventory = 30,
                InventoryValue = invValue,
                OutOfStockItems = products.Count(p => p.CurrentStockQty <= 0),
                LowStockItems = products.Count(p => p.CurrentStockQty > 0 && p.CurrentStockQty <= p.ReorderLevel),
                TotalEmployees = totalEmployees,
                SalesPerEmployee = Math.Round(monthRevenue / totalEmployees, 2),
                ProfitPerEmployee = Math.Round(netProfit / totalEmployees, 2)
            });
        }
    }
}
