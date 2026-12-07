using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Return;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Return
{
    public interface ISaleReturnService
    {
        Task<ApiResponse<List<SaleReturnDto>>> GetAllAsync();
        Task<ApiResponse<SaleReturnDto>> GetByIdAsync(int id);
        Task<ApiResponse<SaleReturnDto>> CreateAsync(CreateSaleReturnDto dto);
        Task<ApiResponse<bool>> UpdateStatusAsync(int id, int status, string? note = null);
    }
}
