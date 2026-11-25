using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Dashboard;

namespace SmartMart.Application.Interfaces.Dashboard
{
    public interface IDashboardService
    {
        Task<ApiResponse<DashboardStatsDto>> GetStatsAsync();
        Task<ApiResponse<List<RecentOrderDto>>> GetRecentOrdersAsync(int count = 5);
        Task<ApiResponse<List<TopProductDto>>> GetTopProductsAsync(int count = 5);
    }
}