using SmartMart.Domain.Common;
using SmartMart.Domain.Entities.Master;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Product
{
    public class Product : BaseEntity
    {
        public int ProductId { get; set; }
        public int CategoryId { get; set; }
        public int BrandId { get; set; }
        public int UOMId { get; set; }
        public int SupplierId { get; set; }

        public string ProductName { get; set; } = string.Empty;
        public string? Barcode { get; set; }
        public string? SKU { get; set; }
        public int ReorderLevel { get; set; }
        public int CurrentStockQty { get; set; }
        public decimal CostPrice { get; set; }//nullable
        public decimal SellingPrice { get; set; }//nullable
        public decimal? WholesalePrice { get; set; }//nullable
        public decimal? MRP { get; set; }//nullable

        public DateTime? ManufactureDate { get; set; }
        public DateTime? ExpiryDate { get; set; }

        public string? ImageUrl { get; set; }
        public bool HasExpiry { get; set; } = false;
        public bool IsActive { get; set; } = true;

        // Navigation
        public Category Category { get; set; } = null!;
        public Brand Brand { get; set; } = null!;
        public UOM UOM { get; set; } = null!;
        public Supplier Supplier { get; set; } = null!;
        public ICollection<ProductBatch> ProductBatches { get; set; } = [];
    }
}
