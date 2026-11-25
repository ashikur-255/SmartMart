using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Sales;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Sales
{
    public interface ISaleService
    {
        Task<ApiResponse<List<SaleListDto>>> GetAllAsync();
        Task<ApiResponse<SaleDto>> GetByIdAsync(int id);
        Task<ApiResponse<SaleDto>> CreateAsync(CreateSaleDto dto, int cashierId);
        Task<ApiResponse<bool>> CancelAsync(int saleId);
        Task<ApiResponse<bool>> PayDueAsync(PaySaleDueDto dto);
    }
}
