using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Sales
{
    public class CreateSalePaymentDto
    {
        public PaymentMethod PaymentMethod { get; set; }
        public decimal Amount { get; set; }
        public string? TransactionRef { get; set; }
    }
}
