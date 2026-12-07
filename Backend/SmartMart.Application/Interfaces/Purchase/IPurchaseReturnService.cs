using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Purchase;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Purchase
{
    public interface IPurchaseReturnService
    {
        Task<ApiResponse<List<PurchaseReturnDto>>> GetAllAsync();
        Task<ApiResponse<PurchaseReturnDto>> GetByIdAsync(int id);
        Task<ApiResponse<PurchaseReturnDto>> CreateAsync(CreatePurchaseReturnDto dto, string? userName = null);
        Task<ApiResponse<bool>> UpdateStatusAsync(int id, UpdatePurchaseReturnStatusDto dto, string? userName = null);
        Task<ApiResponse<bool>> ProcessRefundAsync(int id, string? userName = null);
        Task<ApiResponse<bool>> DeleteAsync(int id, string? userName = null);
        Task<ApiResponse<bool>> RestoreAsync(int id, string? userName = null);
        Task<ApiResponse<List<PurchaseReturnHistoryDto>>> GetHistoryAsync(int id);
        Task<ApiResponse<bool>> AddNoteAsync(int id, string note, string? userName = null);
        Task<ApiResponse<bool>> ValidateAsync(ValidatePurchaseReturnDto dto);
    }
}
