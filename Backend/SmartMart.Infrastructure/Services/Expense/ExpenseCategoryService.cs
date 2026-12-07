using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.Interfaces.Expense;
using SmartMart.Domain.Entities.Expense;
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
    //  ExpenseCategoryService
    // ════════════════════════════════════════════════
    public class ExpenseCategoryService : IExpenseCategoryService
    {
        private readonly AppDbContext _db;
        public ExpenseCategoryService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<ExpenseCategoryDto>>> GetAllAsync()
        {
            var list = await _db.ExpenseCategories
                .Select(c => new ExpenseCategoryDto
                {
                    ExpenseCategoryId = c.ExpenseCategoryId,
                    CategoryName = c.CategoryName,
                    IsActive = c.IsActive
                })
                .ToListAsync();

            return ApiResponse<List<ExpenseCategoryDto>>.Ok(list);
        }

        public async Task<ApiResponse<ExpenseCategoryDto>> CreateAsync(CreateExpenseCategoryDto dto)
        {
            var exists = await _db.ExpenseCategories
                .AnyAsync(c => c.CategoryName == dto.CategoryName);
            if (exists)
                return ApiResponse<ExpenseCategoryDto>.Fail("An expense category with this name already exists.");

            var category = new ExpenseCategory
            {
                CategoryName = dto.CategoryName,
                IsActive = true
            };
            _db.ExpenseCategories.Add(category);
            await _db.SaveChangesAsync();

            return ApiResponse<ExpenseCategoryDto>.Ok(new ExpenseCategoryDto
            {
                ExpenseCategoryId = category.ExpenseCategoryId,
                CategoryName = category.CategoryName,
                IsActive = category.IsActive
            }, "Expense category created successfully.");
        }

        public async Task<ApiResponse<ExpenseCategoryDto>> UpdateAsync(int id, CreateExpenseCategoryDto dto)
        {
            var category = await _db.ExpenseCategories.FindAsync(id);
            if (category == null)
                return ApiResponse<ExpenseCategoryDto>.Fail("Expense category not found.");

            category.CategoryName = dto.CategoryName;
            await _db.SaveChangesAsync();

            return ApiResponse<ExpenseCategoryDto>.Ok(new ExpenseCategoryDto
            {
                ExpenseCategoryId = category.ExpenseCategoryId,
                CategoryName = category.CategoryName,
                IsActive = category.IsActive
            }, "Expense category updated successfully.");
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var category = await _db.ExpenseCategories.FindAsync(id);
            if (category == null)
                return ApiResponse<bool>.Fail("Expense category not found.");

            var hasExpense = await _db.Expenses.AnyAsync(e => e.ExpenseCategoryId == id);
            if (hasExpense)
                return ApiResponse<bool>.Fail("Cannot delete this category because it has expense records.");

            _db.ExpenseCategories.Remove(category);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Expense category deleted successfully.");
        }
    }
}
