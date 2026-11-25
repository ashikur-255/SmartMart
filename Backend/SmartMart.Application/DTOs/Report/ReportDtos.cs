using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Report
{
    public class ReportDtos
    {
        // ════════════════════════════════════════════════
//  SALES REPORT DTOs
// ════════════════════════════════════════════════
 
// Daily/Monthly/Yearly Sales Summary
        public class SalesSummaryDto
        {
            public DateTime Date { get; set; }
            public string Label { get; set; } = string.Empty; // "01 Jan 2026", "January 2026", "2026"
            public int TotalInvoices { get; set; }
            public decimal SubTotal { get; set; }
            public decimal Discount { get; set; }
            public decimal GrandTotal { get; set; }
            public decimal PaidAmount { get; set; }
            public decimal DueAmount { get; set; }
        }

        // Single day এর বিস্তারিত Sales
        public class DailySalesReportDto
        {
            public DateTime Date { get; set; }
            public int TotalInvoices { get; set; }
            public decimal TotalSales { get; set; }
            public decimal TotalDiscount { get; set; }
            public decimal NetSales { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public decimal TotalCOGS { get; set; }   // Cost of Goods Sold
            public decimal GrossProfit { get; set; }   // NetSales - COGS
            public List<HourlySalesDto> HourlySales { get; set; } = new();
            public List<SaleItemSummaryDto> TopProducts { get; set; } = new();
        }

        // ঘণ্টায় ঘণ্টায় বিক্রয় (Daily report এর অংশ)
        public class HourlySalesDto
        {
            public int Hour { get; set; }   // 0-23
            public string HourLabel { get; set; } = string.Empty;  // "09:00 AM"
            public int Invoices { get; set; }
            public decimal Amount { get; set; }
        }

        // Monthly Sales এর জন্য — প্রতিটা দিনের summary
        public class MonthlySalesReportDto
        {
            public int Month { get; set; }
            public int Year { get; set; }
            public string MonthName { get; set; } = string.Empty;
            public decimal TotalSales { get; set; }
            public decimal TotalProfit { get; set; }
            public int TotalOrders { get; set; }
            public List<SalesSummaryDto> DailySales { get; set; } = new();
        }

        // Yearly Sales এর জন্য — প্রতিটা মাসের summary
        public class YearlySalesReportDto
        {
            public int Year { get; set; }
            public decimal TotalSales { get; set; }
            public decimal TotalProfit { get; set; }
            public int TotalOrders { get; set; }
            public List<MonthlySummaryDto> MonthlySales { get; set; } = new();
        }

        public class MonthlySummaryDto
        {
            public int Month { get; set; }
            public string MonthName { get; set; } = string.Empty;
            public decimal TotalSales { get; set; }
            public decimal TotalProfit { get; set; }
            public int TotalOrders { get; set; }
        }

        // Product-wise Sales Report
        public class ProductSalesReportDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public string CategoryName { get; set; } = string.Empty;
            public string UOMName { get; set; } = string.Empty;
            public int TotalQty { get; set; }
            public decimal TotalSales { get; set; }
            public decimal TotalCOGS { get; set; }
            public decimal GrossProfit { get; set; }
            public decimal ProfitMargin { get; set; }  // %
        }

        // Sales by Payment Method
        public class PaymentMethodReportDto
        {
            public PaymentMethod PaymentMethod { get; set; }
            public string PaymentMethodName { get; set; } = string.Empty;
            public int TotalTransactions { get; set; }
            public decimal TotalAmount { get; set; }
            public decimal Percentage { get; set; }  // মোটের কত %
        }

        // SaleItem summary (Top Products এ ব্যবহার হয়)
        public class SaleItemSummaryDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public int Qty { get; set; }
            public decimal Amount { get; set; }
        }

        // ════════════════════════════════════════════════
        //  PROFIT & LOSS REPORT DTO
        // ════════════════════════════════════════════════
        public class ProfitLossReportDto
        {
            public DateTime FromDate { get; set; }
            public DateTime ToDate { get; set; }

            // Income
            public decimal GrossSales { get; set; }   // মোট বিক্রয়
            public decimal SalesDiscount { get; set; }   // ছাড়
            public decimal SalesReturn { get; set; }   // ফেরত
            public decimal NetSales { get; set; }   // GrossSales - Discount - Return

            // Cost
            public decimal CostOfGoodsSold { get; set; }   // COGS (UnitCost × Qty from SaleDetail)
            public decimal GrossProfit { get; set; }   // NetSales - COGS

            // Expenses
            public decimal TotalExpenses { get; set; }   // সব খরচ
            public List<ExpenseCategorySummaryDto> ExpenseBreakdown { get; set; } = new();

            // Net
            public decimal NetProfit { get; set; }   // GrossProfit - TotalExpenses
            public decimal ProfitMargin { get; set; }   // NetProfit / NetSales × 100 (%)
        }

        public class ExpenseCategorySummaryDto
        {
            public string CategoryName { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public decimal Percentage { get; set; }
        }

        // ════════════════════════════════════════════════
        //  PURCHASE REPORT DTO
        // ════════════════════════════════════════════════
        public class PurchaseReportDto
        {
            public DateTime FromDate { get; set; }
            public DateTime ToDate { get; set; }
            public int TotalPurchases { get; set; }
            public decimal TotalAmount { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public List<PurchaseSummaryItemDto> Items { get; set; } = new();
        }

        public class PurchaseSummaryItemDto
        {
            public int PurchaseId { get; set; }
            public string PurchaseNo { get; set; } = string.Empty;
            public string SupplierName { get; set; } = string.Empty;
            public DateTime PurchaseDate { get; set; }
            public decimal GrandTotal { get; set; }
            public decimal PaidAmount { get; set; }
            public decimal DueAmount { get; set; }
            public string Status { get; set; } = string.Empty;
        }

        // ════════════════════════════════════════════════
        //  SUPPLIER DUE REPORT DTO
        // ════════════════════════════════════════════════
        public class SupplierDueReportDto
        {
            public int SupplierId { get; set; }
            public string SupplierName { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public decimal OpeningDue { get; set; }
            public decimal TotalPurchase { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal CurrentDue { get; set; }
        }

        // ════════════════════════════════════════════════
        //  STOCK REPORT DTO
        // ════════════════════════════════════════════════
        public class StockReportDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public string CategoryName { get; set; } = string.Empty;
            public string BrandName { get; set; } = string.Empty;
            public string UOMShortName { get; set; } = string.Empty;
            public string? Barcode { get; set; }
            public decimal CostPrice { get; set; }
            public decimal SellingPrice { get; set; }
            public int CurrentStock { get; set; }
            public int ReorderLevel { get; set; }
            public decimal StockValue { get; set; }   // CurrentStock × CostPrice
            public bool IsLowStock { get; set; }
        }

        // ════════════════════════════════════════════════
        //  EXPENSE REPORT DTO
        // ════════════════════════════════════════════════
        public class ExpenseReportDto
        {
            public DateTime FromDate { get; set; }
            public DateTime ToDate { get; set; }
            public decimal TotalExpense { get; set; }
            public List<ExpenseCategorySummaryDto> ByCategory { get; set; } = new();
            public List<ExpenseItemDto> Items { get; set; } = new();
        }

        public class ExpenseItemDto
        {
            public string ExpenseNo { get; set; } = string.Empty;
            public string CategoryName { get; set; } = string.Empty;
            public string Title { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public DateTime ExpenseDate { get; set; }
            public string PaymentMethod { get; set; } = string.Empty;
        }

        // ════════════════════════════════════════════════
        //  CUSTOMER DUE REPORT DTO
        // ════════════════════════════════════════════════
        public class CustomerDueReportDto
        {
            public int CustomerId { get; set; }
            public string CustomerName { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public decimal OpeningDue { get; set; }
            public decimal TotalSale { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal CurrentDue { get; set; }
        }

        // ════════════════════════════════════════════════
        //  DASHBOARD SUMMARY DTO
        // ════════════════════════════════════════════════
        public class DashboardDto
        {
            // আজকের Summary
            public decimal TodaySales { get; set; }
            public decimal TodayProfit { get; set; }
            public int TodayInvoices { get; set; }
            public decimal TodayExpense { get; set; }

            // এই মাসের Summary
            public decimal MonthSales { get; set; }
            public decimal MonthProfit { get; set; }
            public int MonthInvoices { get; set; }
            public decimal MonthExpense { get; set; }

            // Stock Alert
            public int LowStockCount { get; set; }
            public int OutOfStockCount { get; set; }

            // Due Summary
            public decimal TotalSupplierDue { get; set; }
            public decimal TotalCustomerDue { get; set; }

            // Chart Data (Last 7 Days)
            public List<SalesSummaryDto> Last7DaysSales { get; set; } = new();

            // Top 5 Products (এই মাসে)
            public List<SaleItemSummaryDto> TopProducts { get; set; } = new();
        }
    }
}
