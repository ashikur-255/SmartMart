using SmartMart.Domain.Entities.Product;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Sales
{
    public class SaleDetail
    {
        public int SaleDetailId { get; set; }
        public int SaleId { get; set; }
        public int ProductId { get; set; }
        public int? BatchId { get; set; }     // FIFO batch (কোন batch থেকে বিক্রি হলো)

        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }    // বিক্রয় মূল্য
        public decimal UnitCost { get; set; }     // কেনার দাম (batch থেকে আসে, profit হিসাবের জন্য)
        public decimal Discount { get; set; } = 0;
        public decimal LineTotal { get; set; }    // (UnitPrice × Qty) - Discount

        // Navigation
        public Sale Sale { get; set; } = null!;
        public Product.Product Product { get; set; } = null!;
        public ProductBatch? Batch { get; set; }
    }
}
