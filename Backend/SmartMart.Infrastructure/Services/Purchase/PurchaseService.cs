using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Purchase;
using SmartMart.Application.Interfaces.Purchase;
using SmartMart.Domain.Entities.Product;
using SmartMart.Domain.Entities.Purchase;
using SmartMart.Domain.Entities.Stock;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Purchase
{
    public class PurchaseService : IPurchaseService
    {
        private readonly AppDbContext _db;
        public PurchaseService(AppDbContext db) => _db = db;

        // ════════════════════════════════════════════════
        //  GET ALL
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<PurchaseListDto>>> GetAllAsync()
        {
            var list = await _db.Purchases
                .Include(p => p.Supplier)
                .OrderByDescending(p => p.PurchaseDate)
                .Select(p => new PurchaseListDto
                {
                    PurchaseId = p.PurchaseId,
                    PurchaseNo = p.PurchaseNo,
                    SupplierName = p.Supplier.SupplierName,
                    PurchaseDate = p.PurchaseDate,
                    GrandTotal = p.GrandTotal,
                    DueAmount = p.DueAmount,
                    Status = p.Status
                })
                .ToListAsync();

            return ApiResponse<List<PurchaseListDto>>.Ok(list);
        }

        // ════════════════════════════════════════════════
        //  GET BY ID
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<PurchaseDto>> GetByIdAsync(int id)
        {
            var p = await _db.Purchases
                .Include(p => p.Supplier)
                .Include(p => p.PurchaseDetails).ThenInclude(d => d.Product)
                .FirstOrDefaultAsync(x => x.PurchaseId == id);

            if (p == null) return ApiResponse<PurchaseDto>.Fail("ক্রয় তথ্য পাওয়া যায়নি।");

            // প্রতিটা PurchaseDetail এর সাথে যুক্ত batch খুঁজে আনছি (BatchNo দেখানোর জন্য)
            var batchMap = await _db.ProductBatches
                .Where(b => b.PurchaseDetailId != null &&
                       p.PurchaseDetails.Select(d => d.PurchaseDetailId).Contains(b.PurchaseDetailId!.Value))
                .ToDictionaryAsync(b => b.PurchaseDetailId!.Value, b => b.BatchNo);

            return ApiResponse<PurchaseDto>.Ok(new PurchaseDto
            {
                PurchaseId = p.PurchaseId,
                PurchaseNo = p.PurchaseNo,
                SupplierId = p.SupplierId,
                SupplierName = p.Supplier.SupplierName,
                PurchaseDate = p.PurchaseDate,
                SubTotal = p.SubTotal,
                DiscountAmount = p.DiscountAmount,
                GrandTotal = p.GrandTotal,
                PaidAmount = p.PaidAmount,
                DueAmount = p.DueAmount,
                Status = p.Status,
                Items = p.PurchaseDetails.Select(d => new PurchaseItemDto
                {
                    ProductId = d.ProductId,
                    ProductName = d.Product.ProductName,
                    Quantity = d.Quantity,
                    UnitCost = d.UnitCost,
                    LineTotal = d.LineTotal,
                    BatchNo = batchMap.GetValueOrDefault(d.PurchaseDetailId)
                }).ToList()
            });
        }

        // ════════════════════════════════════════════════
        //  CREATE — সবচেয়ে গুরুত্বপূর্ণ মেথড
        //
        //  ধাপ:
        //  1. Purchase header তৈরি
        //  2. প্রতিটা item এর জন্য PurchaseDetail তৈরি
        //  3. প্রতিটা item এর জন্য নতুন ProductBatch তৈরি (FIFO এর ভিত্তি)
        //  4. Product.CurrentStockQty বৃদ্ধি
        //  5. StockAdjustment এ log করা (audit trail)
        //  6. Supplier.CurrentDue আপডেট (যদি Due থাকে)
        //
        //  পুরো কাজ এক Transaction এ হবে — মাঝপথে error হলে সব rollback হয়ে যাবে।
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<PurchaseDto>> CreateAsync(CreatePurchaseDto dto)
        {
            if (dto.Items == null || dto.Items.Count == 0)
                return ApiResponse<PurchaseDto>.Fail("কমপক্ষে একটি পণ্য যোগ করুন।");

            var supplier = await _db.Suppliers.FindAsync(dto.SupplierId);
            if (supplier == null)
                return ApiResponse<PurchaseDto>.Fail("সরবরাহকারী পাওয়া যায়নি।");

            // সব Product একসাথে লোড করে নিচ্ছি (N+1 query এড়াতে)
            var productIds = dto.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await _db.Products
                .Where(p => productIds.Contains(p.ProductId))
                .ToDictionaryAsync(p => p.ProductId);

            foreach (var item in dto.Items)
            {
                if (!products.ContainsKey(item.ProductId))
                    return ApiResponse<PurchaseDto>.Fail($"ProductId {item.ProductId} পাওয়া যায়নি।");

                if (item.Quantity <= 0)
                    return ApiResponse<PurchaseDto>.Fail("পরিমাণ অবশ্যই ০ এর বেশি হতে হবে।");

                var product = products[item.ProductId];
                if (product.HasExpiry && item.ExpiryDate == null)
                    return ApiResponse<PurchaseDto>.Fail($"'{product.ProductName}' পণ্যের মেয়াদ উত্তীর্ণের তারিখ আবশ্যক।");
            }

            // ── Transaction শুরু ──────────────────────────
            using IDbContextTransaction transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                var subTotal = dto.Items.Sum(i => i.Quantity * i.UnitCost);
                var grandTotal = subTotal - dto.DiscountAmount;
                var paidAmount = Math.Min(dto.PaidAmount, grandTotal);   // বেশি Paid করা যাবে না
                var dueAmount = grandTotal - paidAmount;

                var purchase = new Domain.Entities.Purchase.Purchase
                {
                    SupplierId = dto.SupplierId,
                    PurchaseNo = await GeneratePurchaseNoAsync(),
                    PurchaseDate = DateTime.UtcNow,
                    SubTotal = subTotal,
                    DiscountAmount = dto.DiscountAmount,
                    GrandTotal = grandTotal,
                    PaidAmount = paidAmount,
                    DueAmount = dueAmount,
                    Status = PurchaseStatus.Received   // সরাসরি Received ধরছি (Stock তখনই বাড়বে)
                };

                _db.Purchases.Add(purchase);
                await _db.SaveChangesAsync();   // PurchaseId পেতে আগে save

                foreach (var item in dto.Items)
                {
                    var product = products[item.ProductId];

                    // ── PurchaseDetail তৈরি ──────────────
                    var detail = new PurchaseDetail
                    {
                        PurchaseId = purchase.PurchaseId,
                        ProductId = item.ProductId,
                        Quantity = item.Quantity,
                        UnitCost = item.UnitCost,
                        LineTotal = item.Quantity * item.UnitCost
                    };
                    _db.PurchaseDetails.Add(detail);
                    await _db.SaveChangesAsync();   // PurchaseDetailId পেতে আগে save

                    // ── নতুন FIFO Batch তৈরি ─────────────
                    var batch = new ProductBatch
                    {
                        ProductId = item.ProductId,
                        PurchaseDetailId = detail.PurchaseDetailId,
                        BatchNo = await GenerateBatchNoAsync(),
                        ManufactureDate = item.ManufactureDate,
                        ExpiryDate = item.ExpiryDate,
                        CostPrice = item.UnitCost,
                        InitialQty = item.Quantity,
                        RemainingQty = item.Quantity   // ✅ শুরুতে পুরো quantity remaining
                    };
                    _db.ProductBatches.Add(batch);

                    // ── Product Stock বৃদ্ধি ──────────────
                    product.CurrentStockQty += item.Quantity;

                    // ── গড় কেনার দাম (Weighted Average Cost) আপডেট ──
                    // (পরবর্তী purchase এ আগের ও নতুন cost মিলিয়ে average রাখা ভালো প্র্যাকটিস)
                    product.CostPrice = item.UnitCost;

                    await _db.SaveChangesAsync();   // batch.BatchId পেতে save

                    // ── StockAdjustment এ Audit Log রাখা ──
                    var stockAdj = new StockAdjustment
                    {
                        ProductId = item.ProductId,
                        AdjustmentNo = await GenerateAdjustmentNoAsync(),
                        AdjustmentDate = DateTime.UtcNow,
                        AdjustmentType = AdjustmentType.OpeningStock,  // Purchase IN movement
                        Quantity = item.Quantity,                // (+) বাড়া
                        StockAfter = product.CurrentStockQty,
                        ReferenceType = "Purchase",
                        ReferenceId = purchase.PurchaseId,
                        Reason = "Purchase Stock In",
                        Note = $"Batch: {batch.BatchNo}"
                    };
                    _db.StockAdjustments.Add(stockAdj);
                }

                // ── Supplier Due আপডেট ────────────────────
                supplier.CurrentDue += dueAmount;

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();   // ✅ সব ঠিক থাকলে commit

                return await GetByIdAsync(purchase.PurchaseId);
            }
            catch (Exception)
            {
                await transaction.RollbackAsync();   // ❌ কোথাও সমস্যা হলে সব বাতিল
                return ApiResponse<PurchaseDto>.Fail("ক্রয় সম্পন্ন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
            }
        }

        // ════════════════════════════════════════════════
        //  SUPPLIER কে DUE PAYMENT দেওয়া
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> PaySupplierDueAsync(SupplierPaymentDto dto)
        {
            var supplier = await _db.Suppliers.FindAsync(dto.SupplierId);
            if (supplier == null) return ApiResponse<bool>.Fail("সরবরাহকারী পাওয়া যায়নি।");

            if (dto.Amount <= 0) return ApiResponse<bool>.Fail("পরিমাণ অবশ্যই ০ এর বেশি হতে হবে।");
            if (dto.Amount > supplier.CurrentDue) return ApiResponse<bool>.Fail("বাকির পরিমাণের চেয়ে বেশি দেওয়া যাবে না।");

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                supplier.CurrentDue -= dto.Amount;

                // নির্দিষ্ট Purchase এর বিপরীতে দিলে সেই Purchase ও আপডেট হবে
                if (dto.PurchaseId.HasValue)
                {
                    var purchase = await _db.Purchases.FindAsync(dto.PurchaseId.Value);
                    if (purchase != null)
                    {
                        purchase.PaidAmount += dto.Amount;
                        purchase.DueAmount -= dto.Amount;
                        if (purchase.DueAmount < 0) purchase.DueAmount = 0;
                    }
                }

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return ApiResponse<bool>.Ok(true, "পেমেন্ট সফলভাবে সম্পন্ন হয়েছে।");
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<bool>.Fail("পেমেন্ট সম্পন্ন করতে সমস্যা হয়েছে।");
            }
        }

        // ════════════════════════════════════════════════
        //  HELPER: Unique Number Generators
        // ════════════════════════════════════════════════
        private async Task<string> GeneratePurchaseNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.Purchases.CountAsync(p => p.PurchaseNo.Contains(today));
            return $"PUR-{today}-{(countToday + 1):D4}";
        }

        private async Task<string> GenerateBatchNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.ProductBatches.CountAsync(b => b.BatchNo.Contains(today));
            return $"BATCH-{today}-{(countToday + 1):D4}";
        }

        private async Task<string> GenerateAdjustmentNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.StockAdjustments.CountAsync(a => a.AdjustmentNo.Contains(today));
            return $"ADJ-{today}-{(countToday + 1):D4}";
        }
    }
}
