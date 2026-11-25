using SmartMart.Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Expense.ExpenseDtos;

namespace SmartMart.Application.Interfaces.Expense
{
    public interface IExpenseCategoryService
    {
        Task<ApiResponse<List<ExpenseCategoryDto>>> GetAllAsync();
        Task<ApiResponse<ExpenseCategoryDto>> CreateAsync(CreateExpenseCategoryDto dto);
        Task<ApiResponse<ExpenseCategoryDto>> UpdateAsync(int id, CreateExpenseCategoryDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
