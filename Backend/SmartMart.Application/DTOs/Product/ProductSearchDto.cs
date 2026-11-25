using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Product
{
    public class ProductSearchDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? Barcode { get; set; }
        public decimal SellingPrice { get; set; }
        public int CurrentStockQty { get; set; }
        public string UOMShortName { get; set; } = string.Empty;
        public bool HasExpiry { get; set; }
    }
}
