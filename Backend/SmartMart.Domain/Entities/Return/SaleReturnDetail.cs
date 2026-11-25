using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Return
{
    public class SaleReturnDetail
    {
        public int SaleReturnDetailId { get; set; }
        public int SaleReturnId { get; set; }
        public int ProductId { get; set; }

        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }

        // Navigation
        public SaleReturn SaleReturn { get; set; } = null!;
        public Product.Product Product { get; set; } = null!;
    }
}
