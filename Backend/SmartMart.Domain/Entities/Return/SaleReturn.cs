using SmartMart.Domain.Common;
using SmartMart.Domain.Entities.Sales;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Return
{
    public class SaleReturn : BaseEntity
    {
        public int SaleReturnId { get; set; }
        public int SaleId { get; set; }

        public DateTime ReturnDate { get; set; } = DateTime.UtcNow;
        public RefundMethod RefundMethod { get; set; }
        public decimal TotalAmount { get; set; }

        // Navigation
        public Sale Sale { get; set; } = null!;
        public ICollection<SaleReturnDetail> SaleReturnDetails { get; set; } = [];
        public string? Reason { get; set; }
    }
}
