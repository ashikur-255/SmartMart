using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.Interfaces.Report;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ReportController : ControllerBase
    {
        private readonly IReportService _service;
        public ReportController(IReportService service) => _service = service;

        // ════════════════════════════════════════════════
        //  DASHBOARD
        //  GET /api/report/dashboard
        // ════════════════════════════════════════════════
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard()
            => Ok(await _service.GetDashboardAsync());

        // ════════════════════════════════════════════════
        //  SALES REPORTS
        // ════════════════════════════════════════════════

        // GET /api/report/sales/daily?date=2026-06-01
        [HttpGet("sales/daily")]
        public async Task<IActionResult> GetDailySales([FromQuery] DateTime date)
            => Ok(await _service.GetDailySalesAsync(date));

        // GET /api/report/sales/monthly?year=2026&month=6
        [HttpGet("sales/monthly")]
        public async Task<IActionResult> GetMonthlySales([FromQuery] int year, [FromQuery] int month)
        {
            if (month < 1 || month > 12)
                return BadRequest("মাসের মান ১ থেকে ১২ এর মধ্যে হতে হবে।");

            return Ok(await _service.GetMonthlySalesAsync(year, month));
        }

        // GET /api/report/sales/yearly?year=2026
        [HttpGet("sales/yearly")]
        public async Task<IActionResult> GetYearlySales([FromQuery] int year)
            => Ok(await _service.GetYearlySalesAsync(year));

        // GET /api/report/sales/range?from=2026-01-01&to=2026-06-30
        [HttpGet("sales/range")]
        public async Task<IActionResult> GetSalesByRange([FromQuery] DateTime from, [FromQuery] DateTime to)
        {
            if (from > to)
                return BadRequest("শুরুর তারিখ শেষের তারিখের আগে হতে হবে।");

            return Ok(await _service.GetSalesByRangeAsync(from, to));
        }

        // GET /api/report/sales/by-product?from=2026-01-01&to=2026-06-30
        [HttpGet("sales/by-product")]
        public async Task<IActionResult> GetSalesByProduct([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetSalesByProductAsync(from, to));

        // GET /api/report/sales/by-payment?from=2026-01-01&to=2026-06-30
        [HttpGet("sales/by-payment")]
        public async Task<IActionResult> GetSalesByPayment([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetSalesByPaymentAsync(from, to));

        // ════════════════════════════════════════════════
        //  PROFIT & LOSS
        //  GET /api/report/profit-loss?from=2026-01-01&to=2026-06-30
        // ════════════════════════════════════════════════
        [HttpGet("profit-loss")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetProfitLoss([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetProfitLossAsync(from, to));

        // ════════════════════════════════════════════════
        //  PURCHASE REPORTS
        // ════════════════════════════════════════════════

        // GET /api/report/purchase?from=2026-01-01&to=2026-06-30
        [HttpGet("purchase")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetPurchaseReport([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetPurchaseReportAsync(from, to));

        // GET /api/report/supplier-due
        [HttpGet("supplier-due")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetSupplierDue()
            => Ok(await _service.GetSupplierDueReportAsync());

        // ════════════════════════════════════════════════
        //  STOCK REPORTS
        // ════════════════════════════════════════════════

        // GET /api/report/stock
        [HttpGet("stock")]
        public async Task<IActionResult> GetStockReport()
            => Ok(await _service.GetStockReportAsync());

        // GET /api/report/stock/low
        [HttpGet("stock/low")]
        public async Task<IActionResult> GetLowStockReport()
            => Ok(await _service.GetLowStockReportAsync());

        // ════════════════════════════════════════════════
        //  EXPENSE REPORT
        //  GET /api/report/expense?from=2026-01-01&to=2026-06-30
        // ════════════════════════════════════════════════
        [HttpGet("expense")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetExpenseReport([FromQuery] DateTime from, [FromQuery] DateTime to)
            => Ok(await _service.GetExpenseReportAsync(from, to));

        // ════════════════════════════════════════════════
        //  CUSTOMER DUE
        //  GET /api/report/customer-due
        // ════════════════════════════════════════════════
        [HttpGet("customer-due")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetCustomerDue()
            => Ok(await _service.GetCustomerDueReportAsync());

    }
}
