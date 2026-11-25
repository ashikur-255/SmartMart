using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Product
{
    /// <summary>
    /// FIFO Batch Tracking — প্রতিটি Purchase এ নতুন batch তৈরি হয়।
    /// Sale এর সময় সবচেয়ে পুরনো (বা মেয়াদ কাছাকাছি) batch থেকে আগে কাটা হয়।
    /// </summary>
    public class ProductBatch : BaseEntity
    {
        public int BatchId { get; set; }
        public int ProductId { get; set; }
        public int? PurchaseDetailId { get; set; }    // কোন purchase থেকে এসেছে

        public string BatchNo { get; set; } = string.Empty;   // BATCH-20260101-001
        public DateTime? ManufactureDate { get; set; }//add to product
        public DateTime? ExpiryDate { get; set; }

        public decimal CostPrice { get; set; }    // এই batch এর কেনার দাম
        public int InitialQty { get; set; }       // প্রথমে কত এসেছিল
        public int RemainingQty { get; set; }     // এখন কত বাকি (FIFO deduction এ কমে)

        // Navigation
        public Product Product { get; set; } = null!;
        public Purchase.PurchaseDetail? PurchaseDetail { get; set; }
    }
}
