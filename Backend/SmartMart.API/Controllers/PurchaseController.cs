using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Purchase;
using SmartMart.Application.Interfaces.Purchase;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]   // Purchase শুধু Admin করবে — Cashier নয়
    public class PurchaseController : ControllerBase
    {
        private readonly IPurchaseService _service;
        public PurchaseController(IPurchaseService service) => _service = service;

        // GET /api/purchase
        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _service.GetAllAsync());

        // GET /api/purchase/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _service.GetByIdAsync(id);
            return result.Success ? Ok(result) : NotFound(result);
        }

        // POST /api/purchase
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePurchaseDto dto)
        {
            var result = await _service.CreateAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // POST /api/purchase/pay-due
        [HttpPost("pay-due")]
        public async Task<IActionResult> PaySupplierDue([FromBody] SupplierPaymentDto dto)
        {
            var result = await _service.PaySupplierDueAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}
