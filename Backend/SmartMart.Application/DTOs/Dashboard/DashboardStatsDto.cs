using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Dashboard
{
    public class DashboardStatsDto
    {
        public int TotalProducts { get; set; }
        public decimal TodaySales { get; set; }
        public decimal TodayPurchases { get; set; }
        public int LowStockCount { get; set; }
        public int TotalCustomers { get; set; }
        public int TotalSuppliers { get; set; }
       public int TotalOrders { get; set; }
    }
}
