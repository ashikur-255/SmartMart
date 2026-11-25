using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Brand;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Master
{
    public interface IBrandService
    {
        Task<ApiResponse<List<BrandDto>>> GetAllAsync();
        Task<ApiResponse<BrandDto>> CreateAsync(CreateBrandDto dto);
        Task<ApiResponse<BrandDto>> UpdateAsync(int id, CreateBrandDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
