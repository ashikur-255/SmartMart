using SmartMart.Application.Common;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Report.ReportDtos;

namespace SmartMart.Application.Interfaces.Report
{
    public interface IReportService
    {
        // ── Dashboard ──────────────────────────────────
        Task<ApiResponse<DashboardDto>> GetDashboardAsync();

        // ── Sales Reports ──────────────────────────────
        Task<ApiResponse<DailySalesReportDto>> GetDailySalesAsync(DateTime date);
        Task<ApiResponse<MonthlySalesReportDto>> GetMonthlySalesAsync(int year, int month);
        Task<ApiResponse<YearlySalesReportDto>> GetYearlySalesAsync(int year);
        Task<ApiResponse<List<SalesSummaryDto>>> GetSalesByRangeAsync(DateTime from, DateTime to);
        Task<ApiResponse<List<ProductSalesReportDto>>> GetSalesByProductAsync(DateTime from, DateTime to);
        Task<ApiResponse<List<PaymentMethodReportDto>>> GetSalesByPaymentAsync(DateTime from, DateTime to);

        // ── Profit & Loss ──────────────────────────────
        Task<ApiResponse<ProfitLossReportDto>> GetProfitLossAsync(DateTime from, DateTime to);

        // ── Purchase Reports ───────────────────────────
        Task<ApiResponse<PurchaseReportDto>> GetPurchaseReportAsync(DateTime from, DateTime to);
        Task<ApiResponse<List<SupplierDueReportDto>>> GetSupplierDueReportAsync();

        // ── Stock Reports ──────────────────────────────
        Task<ApiResponse<List<StockReportDto>>> GetStockReportAsync();
        Task<ApiResponse<List<StockReportDto>>> GetLowStockReportAsync();

        // ── Expense Report ─────────────────────────────
        Task<ApiResponse<ExpenseReportDto>> GetExpenseReportAsync(DateTime from, DateTime to);

        // ── Customer Due ───────────────────────────────
        Task<ApiResponse<List<CustomerDueReportDto>>> GetCustomerDueReportAsync();
        Task<ApiResponse<object>> SendCustomerDueReminderAsync(int customerId);

        // ── Comparison & Analytics ─────────────────────
        Task<ApiResponse<ComparisonReportDto>> GetComparisonReportAsync(string type, int period1, int period2);
        Task<ApiResponse<SalesAnalyticsDto>> GetSalesAnalyticsAsync(DateTime? date = null);
        Task<ApiResponse<InventoryAnalyticsDto>> GetInventoryAnalyticsAsync();
        Task<ApiResponse<KpiDashboardDto>> GetKpiDashboardAsync();
    }
}
