using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.Interfaces.Dashboard;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]  // শুধু লগইন করা ইউজাররা দেখতে পারবে
    public class DashboardController : ControllerBase
    {
        private readonly IDashboardService _dashboardService;

        public DashboardController(IDashboardService dashboardService)
        {
            _dashboardService = dashboardService;
        }

        [HttpGet("stats")]
        public async Task<IActionResult> GetStats()
        {
            var result = await _dashboardService.GetStatsAsync();
            return Ok(result);
        }
        // ✅ নতুন এন্ডপয়েন্ট: রিসেন্ট অর্ডার
        [HttpGet("recent-orders")]
        public async Task<IActionResult> GetRecentOrders([FromQuery] int count = 5)
        {
            var result = await _dashboardService.GetRecentOrdersAsync(count);
            return Ok(result);
        }

        // ✅ নতুন এন্ডপয়েন্ট: টপ সেলিং
        [HttpGet("top-products")]
        public async Task<IActionResult> GetTopProducts([FromQuery] int count = 5)
        {
            var result = await _dashboardService.GetTopProductsAsync(count);
            return Ok(result);
        }

    }
}