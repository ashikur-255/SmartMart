using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.StockAdjustmentDtos;
using SmartMart.Application.Interfaces.Return;
using SmartMart.Domain.Entities.Stock;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Return
{
    public class StockAdjustmentService : IStockAdjustmentService
    {
        private readonly AppDbContext _db;
        public StockAdjustmentService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<StockAdjustmentDto>>> GetAllAsync()
        {
            var list = await _db.StockAdjustments
                .Include(a => a.Product)
                .OrderByDescending(a => a.AdjustmentDate)
                .Select(a => new StockAdjustmentDto
                {
                    AdjustmentId = a.AdjustmentId,
                    AdjustmentNo = a.AdjustmentNo,
                    ProductId = a.ProductId,
                    ProductName = a.Product != null ? a.Product.ProductName : "",
                    AdjustmentDate = a.AdjustmentDate,
                    AdjustmentType = a.AdjustmentType,
                    Quantity = a.Quantity,
                    StockAfter = a.StockAfter,
                    ReferenceType = a.ReferenceType,
                    Reason = a.Reason,
                    Note = a.Note
                })
                .ToListAsync();

            return ApiResponse<List<StockAdjustmentDto>>.Ok(list);
        }

        public async Task<ApiResponse<List<StockAdjustmentDto>>> GetByProductIdAsync(int productId)
        {
            var list = await _db.StockAdjustments
                .Include(a => a.Product)
                .Where(a => a.ProductId == productId)
                .OrderByDescending(a => a.AdjustmentDate)
                .Select(a => new StockAdjustmentDto
                {
                    AdjustmentId = a.AdjustmentId,
                    AdjustmentNo = a.AdjustmentNo,
                    ProductId = a.ProductId,
                    ProductName = a.Product != null ? a.Product.ProductName : "",
                    AdjustmentDate = a.AdjustmentDate,
                    AdjustmentType = a.AdjustmentType,
                    Quantity = a.Quantity,
                    StockAfter = a.StockAfter,
                    ReferenceType = a.ReferenceType,
                    Reason = a.Reason,
                    Note = a.Note
                })
                .ToListAsync();

            return ApiResponse<List<StockAdjustmentDto>>.Ok(list);
        }

        // ════════════════════════════════════════════════
        //  MANUAL ADJUSTMENT — Damage, Loss, Found, Correction
        //
        //  Damage/Loss → Stock কমবে
        //  Found/OpeningStock → Stock বাড়বে
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<StockAdjustmentDto>> CreateAsync(CreateStockAdjustmentDto dto)
        {
            var product = await _db.Products.FindAsync(dto.ProductId);
            if (product == null) return ApiResponse<StockAdjustmentDto>.Fail("Product not found.");

            if (dto.Quantity <= 0)
                return ApiResponse<StockAdjustmentDto>.Fail("Quantity must be greater than 0.");

            // Damage/Loss হলে stock কমে, Found/Opening হলে stock বাড়ে
            var isDecrease = dto.AdjustmentType == AdjustmentType.Damage || dto.AdjustmentType == AdjustmentType.Loss;
            var signedQty = isDecrease ? -dto.Quantity : dto.Quantity;

            if (isDecrease && product.CurrentStockQty < dto.Quantity)
                return ApiResponse<StockAdjustmentDto>.Fail(
                    $"Insufficient stock. Current stock: {product.CurrentStockQty}");

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                product.CurrentStockQty += signedQty;

                // Damage/Loss হলে FIFO অনুযায়ী batch থেকেও কমানো (সবচেয়ে পুরনো batch থেকে আগে)
                if (isDecrease)
                {
                    var remainingToDeduct = dto.Quantity;
                    var batches = await _db.ProductBatches
                        .Where(b => b.ProductId == dto.ProductId && b.RemainingQty > 0)
                        .OrderBy(b => b.ExpiryDate ?? DateTime.MaxValue)
                        .ThenBy(b => b.CreatedAt)
                        .ToListAsync();

                    foreach (var batch in batches)
                    {
                        if (remainingToDeduct <= 0) break;
                        var deductQty = Math.Min(batch.RemainingQty, remainingToDeduct);
                        batch.RemainingQty -= deductQty;
                        remainingToDeduct -= deductQty;
                    }
                }

                var adjustment = new StockAdjustment
                {
                    ProductId = dto.ProductId,
                    AdjustmentNo = await GenerateAdjustmentNoAsync(),
                    AdjustmentDate = DateTime.UtcNow,
                    AdjustmentType = dto.AdjustmentType,
                    Quantity = signedQty,
                    StockAfter = product.CurrentStockQty,
                    ReferenceType = "Manual",
                    ReferenceId = null,
                    Reason = dto.Reason,
                    Note = dto.Note
                };
                _db.StockAdjustments.Add(adjustment);

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return ApiResponse<StockAdjustmentDto>.Ok(MapToDto(adjustment, product.ProductName), "Stock adjustment completed successfully.");
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<StockAdjustmentDto>.Fail("Failed to complete stock adjustment.");
            }
        }

        // ════════════════════════════════════════════════
        //  HELPERS
        // ════════════════════════════════════════════════
        private async Task<string> GenerateAdjustmentNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.StockAdjustments.CountAsync(a => a.AdjustmentNo.Contains(today));
            return $"ADJ-{today}-{(countToday + 1):D4}";
        }

        private static StockAdjustmentDto MapToDto(StockAdjustment a, string? productName = null) => new()
        {
            AdjustmentId = a.AdjustmentId,
            AdjustmentNo = a.AdjustmentNo,
            ProductId = a.ProductId,
            ProductName = productName ?? a.Product?.ProductName ?? "",
            AdjustmentDate = a.AdjustmentDate,
            AdjustmentType = a.AdjustmentType,
            Quantity = a.Quantity,
            StockAfter = a.StockAfter,
            ReferenceType = a.ReferenceType,
            Reason = a.Reason,
            Note = a.Note
        };
    }
}
