using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Audit;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Audit
{
    public interface IAuditService
    {
        Task<ApiResponse<PaginatedAuditResponseDto>> GetHistoryAsync(AuditFilterDto filter);
        Task<ApiResponse<AuditSummaryDto>> GetSummaryAsync();
        Task<ApiResponse<AuditLogDto>> GetDetailAsync(int id);
        Task<ApiResponse<List<AuditLogDto>>> GetRecentAsync(int limit = 50);
        Task<ApiResponse<List<AuditLogDto>>> GetEntityHistoryAsync(int entityType, int entityId, int limit = 50);
        Task<ApiResponse<int>> GetTodayCountAsync();
    }
}
