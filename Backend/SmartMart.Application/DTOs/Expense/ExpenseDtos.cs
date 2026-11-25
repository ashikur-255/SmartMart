using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Expense
{
    public class ExpenseDtos
    {
        // ── Expense Category ──────────────────────────────
        public class ExpenseCategoryDto
        {
            public int ExpenseCategoryId { get; set; }
            public string CategoryName { get; set; } = string.Empty;
            public bool IsActive { get; set; }
        }

        public class CreateExpenseCategoryDto
        {
            public string CategoryName { get; set; } = string.Empty;
        }

        // ── Expense ───────────────────────────────────────
        public class ExpenseDto
        {
            public int ExpenseId { get; set; }
            public string ExpenseNo { get; set; } = string.Empty;
            public int ExpenseCategoryId { get; set; }
            public string CategoryName { get; set; } = string.Empty;
            public string Title { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public DateTime ExpenseDate { get; set; }
            public PaymentMethod PaymentMethod { get; set; }
            public string? Reference { get; set; }
        }

        public class CreateExpenseDto
        {
            public int ExpenseCategoryId { get; set; }
            public string Title { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public DateTime ExpenseDate { get; set; } = DateTime.UtcNow;
            public PaymentMethod PaymentMethod { get; set; }
            public string? Reference { get; set; }
        }

        public class UpdateExpenseDto
        {
            public int ExpenseCategoryId { get; set; }
            public string Title { get; set; } = string.Empty;
            public decimal Amount { get; set; }
            public DateTime ExpenseDate { get; set; }
            public PaymentMethod PaymentMethod { get; set; }
            public string? Reference { get; set; }
        }
    }
}
