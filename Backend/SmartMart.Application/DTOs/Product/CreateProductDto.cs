using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Product
{
    public class CreateProductDto
    {
        public int CategoryId { get; set; }
        public int BrandId { get; set; }
        public int UOMId { get; set; }
        public int SupplierId { get; set; }

        public string ProductName { get; set; } = string.Empty;
        public string? Barcode { get; set; }   // ফাঁকা রাখলে Auto-Generate হবে
        public string? SKU { get; set; }

        public decimal CostPrice { get; set; }
        public decimal SellingPrice { get; set; }
        public decimal? WholesalePrice { get; set; }
        public decimal? MRP { get; set; }

        public int CurrentStockQty { get; set; } = 0;
        public int ReorderLevel { get; set; } = 0;
        public string? ImageUrl { get; set; }
        public bool HasExpiry { get; set; } = false;
    }
}
