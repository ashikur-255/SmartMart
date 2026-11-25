using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Sales
{
    /// <summary>
    /// Split Payment — একটি Sale এ একাধিক payment method থাকতে পারে
    /// (যেমন: ৫০০ Cash + ২০০ bKash)
    /// </summary>
    public class SalePayment
    {
        public int SalePaymentId { get; set; }
        public int SaleId { get; set; }

        public PaymentMethod PaymentMethod { get; set; }
        public decimal Amount { get; set; }
        public string? TransactionRef { get; set; }   // Card/MFS transaction নম্বর

        // Navigation
        public Sale Sale { get; set; } = null!;
    }
}
