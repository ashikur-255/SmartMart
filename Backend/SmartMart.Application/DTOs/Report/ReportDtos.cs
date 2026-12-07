using System;
using System.Collections.Generic;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Report
{
    public class ReportDtos
    {
        // ════════════════════════════════════════════════
        //  SALES REPORT DTOs
        // ════════════════════════════════════════════════

        public class SaleInvoiceBriefDto
        {
            public int SaleId { get; set; }
            public string InvoiceNo { get; set; } = string.Empty;
            public DateTime SaleDate { get; set; }
            public string CustomerName { get; set; } = "Walk-in";
            public decimal SubTotal { get; set; }
            public decimal DiscountAmount { get; set; }
            public decimal GrandTotal { get; set; }
            public decimal PaidAmount { get; set; }
            public decimal DueAmount { get; set; }
            public string Status { get; set; } = "Completed";
        }

        public class SalesSummaryDto
        {
            public DateTime Date { get; set; }
            public string Label { get; set; } = string.Empty;
            public int TotalInvoices { get; set; }
            public decimal SubTotal { get; set; }
            public decimal Discount { get; set; }
            public decimal GrandTotal { get; set; }
            public decimal PaidAmount { get; set; }
            public decimal DueAmount { get; set; }
            public List<SaleInvoiceBriefDto> Invoices { get; set; } = new();
        }

        public class DailySalesReportDto
        {
            public DateTime Date { get; set; }
            public int TotalInvoices { get; set; }
            public decimal TotalSales { get; set; }
            public decimal TotalDiscount { get; set; }
            public decimal NetSales { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public decimal TotalCOGS { get; set; }
            public decimal GrossProfit { get; set; }
            public List<HourlySalesDto> HourlySales { get; set; } = new();
            public List<SaleItemSummaryDto> TopProducts { get; set; } = new();
            public List<SaleInvoiceBriefDto> Invoices { get; set; } = new();
        }

        public class HourlySalesDto
        {
            public int Hour { get; set; }
            public string HourLabel { get; set; } = string.Empty;
            public int Invoices { get; set; }
            public decimal Amount { get; set; }
        }

        public class MonthlySalesReportDto
        {
            public int Month { get; set; }
            public int Year { get; set; }
            public string MonthName { get; set; } = string.Empty;
            public decimal TotalSales { get; set; }
            public decimal TotalProfit { get; set; }
            public int TotalOrders { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public List<SalesSummaryDto> DailySales { get; set; } = new();
            public List<SaleInvoiceBriefDto> Invoices { get; set; } = new();
        }

        public class YearlySalesReportDto
        {
            public int Year { get; set; }
            public decimal TotalSales { get; set; }
            public decimal TotalProfit { get; set; }
            public int TotalOrders { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public List<MonthlySummaryDto> MonthlySales { get; set; } = new();
        }

        public class MonthlySummaryDto
        {
            public int Month { get; set; }
            public string MonthName { get; set; } = string.Empty;
            public decimal TotalSales { get; set; }
            public decimal TotalProfit { get; set; }
            public int TotalOrders { get; set; }
            public decimal PaidAmount { get; set; }
            public decimal DueAmount { get; set; }
        }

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
            public decimal ProfitMargin { get; set; }
        }

        public class PaymentMethodReportDto
        {
            public PaymentMethod PaymentMethod { get; set; }
            public string PaymentMethodName { get; set; } = string.Empty;
            public int TotalTransactions { get; set; }
            public decimal TotalAmount { get; set; }
            public decimal Percentage { get; set; }
        }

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

            public decimal GrossSales { get; set; }
            public decimal SalesDiscount { get; set; }
            public decimal SalesReturn { get; set; }
            public decimal NetSales { get; set; }

            public decimal CostOfGoodsSold { get; set; }
            public decimal GrossProfit { get; set; }

            public decimal TotalExpenses { get; set; }
            public List<ExpenseCategorySummaryDto> ExpenseBreakdown { get; set; } = new();

            public decimal NetProfit { get; set; }
            public decimal ProfitMargin { get; set; }
        }

        public class ExpenseCategorySummaryDto
        {
            public string CategoryName { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public decimal Percentage { get; set; }
        }

        // ════════════════════════════════════════════════
        //  PURCHASE REPORT DTOs
        // ════════════════════════════════════════════════
        public class PurchaseReportDto
        {
            public DateTime FromDate { get; set; }
            public DateTime ToDate { get; set; }
            public int TotalPurchases { get; set; }
            public decimal TotalAmount { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public int TotalSuppliers { get; set; }
            public decimal AveragePurchaseAmount { get; set; }
            public List<SupplierPurchaseSummaryDto> SupplierSummary { get; set; } = new();
            public List<PurchaseSummaryItemDto> Items { get; set; } = new();
        }

        public class SupplierPurchaseSummaryDto
        {
            public int SupplierId { get; set; }
            public string SupplierName { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public string? Email { get; set; }
            public int TotalPurchases { get; set; }
            public decimal TotalAmount { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal TotalDue { get; set; }
            public decimal Percentage { get; set; }
        }

        public class PurchaseSummaryItemDto
        {
            public int PurchaseId { get; set; }
            public string PurchaseNo { get; set; } = string.Empty;
            public DateTime PurchaseDate { get; set; }
            public int SupplierId { get; set; }
            public string SupplierName { get; set; } = string.Empty;
            public string? SupplierPhone { get; set; }
            public string? SupplierEmail { get; set; }
            public string? SupplierAddress { get; set; }
            public decimal SubTotal { get; set; }
            public decimal DiscountAmount { get; set; }
            public decimal GrandTotal { get; set; }
            public decimal PaidAmount { get; set; }
            public decimal DueAmount { get; set; }
            public string Status { get; set; } = string.Empty;
            public List<PurchaseItemDetailDto> Items { get; set; } = new();
        }

        public class PurchaseItemDetailDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public string? ProductCode { get; set; }
            public string? CategoryName { get; set; }
            public string? BrandName { get; set; }
            public string? UomName { get; set; }
            public int Quantity { get; set; }
            public decimal UnitCost { get; set; }
            public decimal TotalCost { get; set; }
        }

        // ════════════════════════════════════════════════
        //  SUPPLIER DUE REPORT DTO
        // ════════════════════════════════════════════════
        public class SupplierDueReportDto
        {
            public int SupplierId { get; set; }
            public string SupplierName { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public string? Email { get; set; }
            public string? Address { get; set; }
            public decimal OpeningDue { get; set; }
            public decimal TotalPurchase { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal CurrentDue { get; set; }
        }

        // ════════════════════════════════════════════════
        //  STOCK REPORT DTOs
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
            public decimal StockValue { get; set; }
            public bool IsLowStock { get; set; }
            public DateTime? LastStockEntryDate { get; set; }
            public string? LastStockEntryBy { get; set; }
            public int TotalStockEntries { get; set; }
            public int TotalStockOut { get; set; }
            public int DamagedStock { get; set; }
            public decimal StockTurnover { get; set; }
            public List<StockEntryHistoryDto> StockHistory { get; set; } = new();
        }

        public class StockEntryHistoryDto
        {
            public DateTime EntryDate { get; set; }
            public string EntryType { get; set; } = string.Empty;
            public int Quantity { get; set; }
            public int PreviousStock { get; set; }
            public int NewStock { get; set; }
            public string? PerformedBy { get; set; }
            public string? ReferenceNo { get; set; }
            public string? Note { get; set; }
        }

        // ════════════════════════════════════════════════
        //  EXPENSE REPORT DTOs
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
            public string? Email { get; set; }
            public decimal OpeningDue { get; set; }
            public decimal TotalSale { get; set; }
            public decimal TotalPaid { get; set; }
            public decimal Discount { get; set; }
            public decimal CurrentDue { get; set; }
            public DateTime? LastTransactionDate { get; set; }
        }

        public class SendReminderRequestDto
        {
            public int CustomerId { get; set; }
        }

        // ════════════════════════════════════════════════
        //  COMPARISON REPORT DTOs
        // ════════════════════════════════════════════════
        public class ComparisonReportDto
        {
            public string ComparisonType { get; set; } = string.Empty;
            public string Period1Label { get; set; } = string.Empty;
            public string Period2Label { get; set; } = string.Empty;
            public decimal Period1Value { get; set; }
            public decimal Period2Value { get; set; }
            public decimal Difference { get; set; }
            public decimal GrowthPercent { get; set; }
            public bool IsPositive { get; set; }
            public string Trend { get; set; } = string.Empty;
            public List<ComparisonDetailDto> Details { get; set; } = new();
            public List<ComparisonSummaryDto> Summaries { get; set; } = new();
        }

        public class ComparisonDetailDto
        {
            public string ItemName { get; set; } = string.Empty;
            public decimal Period1Value { get; set; }
            public decimal Period2Value { get; set; }
            public decimal Difference { get; set; }
            public decimal GrowthPercent { get; set; }
            public bool IsPositive { get; set; }
        }

        public class ComparisonSummaryDto
        {
            public string Metric { get; set; } = string.Empty;
            public decimal Period1Value { get; set; }
            public decimal Period2Value { get; set; }
            public decimal GrowthPercent { get; set; }
            public string Status { get; set; } = string.Empty;
            public string Icon { get; set; } = string.Empty;
        }

        // ════════════════════════════════════════════════
        //  ANALYTICS & KPI DTOs
        // ════════════════════════════════════════════════
        public class SalesAnalyticsDto
        {
            public DateTime Date { get; set; }
            public decimal TodaySales { get; set; }
            public decimal YesterdaySales { get; set; }
            public decimal WeekSales { get; set; }
            public decimal MonthSales { get; set; }
            public decimal YearSales { get; set; }
            public decimal DayGrowthPercent { get; set; }
            public decimal WeekGrowthPercent { get; set; }
            public decimal MonthGrowthPercent { get; set; }
            public int TodayOrders { get; set; }
            public int WeekOrders { get; set; }
            public int MonthOrders { get; set; }
            public decimal AverageOrderValue { get; set; }
            public decimal AverageOrderValueGrowth { get; set; }
            public List<SalesTrendDto> SalesTrend { get; set; } = new();
            public List<TopProductAnalyticsDto> TopProducts { get; set; } = new();
            public List<PeakHourDto> PeakHours { get; set; } = new();
            public Dictionary<string, decimal> SalesByCategory { get; set; } = new();
            public SalesForecastDto Forecast { get; set; } = new();
            public string UpdatedAt { get; set; } = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");
        }

        public class SalesTrendDto
        {
            public string Date { get; set; } = string.Empty;
            public decimal Sales { get; set; }
            public int Orders { get; set; }
            public decimal GrowthPercent { get; set; }
        }

        public class TopProductAnalyticsDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public int Quantity { get; set; }
            public decimal Revenue { get; set; }
            public decimal Profit { get; set; }
            public decimal ProfitMargin { get; set; }
            public int Rank { get; set; }
        }

        public class PeakHourDto
        {
            public int Hour { get; set; }
            public string HourLabel { get; set; } = string.Empty;
            public int Orders { get; set; }
            public decimal Amount { get; set; }
            public decimal Percentage { get; set; }
        }

        public class SalesForecastDto
        {
            public DateTime ForecastDate { get; set; }
            public decimal PredictedSales { get; set; }
            public decimal LowerBound { get; set; }
            public decimal UpperBound { get; set; }
            public decimal ConfidenceLevel { get; set; }
            public List<ForecastDetailDto> Details { get; set; } = new();
            public List<ForecastSuggestionDto> Suggestions { get; set; } = new();
        }

        public class ForecastDetailDto
        {
            public string Period { get; set; } = string.Empty;
            public decimal PredictedSales { get; set; }
            public decimal ActualSales { get; set; }
            public decimal Variance { get; set; }
            public decimal VariancePercent { get; set; }
        }

        public class ForecastSuggestionDto
        {
            public string Type { get; set; } = string.Empty;
            public string Message { get; set; } = string.Empty;
            public string Priority { get; set; } = string.Empty;
            public string Action { get; set; } = string.Empty;
        }

        public class InventoryAnalyticsDto
        {
            public int TotalProducts { get; set; }
            public int ActiveProducts { get; set; }
            public int InactiveProducts { get; set; }
            public int OutOfStockProducts { get; set; }
            public int LowStockProducts { get; set; }
            public int OverstockProducts { get; set; }
            public int OptimalStockProducts { get; set; }
            public decimal TotalStockValue { get; set; }
            public decimal AverageStockValue { get; set; }
            public decimal TotalCostPrice { get; set; }
            public decimal TotalSellingPrice { get; set; }
            public decimal PotentialRevenue { get; set; }
            public decimal PotentialProfit { get; set; }
            public decimal ProfitMargin { get; set; }
            public decimal StockTurnoverRate { get; set; }
            public decimal AverageDaysInStock { get; set; }
            public int FastestMovingProducts { get; set; }
            public int SlowestMovingProducts { get; set; }
            public List<StockStatusDto> Products { get; set; } = new();
            public List<StockAlertDto> Alerts { get; set; } = new();
            public Dictionary<string, int> StockByCategory { get; set; } = new();
            public Dictionary<string, decimal> ValueByCategory { get; set; } = new();
            public TopProductMovementDto TopMovements { get; set; } = new();
            public string UpdatedAt { get; set; } = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");
        }

        public class StockStatusDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public string CategoryName { get; set; } = string.Empty;
            public string BrandName { get; set; } = string.Empty;
            public string Uom { get; set; } = string.Empty;
            public string Barcode { get; set; } = string.Empty;
            public int CurrentStock { get; set; }
            public int ReorderLevel { get; set; }
            public int SafetyStock { get; set; }
            public int MaxStock { get; set; }
            public int QuantityToOrder { get; set; }
            public int DaysInStock { get; set; }
            public decimal CostPrice { get; set; }
            public decimal SellingPrice { get; set; }
            public decimal StockValue { get; set; }
            public decimal PotentialProfit { get; set; }
            public string Status { get; set; } = string.Empty;
            public string StatusColor { get; set; } = string.Empty;
            public DateTime? LastRestockDate { get; set; }
            public DateTime? NextRestockDate { get; set; }
            public DateTime? ExpiryDate { get; set; }
            public bool IsExpiring { get; set; }
            public decimal MonthlySales { get; set; }
            public int MonthlySalesQty { get; set; }
            public decimal DailySales { get; set; }
            public decimal DailySalesQty { get; set; }
            public int DaysUntilOutOfStock { get; set; }
        }

        public class StockAlertDto
        {
            public int ProductId { get; set; }
            public string ProductName { get; set; } = string.Empty;
            public string AlertType { get; set; } = string.Empty;
            public string Message { get; set; } = string.Empty;
            public string Severity { get; set; } = string.Empty;
            public DateTime CreatedAt { get; set; }
            public bool IsRead { get; set; }
            public string ActionLink { get; set; } = "/reports/stock";
        }

        public class TopProductMovementDto
        {
            public List<StockStatusDto> FastestMoving { get; set; } = new();
            public List<StockStatusDto> SlowestMoving { get; set; } = new();
            public List<StockStatusDto> MostProfitable { get; set; } = new();
            public List<StockStatusDto> LeastProfitable { get; set; } = new();
        }

        public class KpiDashboardDto
        {
            public decimal TodaySales { get; set; }
            public decimal TodayTarget { get; set; }
            public decimal TodayAchievementPercent { get; set; }
            public string TodayStatus { get; set; } = string.Empty;
            public decimal MonthSales { get; set; }
            public decimal MonthTarget { get; set; }
            public decimal MonthAchievementPercent { get; set; }
            public string MonthStatus { get; set; } = string.Empty;
            public decimal YearSales { get; set; }
            public decimal YearTarget { get; set; }
            public decimal YearAchievementPercent { get; set; }
            public string YearStatus { get; set; } = string.Empty;
            public int TodayCustomers { get; set; }
            public int TotalCustomers { get; set; }
            public decimal CustomerGrowthRate { get; set; }
            public int NewCustomersThisMonth { get; set; }
            public int RepeatCustomers { get; set; }
            public decimal RepeatCustomerRate { get; set; }
            public decimal GrossProfit { get; set; }
            public decimal GrossProfitMargin { get; set; }
            public decimal NetProfit { get; set; }
            public decimal NetProfitMargin { get; set; }
            public decimal OperatingExpense { get; set; }
            public decimal OperatingExpenseRatio { get; set; }
            public decimal AverageOrderValue { get; set; }
            public decimal AverageOrderValueGrowth { get; set; }
            public decimal OrderFulfillmentRate { get; set; }
            public decimal OrderAccuracyRate { get; set; }
            public decimal ReturnRate { get; set; }
            public decimal CustomerSatisfactionScore { get; set; }
            public decimal AverageResponseTime { get; set; }
            public decimal StockTurnoverRate { get; set; }
            public decimal DaysOfInventory { get; set; }
            public decimal InventoryValue { get; set; }
            public int OutOfStockItems { get; set; }
            public int LowStockItems { get; set; }
            public int TotalEmployees { get; set; }
            public decimal SalesPerEmployee { get; set; }
            public decimal ProfitPerEmployee { get; set; }
            public List<KpiTrendDto> SalesTrend { get; set; } = new();
            public List<KpiTrendDto> CustomerTrend { get; set; } = new();
            public List<KpiTrendDto> ProfitTrend { get; set; } = new();
            public List<KpiStatusDto> StatusIndicators { get; set; } = new();
            public List<KpiAlertDto> Alerts { get; set; } = new();
            public string UpdatedAt { get; set; } = DateTime.Now.ToString("dd MMM yyyy, hh:mm tt");
        }

        public class KpiTrendDto
        {
            public string Period { get; set; } = string.Empty;
            public decimal Value { get; set; }
            public decimal GrowthPercent { get; set; }
            public string Status { get; set; } = string.Empty;
        }

        public class KpiStatusDto
        {
            public string Name { get; set; } = string.Empty;
            public string Icon { get; set; } = string.Empty;
            public decimal CurrentValue { get; set; }
            public decimal TargetValue { get; set; }
            public decimal AchievementPercent { get; set; }
            public string Status { get; set; } = string.Empty;
            public string Color { get; set; } = string.Empty;
        }

        public class KpiAlertDto
        {
            public string Type { get; set; } = string.Empty;
            public string Message { get; set; } = string.Empty;
            public string Severity { get; set; } = string.Empty;
            public DateTime Timestamp { get; set; }
            public string ActionLink { get; set; } = string.Empty;
        }

        // ════════════════════════════════════════════════
        //  DASHBOARD SUMMARY DTO
        // ════════════════════════════════════════════════
        public class DashboardDto
        {
            public decimal TodaySales { get; set; }
            public decimal TodayProfit { get; set; }
            public int TodayInvoices { get; set; }
            public decimal TodayExpense { get; set; }

            public decimal MonthSales { get; set; }
            public decimal MonthProfit { get; set; }
            public int MonthInvoices { get; set; }
            public decimal MonthExpense { get; set; }

            public int LowStockCount { get; set; }
            public int OutOfStockCount { get; set; }

            public decimal TotalSupplierDue { get; set; }
            public decimal TotalCustomerDue { get; set; }

            public List<SalesSummaryDto> Last7DaysSales { get; set; } = new();
            public List<SaleItemSummaryDto> TopProducts { get; set; } = new();
        }
    }
}
