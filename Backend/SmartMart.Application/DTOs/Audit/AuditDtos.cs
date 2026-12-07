using System;
using System.Collections.Generic;

namespace SmartMart.Application.DTOs.Audit
{
    public class AuditLogDto
    {
        public int AuditLogId { get; set; }
        public int EntityType { get; set; }
        public string EntityTypeName { get; set; } = string.Empty;
        public int EntityId { get; set; }
        public int Action { get; set; }
        public string ActionName { get; set; } = string.Empty;
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string? ChangedFields { get; set; }
        public string? PerformedBy { get; set; }
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
        public string? AdditionalInfo { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AuditSummaryDto
    {
        public int TotalActivities { get; set; }
        public int TodayActivities { get; set; }
        public int WeekActivities { get; set; }
        public int MonthActivities { get; set; }
        public Dictionary<string, int> ByEntityType { get; set; } = new();
        public Dictionary<string, int> ByAction { get; set; } = new();
    }

    public class PaginatedAuditResponseDto
    {
        public List<AuditLogDto> Items { get; set; } = new();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
        public bool HasNext { get; set; }
        public bool HasPrevious { get; set; }
    }

    public class AuditFilterDto
    {
        public int? EntityType { get; set; }
        public int? EntityId { get; set; }
        public int? Action { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public string? PerformedBy { get; set; }
        public string? SearchTerm { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 25;
    }
}
