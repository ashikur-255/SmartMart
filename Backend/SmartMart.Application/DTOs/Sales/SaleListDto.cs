using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Sales
{
    public class SaleListDto
    {
        public int SaleId { get; set; }
        public string InvoiceNo { get; set; } = string.Empty;
        public string? CustomerName { get; set; }
        public DateTime SaleDate { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }  
        public decimal DueAmount { get; set; }
        public SaleStatus SaleStatus { get; set; }
    }
}
