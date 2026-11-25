using SmartMart.Application.Common;
using SmartMart.Application.DTOs.UOM;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Master
{
    public interface IUOMService
    {
        Task<ApiResponse<List<UOMDto>>> GetAllAsync();
        Task<ApiResponse<UOMDto>> CreateAsync(CreateUOMDto dto);
        Task<ApiResponse<UOMDto>> UpdateAsync(int id, CreateUOMDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
