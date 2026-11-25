using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Domain.Entities.Expense
{
    public class Expense : BaseEntity
    {
        public int ExpenseId { get; set; }
        public int ExpenseCategoryId { get; set; }

        public string ExpenseNo { get; set; } = string.Empty;    // EXP-2026-001
        public string Title { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public DateTime ExpenseDate { get; set; } = DateTime.UtcNow;

        public PaymentMethod PaymentMethod { get; set; }
        public string? Reference { get; set; }

        // Navigation
        public ExpenseCategory ExpenseCategory { get; set; } = null!;
    }
}
