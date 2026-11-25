using SmartMart.Application.Common;
using SmartMart.Application.DTOs.StockAdjustmentDtos;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Return
{
    public interface IStockAdjustmentService
    {
        Task<ApiResponse<List<StockAdjustmentDto>>> GetAllAsync();
        Task<ApiResponse<List<StockAdjustmentDto>>> GetByProductIdAsync(int productId);
        Task<ApiResponse<StockAdjustmentDto>> CreateAsync(CreateStockAdjustmentDto dto);
    }
}
