using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Return;
using SmartMart.Application.Interfaces.Return;
using System;
using System.Threading.Tasks;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Manager")]
    public class RefundController : ControllerBase
    {
        private readonly IRefundService _service;
        public RefundController(IRefundService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate,
            [FromQuery] int? method,
            [FromQuery] string? search)
            => Ok(await _service.GetAllAsync(fromDate, toDate, method, search));

        [HttpGet("summary")]
        public async Task<IActionResult> GetSummary(
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
            => Ok(await _service.GetSummaryAsync(fromDate, toDate));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _service.GetByIdAsync(id);
            return result.Success ? Ok(result) : NotFound(result);
        }

        [HttpPost("process")]
        public async Task<IActionResult> Process([FromBody] ProcessRefundDto dto)
        {
            var result = await _service.ProcessAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPost("{id:int}/cash-refund")]
        public async Task<IActionResult> ProcessCashRefund(int id)
        {
            var result = await _service.ProcessCashRefundAsync(id);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPost("{id:int}/store-credit")]
        public async Task<IActionResult> ProcessStoreCredit(int id)
        {
            var result = await _service.ProcessStoreCreditAsync(id);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}
