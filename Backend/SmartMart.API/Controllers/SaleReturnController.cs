using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.DTOs.Return;
using SmartMart.Application.DTOs.StockAdjustmentDtos;
using SmartMart.Application.Interfaces.Return;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class SaleReturnController : ControllerBase
    {
        private readonly ISaleReturnService _service;
        public SaleReturnController(ISaleReturnService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _service.GetAllAsync());

        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _service.GetByIdAsync(id);
            return result.Success ? Ok(result) : NotFound(result);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateSaleReturnDto dto)
        {
            var result = await _service.CreateAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        [HttpPatch("{id}/status")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] SaleReturnStatusRequest dto)
        {
            var result = await _service.UpdateStatusAsync(id, dto.Status, dto.Note);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }

    public class SaleReturnStatusRequest
    {
        public int Status { get; set; }
        public string? Note { get; set; }
    }

    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")]   // Manual stock adjustment শুধু Admin করবে
    public class StockAdjustmentController : ControllerBase
    {
        private readonly IStockAdjustmentService _service;
        public StockAdjustmentController(IStockAdjustmentService service) => _service = service;

        [HttpGet]
        public async Task<IActionResult> GetAll() => Ok(await _service.GetAllAsync());

        [HttpGet("product/{productId}")]
        public async Task<IActionResult> GetByProduct(int productId) =>
            Ok(await _service.GetByProductIdAsync(productId));

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateStockAdjustmentDto dto)
        {
            var result = await _service.CreateAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }
    }

}
