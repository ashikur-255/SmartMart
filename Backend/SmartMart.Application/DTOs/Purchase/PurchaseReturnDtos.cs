using System;
using System.Collections.Generic;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Purchase
{
    public class SupplierPaymentLogDto
    {
        public int SupplierPaymentId { get; set; }
        public int SupplierId { get; set; }
        public string SupplierName { get; set; } = string.Empty;
        public int? PurchaseId { get; set; }
        public string? PurchaseNo { get; set; }
        public decimal Amount { get; set; }
        public PaymentMethod PaymentMethod { get; set; }
        public string? TransactionRef { get; set; }
        public string? Note { get; set; }
        public DateTime PaymentDate { get; set; }
        public string CreatedBy { get; set; } = "System";
    }

    public class PurchaseReturnDto
    {
        public int PurchaseReturnId { get; set; }
        public string ReturnNumber { get; set; } = string.Empty;
        public int PurchaseId { get; set; }
        public string PurchaseNo { get; set; } = string.Empty;
        public int SupplierId { get; set; }
        public string SupplierName { get; set; } = string.Empty;
        public DateTime ReturnDate { get; set; }
        public int ReturnType { get; set; }
        public int Status { get; set; }
        public decimal TotalReturnAmount { get; set; }
        public decimal? RefundAmount { get; set; }
        public int RefundMethod { get; set; }
        public DateTime? RefundDate { get; set; }
        public string? RefundTransactionId { get; set; }
        public bool IsRefundProcessed { get; set; }
        public string? ReasonNote { get; set; }
        public string? SupplierNote { get; set; }
        public bool IsDeleted { get; set; }
        public List<PurchaseReturnDetailDto> Details { get; set; } = new();
    }

    public class PurchaseReturnDetailDto
    {
        public int PurchaseReturnDetailId { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public int ReturnQuantity { get; set; }
        public decimal UnitCost { get; set; }
        public decimal ReturnAmount { get; set; }
        public int Reason { get; set; }
        public string? ReasonNote { get; set; }
        public int Condition { get; set; }
        public bool IsStockReduced { get; set; }
    }

    public class PurchaseReturnHistoryDto
    {
        public int PurchaseReturnHistoryId { get; set; }
        public int PreviousStatus { get; set; }
        public string PreviousStatusDisplay { get; set; } = string.Empty;
        public int NewStatus { get; set; }
        public string NewStatusDisplay { get; set; } = string.Empty;
        public string? Note { get; set; }
        public decimal? AmountChanged { get; set; }
        public DateTime CreatedAt { get; set; }
        public string CreatedBy { get; set; } = "System";
    }

    public class CreatePurchaseReturnDto
    {
        public int PurchaseId { get; set; }
        public int ReturnType { get; set; } = 1;
        public int Reason { get; set; } = 0;
        public string? ReasonNote { get; set; }
        public int RefundMethod { get; set; } = 0;
        public List<CreatePurchaseReturnDetailDto> ReturnDetails { get; set; } = new();
    }

    public class CreatePurchaseReturnDetailDto
    {
        public int ProductId { get; set; }
        public int ReturnQuantity { get; set; }
        public decimal ReturnAmount { get; set; }
        public int Reason { get; set; } = 0;
        public string? ReasonNote { get; set; }
        public int Condition { get; set; } = 0;
    }

    public class UpdatePurchaseReturnStatusDto
    {
        public int Status { get; set; }
        public string? Note { get; set; }
    }

    public class AddPurchaseReturnNoteDto
    {
        public string Note { get; set; } = string.Empty;
    }

    public class ValidatePurchaseReturnDto
    {
        public int PurchaseId { get; set; }
        public List<CreatePurchaseReturnDetailDto> Items { get; set; } = new();
    }
}
