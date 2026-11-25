using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Stock
{
    /// <summary>
    /// Stock বাড়া/কমার সব movement (Purchase, Sale, Damage, Correction) এখানে log হয়।
    /// Report এর জন্যও কাজে লাগবে।
    /// </summary>
    public class StockAdjustment : BaseEntity
    {
        public int AdjustmentId { get; set; }
        public int ProductId { get; set; }     // ✅ Proper FK to Product

        public string AdjustmentNo { get; set; } = string.Empty;   // ADJ-2026-001
        public DateTime AdjustmentDate { get; set; } = DateTime.UtcNow;

        public AdjustmentType AdjustmentType { get; set; }
        public int Quantity { get; set; }          // (+) বাড়া, (-) কমা
        public int StockAfter { get; set; }        // Adjustment এর পরে stock কত হলো

        public string? ReferenceType { get; set; } // "Purchase", "Sale", "Manual"
        public int? ReferenceId { get; set; }      // PurchaseId / SaleId

        public string? Reason { get; set; }
        public string? Note { get; set; }

        // Navigation
        public Product.Product Product { get; set; } = null!;
    }
}
