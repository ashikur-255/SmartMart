using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Master
{
    public class Customer : BaseEntity
    {
        public int CustomerId { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? Address { get; set; }
        public decimal OpeningDue { get; set; } = 0; // not wise(extra)
        public decimal CurrentDue { get; set; } = 0;    //not wise(extra) Sale/Payment হলে update হবে

        // Navigation
        public ICollection<Sales.Sale> Sales { get; set; } = [];
    }
}
