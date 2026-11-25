using SmartMart.Domain.Common;
using SmartMart.Domain.Entities.Master;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Purchase
{
    public class Purchase : BaseEntity
    {
        public int PurchaseId { get; set; }
        public int SupplierId { get; set; }

        public string PurchaseNo { get; set; } = string.Empty;   // PUR-20260101-001
        public DateTime PurchaseDate { get; set; } = DateTime.UtcNow;

        public decimal SubTotal { get; set; }
        public decimal DiscountAmount { get; set; } = 0;
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; } = 0;
        public decimal DueAmount { get; set; } = 0;    // GrandTotal - PaidAmount

        public PurchaseStatus Status { get; set; } = PurchaseStatus.Pending;

        // Navigation
        public Supplier Supplier { get; set; } = null!;
        public ICollection<PurchaseDetail> PurchaseDetails { get; set; } = [];
    }
}
