using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Sales;
using SmartMart.Application.Interfaces.Sales;
using System.Security.Claims;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]   // Admin + Cashier দুজনেই Sale করতে পারবে
    public class SaleController : ControllerBase
    {
        private readonly ISaleService _service;
        public SaleController(ISaleService service) => _service = service;

        // GET /api/sale
        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _service.GetAllAsync());

        // GET /api/sale/5
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _service.GetByIdAsync(id);
            return result.Success ? Ok(result) : NotFound(result);
        }

        // POST /api/sale  ← POS এর মূল billing endpoint
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateSaleDto dto)
        {
            var cashierId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var result = await _service.CreateAsync(dto, cashierId);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // PATCH /api/sale/5/cancel
        [HttpPatch("{id}/cancel")]
        [Authorize(Roles = "Admin")]   // বাতিল করা শুধু Admin করতে পারবে
        public async Task<IActionResult> Cancel(int id)
        {
            var result = await _service.CancelAsync(id);
            return result.Success ? Ok(result) : BadRequest(result);
        }
        [HttpPost("pay-due")]
        public async Task<IActionResult> PayDue([FromBody] PaySaleDueDto dto)
        {
            var result = await _service.PayDueAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }
}
