using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Return
{
    public class SaleReturnDto
    {
        public int SaleReturnId { get; set; }
        public int SaleId { get; set; }
        public string InvoiceNo { get; set; } = string.Empty;
        public DateTime ReturnDate { get; set; }
        public RefundMethod RefundMethod { get; set; }
        public decimal TotalAmount { get; set; }
        public List<SaleReturnItemDto> Items { get; set; } = new();
    }

}
