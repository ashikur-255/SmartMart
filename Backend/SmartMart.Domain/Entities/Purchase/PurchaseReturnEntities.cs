using SmartMart.Domain.Entities.Master;
using System;
using System.Collections.Generic;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Purchase
{
    public class SupplierPayment
    {
        public int SupplierPaymentId { get; set; }
        public int SupplierId { get; set; }
        public int? PurchaseId { get; set; }
        public decimal Amount { get; set; }
        public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.Cash;
        public string? TransactionRef { get; set; }
        public string? Note { get; set; }
        public DateTime PaymentDate { get; set; } = DateTime.UtcNow;
        public string CreatedBy { get; set; } = "System";

        public Supplier Supplier { get; set; } = null!;
        public Purchase? Purchase { get; set; }
    }

    public class PurchaseReturn
    {
        public int PurchaseReturnId { get; set; }
        public string ReturnNumber { get; set; } = string.Empty;
        public int PurchaseId { get; set; }
        public int SupplierId { get; set; }
        public DateTime ReturnDate { get; set; } = DateTime.UtcNow;
        public int ReturnType { get; set; } = 1; // 0 = Full, 1 = Partial
        public int Status { get; set; } = 0; // 0 = Pending, 1 = Approved, 2 = Rejected, 3 = Cancelled, 4 = Completed
        public decimal TotalReturnAmount { get; set; }
        public decimal? RefundAmount { get; set; }
        public int RefundMethod { get; set; } = 0;
        public DateTime? RefundDate { get; set; }
        public string? RefundTransactionId { get; set; }
        public bool IsRefundProcessed { get; set; } = false;
        public string? ReasonNote { get; set; }
        public string? SupplierNote { get; set; }
        public bool IsDeleted { get; set; } = false;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public Purchase Purchase { get; set; } = null!;
        public Supplier Supplier { get; set; } = null!;
        public ICollection<PurchaseReturnDetail> Details { get; set; } = [];
        public ICollection<PurchaseReturnHistory> Histories { get; set; } = [];
    }

    public class PurchaseReturnDetail
    {
        public int PurchaseReturnDetailId { get; set; }
        public int PurchaseReturnId { get; set; }
        public int ProductId { get; set; }
        public int ReturnQuantity { get; set; }
        public decimal UnitCost { get; set; }
        public decimal ReturnAmount { get; set; }
        public int Reason { get; set; } = 0;
        public string? ReasonNote { get; set; }
        public int Condition { get; set; } = 0;
        public bool IsStockReduced { get; set; } = false;

        public PurchaseReturn PurchaseReturn { get; set; } = null!;
        public Product.Product Product { get; set; } = null!;
    }

    public class PurchaseReturnHistory
    {
        public int PurchaseReturnHistoryId { get; set; }
        public int PurchaseReturnId { get; set; }
        public int PreviousStatus { get; set; }
        public string PreviousStatusDisplay { get; set; } = string.Empty;
        public int NewStatus { get; set; }
        public string NewStatusDisplay { get; set; } = string.Empty;
        public string? Note { get; set; }
        public decimal? AmountChanged { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public string CreatedBy { get; set; } = "System";

        public PurchaseReturn PurchaseReturn { get; set; } = null!;
    }
}
