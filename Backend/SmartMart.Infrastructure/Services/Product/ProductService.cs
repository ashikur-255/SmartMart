using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Product;
using SmartMart.Application.Interfaces.Product;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Infrastructure.Services.Product
{
    public class ProductService : IProductService
    {
        private readonly AppDbContext _db;
        public ProductService(AppDbContext db) => _db = db;

        // ════════════════════════════════════════════════
        //  GET ALL (Admin panel এ list দেখানোর জন্য)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<ProductDto>>> GetAllAsync()
        {
            var list = await _db.Products
                .Include(p => p.Category)
                .Include(p => p.Brand)
                .Include(p => p.UOM)
                .Include(p => p.Supplier)
                .Select(p => MapToDto(p))
                .ToListAsync();

            return ApiResponse<List<ProductDto>>.Ok(list);
        }

        public async Task<ApiResponse<ProductDto>> GetByIdAsync(int id)
        {
            var p = await _db.Products
                .Include(p => p.Category).Include(p => p.Brand)
                .Include(p => p.UOM).Include(p => p.Supplier)
                .FirstOrDefaultAsync(x => x.ProductId == id);

            if (p == null) return ApiResponse<ProductDto>.Fail("Product not found.");

            return ApiResponse<ProductDto>.Ok(MapToDto(p));
        }

        // ════════════════════════════════════════════════
        //  GET BY BARCODE — POS এ scan করলে এটা call হবে
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ProductSearchDto>> GetByBarcodeAsync(string barcode)
        {
            var p = await _db.Products
                .Include(p => p.UOM)
                .FirstOrDefaultAsync(x => x.Barcode == barcode && x.IsActive);

            if (p == null)
                return ApiResponse<ProductSearchDto>.Fail("No product found with this barcode.");

            if (p.CurrentStockQty <= 0)
                return ApiResponse<ProductSearchDto>.Fail($"'{p.ProductName}' is out of stock.");

            return ApiResponse<ProductSearchDto>.Ok(new ProductSearchDto
            {
                ProductId = p.ProductId,
                ProductName = p.ProductName,
                Barcode = p.Barcode,
                SellingPrice = p.SellingPrice,
                CurrentStockQty = p.CurrentStockQty,
                UOMShortName = p.UOM.ShortName,
                HasExpiry = p.HasExpiry
            });
        }

        // ════════════════════════════════════════════════
        //  SEARCH — POS এ নাম/SKU দিয়ে খোঁজার জন্য
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<ProductSearchDto>>> SearchAsync(string keyword)
        {
            var list = await _db.Products
                .Include(p => p.UOM)
                .Where(p => p.IsActive &&
                       (p.ProductName.Contains(keyword) ||
                        (p.SKU != null && p.SKU.Contains(keyword)) ||
                        (p.Barcode != null && p.Barcode.Contains(keyword))))
                .Take(20)   // POS এ বেশি result দরকার নেই, fast থাকতে হবে
                .Select(p => new ProductSearchDto
                {
                    ProductId = p.ProductId,
                    ProductName = p.ProductName,
                    Barcode = p.Barcode,
                    SellingPrice = p.SellingPrice,
                    CurrentStockQty = p.CurrentStockQty,
                    UOMShortName = p.UOM.ShortName,
                    HasExpiry = p.HasExpiry
                })
                .ToListAsync();

            return ApiResponse<List<ProductSearchDto>>.Ok(list);
        }

        // ════════════════════════════════════════════════
        //  LOW STOCK ALERT
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<ProductDto>>> GetLowStockAsync()
        {
            var list = await _db.Products
                .Include(p => p.Category).Include(p => p.Brand)
                .Include(p => p.UOM).Include(p => p.Supplier)
                .Where(p => p.IsActive && p.CurrentStockQty <= p.ReorderLevel)
                .Select(p => MapToDto(p))
                .ToListAsync();

            return ApiResponse<List<ProductDto>>.Ok(list);
        }

        // ════════════════════════════════════════════════
        //  CREATE
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ProductDto>> CreateAsync(CreateProductDto dto)
        {
            // Barcode Auto Generate
            var barcode = string.IsNullOrWhiteSpace(dto.Barcode)
                ? await GenerateBarcodeAsync()
                : dto.Barcode.Trim();

            // Barcode Duplicate Check
            if (await _db.Products.AnyAsync(p => p.Barcode == barcode))
                return ApiResponse<ProductDto>.Fail("This barcode is already in use.");

            // SKU Empty হলে NULL করুন
            var sku = string.IsNullOrWhiteSpace(dto.SKU)
                ? null
                : dto.SKU.Trim();

            // SKU Duplicate Check
            if (!string.IsNullOrWhiteSpace(sku))
            {
                bool skuExists = await _db.Products
                    .AnyAsync(p => p.SKU == sku);

                if (skuExists)
                    return ApiResponse<ProductDto>.Fail("This SKU is already in use.");
            }

            var product = new Domain.Entities.Product.Product
            {
                CategoryId = dto.CategoryId,
                BrandId = dto.BrandId,
                UOMId = dto.UOMId,
                SupplierId = dto.SupplierId,
                ProductName = dto.ProductName.Trim(),

                Barcode = barcode,
                SKU = sku,

                CostPrice = dto.CostPrice,
                SellingPrice = dto.SellingPrice,
                WholesalePrice = dto.WholesalePrice,
                MRP = dto.MRP,

                CurrentStockQty = dto.CurrentStockQty,
                ReorderLevel = dto.ReorderLevel,

                ImageUrl = dto.ImageUrl,
                HasExpiry = dto.HasExpiry,
                IsActive = true
            };

            _db.Products.Add(product);
            await _db.SaveChangesAsync();

            return await GetByIdAsync(product.ProductId);
        }

        // ════════════════════════════════════════════════
        //  UPDATE
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<ProductDto>> UpdateAsync(int id, UpdateProductDto dto)
        {
            var product = await _db.Products.FindAsync(id);

            if (product == null)
                return ApiResponse<ProductDto>.Fail("Product not found.");

            // Barcode Duplicate Check
            if (!string.IsNullOrWhiteSpace(dto.Barcode))
            {
                dto.Barcode = dto.Barcode.Trim();

                bool barcodeExists = await _db.Products
                    .AnyAsync(p => p.Barcode == dto.Barcode && p.ProductId != id);

                if (barcodeExists)
                    return ApiResponse<ProductDto>.Fail("This barcode is already in use.");
            }

            // SKU Empty হলে NULL
            var sku = string.IsNullOrWhiteSpace(dto.SKU)
                ? null
                : dto.SKU.Trim();

            // SKU Duplicate Check
            if (!string.IsNullOrWhiteSpace(sku))
            {
                bool skuExists = await _db.Products
                    .AnyAsync(p => p.SKU == sku && p.ProductId != id);

                if (skuExists)
                    return ApiResponse<ProductDto>.Fail("This SKU is already in use.");
            }

            product.ProductName = dto.ProductName.Trim();

            product.CategoryId = dto.CategoryId;
            product.BrandId = dto.BrandId;
            product.UOMId = dto.UOMId;
            product.SupplierId = dto.SupplierId;

            product.Barcode = string.IsNullOrWhiteSpace(dto.Barcode)
                ? product.Barcode
                : dto.Barcode.Trim();

            product.SKU = sku;

            product.CostPrice = dto.CostPrice;
            product.SellingPrice = dto.SellingPrice;
            product.WholesalePrice = dto.WholesalePrice;
            product.MRP = dto.MRP;

            product.CurrentStockQty = dto.CurrentStockQty;
            product.ReorderLevel = dto.ReorderLevel;

            product.ImageUrl = dto.ImageUrl;
            product.HasExpiry = dto.HasExpiry;
            product.IsActive = dto.IsActive;

            await _db.SaveChangesAsync();

            return await GetByIdAsync(product.ProductId);
        }

        // ════════════════════════════════════════════════
        //  DELETE
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var product = await _db.Products.FindAsync(id);
            if (product == null) return ApiResponse<bool>.Fail("Product not found.");

            var hasSale = await _db.SaleDetails.AnyAsync(s => s.ProductId == id);
            var hasPurchase = await _db.PurchaseDetails.AnyAsync(p => p.ProductId == id);

            if (hasSale || hasPurchase)
                return ApiResponse<bool>.Fail("Cannot delete this product because it has transaction records. Deactivate it first.");

            _db.Products.Remove(product);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "Product deleted successfully.");
        }

        // ════════════════════════════════════════════════
        //  HELPER: Barcode Auto-Generate (EAN-13 style numeric)
        // ════════════════════════════════════════════════
        private async Task<string> GenerateBarcodeAsync()
        {
            string barcode;
            bool exists;
            do
            {
                // 200 দিয়ে শুরু (internal generated বোঝানোর জন্য) + timestamp + random
                barcode = "200" + DateTime.UtcNow.ToString("yyMMddHHmmss") + new Random().Next(10, 99);
                exists = await _db.Products.AnyAsync(p => p.Barcode == barcode);
            } while (exists);

            return barcode;
        }

        // ════════════════════════════════════════════════
        //  HELPER: Entity → DTO mapping
        // ════════════════════════════════════════════════
        private static ProductDto MapToDto(Domain.Entities.Product.Product p) => new()
        {
            ProductId = p.ProductId,
            ProductName = p.ProductName,
            Barcode = p.Barcode,
            SKU = p.SKU,
            CategoryId = p.CategoryId,
            CategoryName = p.Category.CategoryName,
            BrandId = p.BrandId,
            BrandName = p.Brand.BrandName,
            UOMId = p.UOMId,
            UOMName = p.UOM.UOMName,
            SupplierId = p.SupplierId,
            SupplierName = p.Supplier.SupplierName,
            CostPrice = p.CostPrice,
            SellingPrice = p.SellingPrice,
            WholesalePrice = p.WholesalePrice,
            MRP = p.MRP,
            CurrentStockQty = p.CurrentStockQty,
            ReorderLevel = p.ReorderLevel,
            ImageUrl = p.ImageUrl,
            HasExpiry = p.HasExpiry,
            IsActive = p.IsActive
        };
    }
}
