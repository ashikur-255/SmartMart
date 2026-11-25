using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Sales
{
    public class CreateSaleDto
    {
        public int? CustomerId { get; set; }   // Walk-in হলে null
        public decimal DiscountAmount { get; set; } = 0;
        public List<CreateSaleItemDto> Items { get; set; } = new();
        public List<CreateSalePaymentDto> Payments { get; set; } = new();   // Split Payment support
    }
}
