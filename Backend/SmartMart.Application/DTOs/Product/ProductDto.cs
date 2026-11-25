using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Product
{
    public class ProductDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? Barcode { get; set; }
        public string? SKU { get; set; }

        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public int BrandId { get; set; }
        public string BrandName { get; set; } = string.Empty;
        public int UOMId { get; set; }
        public string UOMName { get; set; } = string.Empty;
        public int SupplierId { get; set; }
        public string SupplierName { get; set; } = string.Empty;

        public decimal CostPrice { get; set; }
        public decimal SellingPrice { get; set; }
        public decimal? WholesalePrice { get; set; }
        public decimal? MRP { get; set; }

        public int CurrentStockQty { get; set; }
        public int ReorderLevel { get; set; }
        public bool IsLowStock => CurrentStockQty <= ReorderLevel;

        public string? ImageUrl { get; set; }
        public bool HasExpiry { get; set; }
        public bool IsActive { get; set; }
    }

}
