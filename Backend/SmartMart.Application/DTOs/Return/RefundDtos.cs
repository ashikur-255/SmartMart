using System;
using System.Collections.Generic;

namespace SmartMart.Application.DTOs.Return
{
    public class RefundItemDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal ReturnAmount { get; set; }
        public bool IsRestocked { get; set; } = true;
    }

    public class RefundListItemDto
    {
        public int SaleReturnId { get; set; }
        public int SaleId { get; set; }
        public string ReturnNumber { get; set; } = string.Empty;
        public string InvoiceNo { get; set; } = string.Empty;
        public DateTime RefundDate { get; set; }
        public int? CustomerId { get; set; }
        public string CustomerName { get; set; } = "Walk-in";
        public string? CustomerPhone { get; set; }
        public string? CustomerEmail { get; set; }
        public decimal RefundAmount { get; set; }
        public decimal TotalReturnAmount { get; set; }
        public int RefundMethod { get; set; }
        public string RefundMethodName { get; set; } = string.Empty;
        public string RefundTransactionId { get; set; } = string.Empty;
        public string? RefundNote { get; set; }
        public string Status { get; set; } = "Completed";
        public bool IsRefundProcessed { get; set; } = true;
        public List<RefundItemDto> Items { get; set; } = new();
    }

    public class RefundMethodSummaryDto
    {
        public int Method { get; set; }
        public string MethodDisplay { get; set; } = string.Empty;
        public int Count { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal Percentage { get; set; }
    }

    public class RefundTrendDto
    {
        public string DateLabel { get; set; } = string.Empty;
        public int Count { get; set; }
        public decimal Amount { get; set; }
    }

    public class RefundSummaryDto
    {
        public int TotalRefunds { get; set; }
        public decimal TotalRefundAmount { get; set; }
        public decimal AverageRefundAmount { get; set; }
        public int CashRefunds { get; set; }
        public int OnlineRefunds { get; set; }
        public int StoreCredits { get; set; }
        public List<RefundMethodSummaryDto> RefundMethods { get; set; } = new();
        public List<RefundTrendDto> DailyTrend { get; set; } = new();
        public List<RefundListItemDto> RecentRefunds { get; set; } = new();
    }

    public class ProcessRefundDto
    {
        public int SaleReturnId { get; set; }
        public decimal RefundAmount { get; set; }
        public int RefundMethod { get; set; }
        public string? RefundTransactionId { get; set; }
        public string? RefundNote { get; set; }
        public bool UpdateCustomerDue { get; set; } = true;
    }

    public class RefundResponseDto
    {
        public int SaleReturnId { get; set; }
        public string ReturnNumber { get; set; } = string.Empty;
        public decimal RefundAmount { get; set; }
        public int RefundMethod { get; set; }
        public string? RefundTransactionId { get; set; }
        public DateTime RefundDate { get; set; }
        public string? RefundNote { get; set; }
        public bool IsSuccess { get; set; }
        public string? Message { get; set; }
        public decimal CustomerCurrentDue { get; set; }
    }
}
