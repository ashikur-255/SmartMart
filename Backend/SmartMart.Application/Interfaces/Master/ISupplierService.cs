using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Supplier;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Master
{
    public interface ISupplierService
    {
        Task<ApiResponse<List<SupplierDto>>> GetAllAsync();
        Task<ApiResponse<SupplierDto>> GetByIdAsync(int id);
        Task<ApiResponse<SupplierDto>> CreateAsync(CreateSupplierDto dto);
        Task<ApiResponse<SupplierDto>> UpdateAsync(int id, UpdateSupplierDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
