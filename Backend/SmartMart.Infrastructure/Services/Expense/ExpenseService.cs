using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.Interfaces.Expense;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Expense.ExpenseDtos;

namespace SmartMart.Infrastructure.Services.Expense
{
    // ════════════════════════════════════════════════
    //  ExpenseService
    // ════════════════════════════════════════════════
    public class ExpenseService : IExpenseService
    {
        private readonly AppDbContext _db;
        public ExpenseService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<ExpenseDto>>> GetAllAsync()
        {
            var list = await _db.Expenses
                .Include(e => e.ExpenseCategory)
                .OrderByDescending(e => e.ExpenseDate)
                .Select(e => MapToDto(e))
                .ToListAsync();

            return ApiResponse<List<ExpenseDto>>.Ok(list);
        }

        public async Task<ApiResponse<List<ExpenseDto>>> GetByDateRangeAsync(DateTime from, DateTime to)
        {
            var toEnd = to.Date.AddDays(1);
            var list = await _db.Expenses
                .Include(e => e.ExpenseCategory)
                .Where(e => e.ExpenseDate >= from.Date && e.ExpenseDate < toEnd)
                .OrderByDescending(e => e.ExpenseDate)
                .Select(e => MapToDto(e))
                .ToListAsync();

            return ApiResponse<List<ExpenseDto>>.Ok(list);
        }

        public async Task<ApiResponse<ExpenseDto>> GetByIdAsync(int id)
        {
            var e = await _db.Expenses.Include(x => x.ExpenseCategory)
                .FirstOrDefaultAsync(x => x.ExpenseId == id);

            if (e == null) return ApiResponse<ExpenseDto>.Fail("Expense record not found.");
            return ApiResponse<ExpenseDto>.Ok(MapToDto(e));
        }

        public async Task<ApiResponse<ExpenseDto>> CreateAsync(CreateExpenseDto dto)
        {
            var category = await _db.ExpenseCategories.FindAsync(dto.ExpenseCategoryId);
            if (category == null)
                return ApiResponse<ExpenseDto>.Fail("Expense category not found.");

            var expense = new Domain.Entities.Expense.Expense
            {
                ExpenseCategoryId = dto.ExpenseCategoryId,
                ExpenseNo = await GenerateExpenseNoAsync(),
                Title = dto.Title,
                Amount = dto.Amount,
                ExpenseDate = dto.ExpenseDate,
                PaymentMethod = dto.PaymentMethod,
                Reference = dto.Reference
            };

            _db.Expenses.Add(expense);
            try
            {
                await _db.SaveChangesAsync();
            }
            catch (Exception ex)
            {
                return ApiResponse<ExpenseDto>.Fail("Server error occurred. Please try again.");
            }

            return await GetByIdAsync(expense.ExpenseId);
        }

        public async Task<ApiResponse<ExpenseDto>> UpdateAsync(int id, UpdateExpenseDto dto)
        {
            var expense = await _db.Expenses.FindAsync(id);
            if (expense == null) return ApiResponse<ExpenseDto>.Fail("Expense record not found.");

            expense.ExpenseCategoryId = dto.ExpenseCategoryId;
            expense.Title = dto.Title;
            expense.Amount = dto.Amount;
            expense.ExpenseDate = dto.ExpenseDate;
            expense.PaymentMethod = dto.PaymentMethod;
            expense.Reference = dto.Reference;

            await _db.SaveChangesAsync();
            return await GetByIdAsync(expense.ExpenseId);
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var expense = await _db.Expenses.FindAsync(id);
            if (expense == null) return ApiResponse<bool>.Fail("Expense record not found.");

            _db.Expenses.Remove(expense);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Expense deleted successfully.");
        }

        private async Task<string> GenerateExpenseNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var count = await _db.Expenses.CountAsync(e => (e.ExpenseNo ?? "").Contains(today));
            return $"EXP-{today}-{(count + 1):D4}";
        }
        private static ExpenseDto MapToDto(Domain.Entities.Expense.Expense e) => new()
        {
            ExpenseId = e.ExpenseId,
            ExpenseNo = e.ExpenseNo,
            ExpenseCategoryId = e.ExpenseCategoryId,
            CategoryName = e.ExpenseCategory?.CategoryName ?? "Uncategorized",
            Title = e.Title,
            Amount = e.Amount,
            ExpenseDate = e.ExpenseDate,
            PaymentMethod = e.PaymentMethod,
            Reference = e.Reference
        };
    }
}
