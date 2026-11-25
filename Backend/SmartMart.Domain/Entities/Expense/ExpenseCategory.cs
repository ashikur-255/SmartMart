using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Expense
{
    public class ExpenseCategory : BaseEntity
    {
        public int ExpenseCategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;   // ভাড়া, বেতন, বিদ্যুৎ
        public bool IsActive { get; set; } = true;

        // Navigation
        public ICollection<Expense> Expenses { get; set; } = [];
    }
}
