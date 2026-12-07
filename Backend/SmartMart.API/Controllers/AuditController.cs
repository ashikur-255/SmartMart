using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Audit;
using SmartMart.Application.Interfaces.Audit;
using System;
using System.Threading.Tasks;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Manager")]
    public class AuditController : ControllerBase
    {
        private readonly IAuditService _service;
        public AuditController(IAuditService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetHistory(
            [FromQuery] int? entityType,
            [FromQuery] int? entityId,
            [FromQuery] int? action,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate,
            [FromQuery] string? performedBy,
            [FromQuery] string? searchTerm,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 25)
        {
            var filter = new AuditFilterDto
            {
                EntityType = entityType,
                EntityId = entityId,
                Action = action,
                FromDate = fromDate,
                ToDate = toDate,
                PerformedBy = performedBy,
                SearchTerm = searchTerm,
                Page = page,
                PageSize = pageSize
            };
            return Ok(await _service.GetHistoryAsync(filter));
        }

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary()
            => Ok(await _service.GetSummaryAsync());

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetDetail(int id)
            => Ok(await _service.GetDetailAsync(id));

        [HttpGet("recent")]
        public async Task<IActionResult> GetRecent([FromQuery] int limit = 50)
            => Ok(await _service.GetRecentAsync(limit));

        [HttpGet("entity/{entityType:int}/{entityId:int}")]
        public async Task<IActionResult> GetEntityHistory(int entityType, int entityId, [FromQuery] int limit = 50)
            => Ok(await _service.GetEntityHistoryAsync(entityType, entityId, limit));

        [HttpGet("today-count")]
        public async Task<IActionResult> GetTodayCount()
            => Ok(await _service.GetTodayCountAsync());
    }
}
