using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.Interfaces.Report;
using static SmartMart.Application.DTOs.Report.ReportDtos;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReportController : ControllerBase
    {
        private readonly IReportService _service;
        public ReportController(IReportService service) => _service = service;

        // ── DASHBOARD ──────────────────────────────────
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard()
            => Ok(await _service.GetDashboardAsync());

        // ── SALES REPORTS ──────────────────────────────
        [HttpGet("sales/daily")]
        public async Task<IActionResult> GetDailySales([FromQuery] DateTime? date)
            => Ok(await _service.GetDailySalesAsync(date ?? DateTime.UtcNow.Date));

        [HttpGet("sales/monthly")]
        public async Task<IActionResult> GetMonthlySales([FromQuery] int year, [FromQuery] int month)
        {
            if (month < 1 || month > 12)
                return BadRequest("Month must be between 1 and 12.");

            return Ok(await _service.GetMonthlySalesAsync(year, month));
        }

        [HttpGet("sales/yearly")]
        public async Task<IActionResult> GetYearlySales([FromQuery] int year)
            => Ok(await _service.GetYearlySalesAsync(year));

        [HttpGet("sales/range")]
        public async Task<IActionResult> GetSalesByRange([FromQuery] DateTime from, [FromQuery] DateTime to)
        {
            if (from > to)
                return BadRequest("Start date must be before end date.");

            return Ok(await _service.GetSalesByRangeAsync(from, to));
        }

        [HttpGet("sales/by-product")]
        [HttpGet("sales/product")]
        public async Task<IActionResult> GetSalesByProduct([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetSalesByProductAsync(from, to));

        [HttpGet("sales/by-payment")]
        [HttpGet("sales/payment")]
        public async Task<IActionResult> GetSalesByPayment([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetSalesByPaymentAsync(from, to));

        // ── PROFIT & LOSS ──────────────────────────────
        [HttpGet("profit-loss")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> GetProfitLoss([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetProfitLossAsync(from, to));

        // ── PURCHASE REPORTS ───────────────────────────
        [HttpGet("purchase")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> GetPurchaseReport(
            [FromQuery] DateTime? from,
            [FromQuery] DateTime? to,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var start = from ?? fromDate ?? new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
            var end = to ?? toDate ?? DateTime.UtcNow.Date;
            return Ok(await _service.GetPurchaseReportAsync(start, end));
        }

        [HttpGet("supplier-due")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> GetSupplierDue()
            => Ok(await _service.GetSupplierDueReportAsync());

        // ── STOCK REPORTS ──────────────────────────────
        [HttpGet("stock")]
        public async Task<IActionResult> GetStockReport()
            => Ok(await _service.GetStockReportAsync());

        [HttpGet("stock/low")]
        public async Task<IActionResult> GetLowStockReport()
            => Ok(await _service.GetLowStockReportAsync());

        // ── EXPENSE REPORT ─────────────────────────────
        [HttpGet("expense")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> GetExpenseReport(
            [FromQuery] DateTime? from,
            [FromQuery] DateTime? to,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var start = from ?? fromDate ?? new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
            var end = to ?? toDate ?? DateTime.UtcNow.Date;
            return Ok(await _service.GetExpenseReportAsync(start, end));
        }

        // ── CUSTOMER DUE ───────────────────────────────
        [HttpGet("customer-due")]
        [Authorize(Roles = "Admin,Manager,Cashier")]
        public async Task<IActionResult> GetCustomerDue()
            => Ok(await _service.GetCustomerDueReportAsync());

        [HttpPost("send-reminder")]
        [Authorize(Roles = "Admin,Manager,Cashier")]
        public async Task<IActionResult> SendDueReminder([FromBody] SendReminderRequestDto request)
            => Ok(await _service.SendCustomerDueReminderAsync(request.CustomerId));

        // ── COMPARISON REPORT ──────────────────────────
        [HttpGet("comparison")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetComparison(
            [FromQuery] string type = "month",
            [FromQuery] int period1 = 0,
            [FromQuery] int period2 = 1)
            => Ok(await _service.GetComparisonReportAsync(type, period1, period2));

        // ── ANALYTICS & KPI ────────────────────────────
        [HttpGet("sales-analytics")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetSalesAnalytics([FromQuery] DateTime? date)
            => Ok(await _service.GetSalesAnalyticsAsync(date));

        [HttpGet("inventory-analytics")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetInventoryAnalytics()
            => Ok(await _service.GetInventoryAnalyticsAsync());

        [HttpGet("kpi-dashboard")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetKpiDashboard()
            => Ok(await _service.GetKpiDashboardAsync());
    }
}
