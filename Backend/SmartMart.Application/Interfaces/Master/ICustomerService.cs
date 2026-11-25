using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Customer;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Master
{
    public interface ICustomerService
    {
        Task<ApiResponse<List<CustomerDto>>> GetAllAsync();
        Task<ApiResponse<CustomerDto>> GetByIdAsync(int id);
        Task<ApiResponse<CustomerDto>> CreateAsync(CreateCustomerDto dto);
        Task<ApiResponse<CustomerDto>> UpdateAsync(int id, UpdateCustomerDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
