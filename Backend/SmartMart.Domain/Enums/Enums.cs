using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Enums
{
    public class Enums
    {
        // Purchase status
        public enum PurchaseStatus
        {
            Pending = 1,
            Received = 2,
            Cancelled = 3
        }

        // Sale status
        public enum SaleStatus
        {
            Completed = 1,
            Hold = 2,
            Cancelled = 3
        }

        // Payment Method (Sale ও Expense দুই জায়গায় ব্যবহার হবে)
        public enum PaymentMethod
        {
            Cash = 1,
            Card = 2,
            BKash = 3,
            Nagad = 4,
            Rocket = 5,
            Credit = 6  // বাকি
        }

        // Refund Method
        public enum RefundMethod
        {
            Cash = 1,
            Exchange = 2
        }

        // Stock Adjustment Type
        public enum AdjustmentType
        {
            Damage = 1,
            Loss = 2,
            Found = 3,
            Correction = 4,
            OpeningStock = 5
        }
    }
}
