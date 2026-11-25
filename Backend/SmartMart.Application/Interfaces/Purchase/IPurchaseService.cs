using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Purchase;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Purchase
{
    public interface IPurchaseService
    {
        Task<ApiResponse<List<PurchaseListDto>>> GetAllAsync();
        Task<ApiResponse<PurchaseDto>> GetByIdAsync(int id);
        Task<ApiResponse<PurchaseDto>> CreateAsync(CreatePurchaseDto dto);
        Task<ApiResponse<bool>> PaySupplierDueAsync(SupplierPaymentDto dto);
    }
}
