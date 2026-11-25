using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Master
{
    public class Supplier : BaseEntity
    {
        public int SupplierId { get; set; }
        public string SupplierName { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? Address { get; set; }
        public decimal OpeningDue { get; set; } = 0;
        public decimal CurrentDue { get; set; } = 0;    // Purchase/Payment হলে update হবে

        // Navigation
        public ICollection<Product.Product> Products { get; set; } = [];
        public ICollection<Purchase.Purchase> Purchases { get; set; } = [];
    }
}
