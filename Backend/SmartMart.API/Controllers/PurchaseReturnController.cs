using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Purchase;
using SmartMart.Application.Interfaces.Purchase;
using System.Security.Claims;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Manager")]
    public class PurchaseReturnController : ControllerBase
    {
        private readonly IPurchaseReturnService _service;
        public PurchaseReturnController(IPurchaseReturnService service) => _service = service;

        private string? CurrentUserName =>
            User.FindFirstValue("FullName") ?? User.FindFirstValue(ClaimTypes.Name);

        [HttpGet]
        public async Task<IActionResult> GetAll() =>
            Ok(await _service.GetAllAsync());

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _service.GetByIdAsync(id);
            return result.Success ? Ok(result) : NotFound(result);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePurchaseReturnDto dto)
        {
            var result = await _service.CreateAsync(dto, CurrentUserName);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPatch("{id}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdatePurchaseReturnStatusDto dto)
        {
            var result = await _service.UpdateStatusAsync(id, dto, CurrentUserName);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPost("{id}/process-refund")]
        public async Task<IActionResult> ProcessRefund(int id)
        {
            var result = await _service.ProcessRefundAsync(id, CurrentUserName);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var result = await _service.DeleteAsync(id, CurrentUserName);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPost("{id}/restore")]
        public async Task<IActionResult> Restore(int id)
        {
            var result = await _service.RestoreAsync(id, CurrentUserName);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpGet("{id}/history")]
        public async Task<IActionResult> GetHistory(int id) =>
            Ok(await _service.GetHistoryAsync(id));

        [HttpPost("{id}/note")]
        public async Task<IActionResult> AddNote(int id, [FromBody] AddPurchaseReturnNoteDto dto)
        {
            var result = await _service.AddNoteAsync(id, dto.Note, CurrentUserName);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPost("validate")]
        public async Task<IActionResult> Validate([FromBody] ValidatePurchaseReturnDto dto)
        {
            var result = await _service.ValidateAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}
