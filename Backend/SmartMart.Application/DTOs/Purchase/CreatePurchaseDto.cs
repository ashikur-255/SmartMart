using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Purchase
{
    public class CreatePurchaseDto
    {
        public int SupplierId { get; set; }
        public decimal DiscountAmount { get; set; } = 0;
        public decimal PaidAmount { get; set; } = 0;
        public List<CreatePurchaseItemDto> Items { get; set; } = new();
    }
}
