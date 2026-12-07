using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Purchase;
using SmartMart.Application.Interfaces.Purchase;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Manager")]
    public class PurchaseController : ControllerBase
    {
        private readonly IPurchaseService _service;
        public PurchaseController(IPurchaseService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _service.GetAllAsync());

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _service.GetByIdAsync(id);
            return result.Success ? Ok(result) : NotFound(result);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePurchaseDto dto)
        {
            var result = await _service.CreateAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPatch("{id}/cancel")]
        public async Task<IActionResult> Cancel(int id)
        {
            var result = await _service.CancelPurchaseAsync(id);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPost("pay-due")]
        public async Task<IActionResult> PaySupplierDue([FromBody] SupplierPaymentDto dto)
        {
            var result = await _service.PaySupplierDueAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpGet("payment-history")]
        public async Task<IActionResult> GetPaymentHistory([FromQuery] int? purchaseId = null)
        {
            var result = await _service.GetPaymentHistoryAsync(purchaseId);
            return Ok(result);
        }
    }
}
