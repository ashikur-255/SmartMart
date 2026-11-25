using SmartMart.Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Expense.ExpenseDtos;

namespace SmartMart.Application.Interfaces.Expense
{
    public interface IExpenseService
    {
        Task<ApiResponse<List<ExpenseDto>>> GetAllAsync();
        Task<ApiResponse<List<ExpenseDto>>> GetByDateRangeAsync(DateTime from, DateTime to);
        Task<ApiResponse<ExpenseDto>> GetByIdAsync(int id);
        Task<ApiResponse<ExpenseDto>> CreateAsync(CreateExpenseDto dto);
        Task<ApiResponse<ExpenseDto>> UpdateAsync(int id, UpdateExpenseDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
