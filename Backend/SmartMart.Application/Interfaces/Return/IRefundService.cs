using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Return;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Return
{
    public interface IRefundService
    {
        Task<ApiResponse<List<RefundListItemDto>>> GetAllAsync(DateTime? fromDate = null, DateTime? toDate = null, int? method = null, string? search = null);
        Task<ApiResponse<RefundListItemDto>> GetByIdAsync(int id);
        Task<ApiResponse<RefundSummaryDto>> GetSummaryAsync(DateTime? fromDate = null, DateTime? toDate = null);
        Task<ApiResponse<RefundResponseDto>> ProcessAsync(ProcessRefundDto dto);
        Task<ApiResponse<RefundResponseDto>> ProcessCashRefundAsync(int id);
        Task<ApiResponse<bool>> ProcessStoreCreditAsync(int id);
    }
}
