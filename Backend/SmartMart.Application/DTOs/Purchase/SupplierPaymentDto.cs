using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Purchase
{
    public class SupplierPaymentDto
    {
        public int SupplierId { get; set; }
        public int? PurchaseId { get; set; }   // নির্দিষ্ট purchase এর বিপরীতে হলে
        public decimal Amount { get; set; }
        public PaymentMethod PaymentMethod { get; set; }
        public string? TransactionRef { get; set; }
    }
}
