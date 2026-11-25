using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Dashboard;
using SmartMart.Application.Interfaces.Dashboard;
using SmartMart.Infrastructure.Data;

namespace SmartMart.Infrastructure.Services.Dashboard
{
    public class DashboardService : IDashboardService
    {
        private readonly AppDbContext _db;

        public DashboardService(AppDbContext db)
        {
            _db = db;
        }

        public async Task<ApiResponse<DashboardStatsDto>> GetStatsAsync()
        {
            var today = DateTime.UtcNow.Date;
            var tomorrow = today.AddDays(1);

            var todaySales = await _db.SaleDetails
                .Where(sd => sd.Sale.SaleDate >= today && sd.Sale.SaleDate < tomorrow)
                .SumAsync(sd => (decimal?)sd.Quantity * sd.UnitPrice) ?? 0;

            var todayPurchases = await _db.PurchaseDetails
                .Where(pd => pd.Purchase.PurchaseDate >= today && pd.Purchase.PurchaseDate < tomorrow)
                .SumAsync(pd => (decimal?)pd.Quantity * pd.UnitCost) ?? 0;

            var stats = new DashboardStatsDto
            {
                TotalProducts = await _db.Products.CountAsync(p => p.IsActive),
                TodaySales = todaySales,
                TodayPurchases = todayPurchases,
                LowStockCount = await _db.Products.CountAsync(p => p.IsActive && p.CurrentStockQty <= p.ReorderLevel),
                TotalCustomers = await _db.Customers.CountAsync(),
                TotalSuppliers = await _db.Suppliers.CountAsync(),
                TotalOrders = await _db.Sales.CountAsync()
            };

            return ApiResponse<DashboardStatsDto>.Ok(stats);
        }

        public async Task<ApiResponse<List<RecentOrderDto>>> GetRecentOrdersAsync(int count = 5)
        {
            var orders = await _db.Sales
                .Include(s => s.Customer)
                .Include(s => s.SaleDetails)
                .OrderByDescending(s => s.SaleDate)
                .Take(count)
                .Select(s => new RecentOrderDto
                {
                    Id = s.SaleId,
                    OrderNo = s.InvoiceNo ?? $"ORD-{s.SaleId}",
                    CustomerName = s.Customer != null ? s.Customer.CustomerName : "Walk-in Customer",
                    Amount = s.SaleDetails.Sum(sd => sd.Quantity * sd.UnitPrice),
                    Status = s.SaleStatus != null ? s.SaleStatus.ToString() : "Unknown"   // ✅ Null-safe
                })
                .ToListAsync();

            return ApiResponse<List<RecentOrderDto>>.Ok(orders);
        }

        public async Task<ApiResponse<List<TopProductDto>>> GetTopProductsAsync(int count = 5)
        {
            var topProducts = await _db.SaleDetails
                .Include(sd => sd.Product)
                .GroupBy(sd => sd.ProductId)
                .Select(g => new
                {
                    ProductName = g.First().Product != null ? g.First().Product.ProductName : "Unknown",
                    TotalSold = g.Sum(sd => sd.Quantity)
                })
                .OrderByDescending(x => x.TotalSold)
                .Take(count)
                .ToListAsync();

            if (topProducts.Count == 0)
                return ApiResponse<List<TopProductDto>>.Ok(new List<TopProductDto>());

            var maxSales = topProducts.Max(x => x.TotalSold);

            var result = topProducts.Select(x => new TopProductDto
            {
                Name = x.ProductName,
                Sales = x.TotalSold,
                Percentage = maxSales > 0 ? Math.Round((double)x.TotalSold / maxSales * 100, 0) : 0
            }).ToList();

            return ApiResponse<List<TopProductDto>>.Ok(result);
        }
    }
}