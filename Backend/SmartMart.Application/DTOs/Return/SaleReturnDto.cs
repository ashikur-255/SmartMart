using System;
using System.Collections.Generic;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Return
{
    public class SaleReturnDto
    {
        public int SaleReturnId { get; set; }
        public int SaleId { get; set; }
        public string InvoiceNo { get; set; } = string.Empty;
        public string ReturnNumber { get; set; } = string.Empty;
        public int? CustomerId { get; set; }
        public string CustomerName { get; set; } = "Walk-in";
        public DateTime ReturnDate { get; set; }
        public int ReturnType { get; set; } = 2; // 1 = Full, 2 = Partial
        public int Status { get; set; } = 4; // 4 = Completed
        public RefundMethod RefundMethod { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal TotalReturnAmount { get; set; }
        public decimal RefundAmount { get; set; }
        public bool IsRefundProcessed { get; set; } = true;
        public string? Reason { get; set; }
        public List<SaleReturnItemDto> Items { get; set; } = new();
    }
}
