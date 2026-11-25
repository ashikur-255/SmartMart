using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Sales
{
    public class CreateSaleItemDto
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal Discount { get; set; } = 0;   // এই item এ আলাদা ছাড় (optional)

        // UnitPrice না দিলে Product.SellingPrice ব্যবহার হবে
        public decimal? UnitPrice { get; set; }
    }
}
