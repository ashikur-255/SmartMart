using SmartMart.Domain.Common;
using SmartMart.Domain.Entities.Master;
using SmartMart.Domain.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Sales
{
    public class Sale : BaseEntity
    {
        public int SaleId { get; set; }
        public int? CustomerId { get; set; }    // Walk-in হলে null

        public string InvoiceNo { get; set; } = string.Empty;   // INV-20260101-0001
        public DateTime SaleDate { get; set; } = DateTime.UtcNow;

        public decimal SubTotal { get; set; }
        public decimal DiscountAmount { get; set; } = 0;
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal DueAmount { get; set; } = 0;     // Credit sale হলে > 0

        public SaleStatus SaleStatus { get; set; } = SaleStatus.Completed;

        // Navigation
        public Customer? Customer { get; set; }
        public ICollection<SaleDetail> SaleDetails { get; set; } = [];
        public ICollection<SalePayment> SalePayments { get; set; } = [];
    }
}
