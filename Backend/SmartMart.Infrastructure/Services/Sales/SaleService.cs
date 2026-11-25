using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Sales;
using SmartMart.Application.Interfaces.Sales;
using SmartMart.Domain.Entities.Sales;
using SmartMart.Domain.Entities.Stock;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Infrastructure.Services.Sales
{
    public class SaleService : ISaleService
    {
        private readonly AppDbContext _db;
        public SaleService(AppDbContext db) => _db = db;

        // ════════════════════════════════════════════════
        //  GET ALL
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<SaleListDto>>> GetAllAsync()
        {
            var list = await _db.Sales
                .Include(s => s.Customer)
                .OrderByDescending(s => s.SaleDate)
                .Select(s => new SaleListDto
                {
                    SaleId = s.SaleId,
                    InvoiceNo = s.InvoiceNo,
                    CustomerName = s.Customer != null ? s.Customer.CustomerName : "Walk-in Customer",
                    SaleDate = s.SaleDate,
                    GrandTotal = s.GrandTotal,
                    PaidAmount = s.PaidAmount,
                    DueAmount = s.DueAmount,
                    SaleStatus = s.SaleStatus
                })
                .ToListAsync();

            return ApiResponse<List<SaleListDto>>.Ok(list);
        }

        // ════════════════════════════════════════════════
        //  GET BY ID
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<SaleDto>> GetByIdAsync(int id)
        {
            var s = await _db.Sales
                .Include(s => s.Customer)
                .Include(s => s.SaleDetails).ThenInclude(d => d.Product)
                .Include(s => s.SalePayments)
                .FirstOrDefaultAsync(x => x.SaleId == id);

            if (s == null) return ApiResponse<SaleDto>.Fail("বিক্রয় তথ্য পাওয়া যায়নি।");

            return ApiResponse<SaleDto>.Ok(MapToDto(s));
        }

        // ════════════════════════════════════════════════
        //  CREATE SALE — POS এর সবচেয়ে গুরুত্বপূর্ণ মেথড
        //
        //  ধাপ:
        //  1. Stock যথেষ্ট আছে কিনা চেক
        //  2. Sale header তৈরি
        //  3. প্রতিটা item এর জন্য FIFO অনুযায়ী Batch থেকে deduct করা
        //     (এক item একাধিক batch থেকে কাটতে পারে যদি একটায় না কুলায়)
        //  4. SaleDetail তৈরি (প্রতিটা batch deduction এর জন্য আলাদা row, যাতে profit সঠিক হয়)
        //  5. Product.CurrentStockQty কমানো
        //  6. StockAdjustment এ log করা
        //  7. SalePayment তৈরি (Split payment support)
        //  8. Customer.CurrentDue আপডেট (Credit sale হলে)
        //
        //  সব এক Transaction এ — কোথাও সমস্যা হলে সব Rollback।
        // ════════════════════════════════════════════════

        // ✅ Implement PayDueAsync
        public async Task<ApiResponse<bool>> PayDueAsync(PaySaleDueDto dto)
        {
            if (dto.Amount <= 0)
                return ApiResponse<bool>.Fail("Payment amount must be greater than 0.");

            var sale = await _db.Sales
                .Include(s => s.Customer)
                .FirstOrDefaultAsync(s => s.SaleId == dto.SaleId);

            if (sale == null)
                return ApiResponse<bool>.Fail("Sale not found.");

            if (sale.SaleStatus == SaleStatus.Cancelled)
                return ApiResponse<bool>.Fail("This sale has been cancelled.");

            if (sale.DueAmount <= 0)
                return ApiResponse<bool>.Fail("No due amount to pay.");

            if (dto.Amount > sale.DueAmount)
                return ApiResponse<bool>.Fail("Amount cannot exceed due amount.");

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                // Update sale payment
                sale.PaidAmount += dto.Amount;
                sale.DueAmount -= dto.Amount;
                if (sale.DueAmount < 0) sale.DueAmount = 0;

                // Update customer due
                if (sale.CustomerId.HasValue && sale.Customer != null)
                {
                    sale.Customer.CurrentDue -= dto.Amount;
                    if (sale.Customer.CurrentDue < 0) sale.Customer.CurrentDue = 0;
                }

                // Add payment record
                _db.SalePayments.Add(new SalePayment
                {
                    SaleId = sale.SaleId,
                    PaymentMethod = dto.PaymentMethod,
                    Amount = dto.Amount,
                    TransactionRef = null
                });

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return ApiResponse<bool>.Ok(true, "Due payment completed successfully.");
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return ApiResponse<bool>.Fail($"Payment failed: {ex.Message}");
            }
        }



        public async Task<ApiResponse<SaleDto>> CreateAsync(CreateSaleDto dto, int cashierId)
        {
            if (dto.Items == null || dto.Items.Count == 0)
                return ApiResponse<SaleDto>.Fail("কমপক্ষে একটি পণ্য যোগ করুন।");

            var productIds = dto.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await _db.Products
                .Where(p => productIds.Contains(p.ProductId))
                .ToDictionaryAsync(p => p.ProductId);

            // ── ধাপ ১: Stock যথেষ্ট আছে কিনা যাচাই ──────
            foreach (var item in dto.Items)
            {
                if (!products.ContainsKey(item.ProductId))
                    return ApiResponse<SaleDto>.Fail($"ProductId {item.ProductId} পাওয়া যায়নি।");

                var product = products[item.ProductId];

                if (item.Quantity <= 0)
                    return ApiResponse<SaleDto>.Fail("পরিমাণ অবশ্যই ০ এর বেশি হতে হবে।");

                if (product.CurrentStockQty < item.Quantity)
                    return ApiResponse<SaleDto>.Fail("স্টক যথেষ্ট নেই।");                //product.CurrentStockQty -= item.Quantity;
            }

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                // ── ধাপ ২: Sale Header তৈরি (amounts পরে আপডেট হবে) ──
                var sale = new Sale
                {
                    CustomerId = dto.CustomerId,
                    InvoiceNo = await GenerateInvoiceNoAsync(),
                    SaleDate = DateTime.UtcNow,
                    DiscountAmount = dto.DiscountAmount,
                    SaleStatus = SaleStatus.Completed
                };
                _db.Sales.Add(sale);
                await _db.SaveChangesAsync();   // SaleId পেতে save

                decimal subTotal = 0;

                // ── ধাপ ৩-৬: প্রতিটা Item এর জন্য FIFO Deduction ──
                foreach (var item in dto.Items)
                {
                    var product = products[item.ProductId];
                    var unitPrice = item.UnitPrice ?? product.SellingPrice;

                    // FIFO: ExpiryDate (যেটার মেয়াদ আগে শেষ হবে) তারপর CreatedAt (পুরনো batch আগে)
                    var availableBatches = await _db.ProductBatches
                        .Where(b => b.ProductId == item.ProductId && b.RemainingQty > 0)
                        .OrderBy(b => b.ExpiryDate ?? DateTime.MaxValue)
                        .ThenBy(b => b.CreatedAt)
                        .ToListAsync();

                    var remainingToDeduct = item.Quantity;

                    foreach (var batch in availableBatches)
                    {
                        if (remainingToDeduct <= 0) break;

                        // এই batch থেকে কতটুকু কাটবো
                        var deductQty = Math.Min(batch.RemainingQty, remainingToDeduct);

                        // ── Batch আপডেট ──
                        batch.RemainingQty -= deductQty;

                        // ── SaleDetail তৈরি (প্রতিটা batch deduction এর জন্য আলাদা row) ──
                        // এতে প্রতিটা sale line এর সঠিক UnitCost (সেই batch থেকে) থাকবে — profit accurate হবে
                        var lineDiscount = item.Discount * deductQty / item.Quantity;  // ছাড় proportionally ভাগ
                        var lineTotal = (unitPrice * deductQty) - lineDiscount;

                        var saleDetail = new SaleDetail
                        {
                            SaleId = sale.SaleId,
                            ProductId = item.ProductId,
                            BatchId = batch.BatchId,
                            Quantity = deductQty,
                            UnitPrice = unitPrice,
                            UnitCost = batch.CostPrice,      // ✅ এই batch এর কেনার দাম — profit হিসাবের জন্য
                            Discount = lineDiscount,
                            LineTotal = lineTotal
                        };
                        _db.SaleDetails.Add(saleDetail);

                        subTotal += lineTotal;
                        remainingToDeduct -= deductQty;
                    }

                    if (remainingToDeduct > 0)
                    {
                        var fallbackQty = remainingToDeduct;
                        if (product.CurrentStockQty < fallbackQty)
                            throw new InvalidOperationException($"'{product.ProductName}' এর স্টক যথেষ্ট নেই।");

                        var lineDiscount = item.Discount * fallbackQty / item.Quantity;
                        var lineTotal = (unitPrice * fallbackQty) - lineDiscount;

                        _db.SaleDetails.Add(new SaleDetail
                        {
                            SaleId = sale.SaleId,
                            ProductId = item.ProductId,
                            BatchId = null,
                            Quantity = fallbackQty,
                            UnitPrice = unitPrice,
                            UnitCost = product.CostPrice,
                            Discount = lineDiscount,
                            LineTotal = lineTotal
                        });

                        subTotal += lineTotal;
                    }

                    // ── Product Stock কমানো ──────────────
                    product.CurrentStockQty -= item.Quantity;
                    await _db.SaveChangesAsync();

                    // ── StockAdjustment Audit Log ─────────
                    var stockAdj = new StockAdjustment
                    {
                        ProductId = item.ProductId,
                        AdjustmentNo = await GenerateAdjustmentNoAsync(),
                        AdjustmentDate = DateTime.UtcNow,
                        AdjustmentType = AdjustmentType.Correction,  // Sale OUT movement (general adjustment হিসেবে)
                        Quantity = -item.Quantity,              // (-) কমা বোঝাতে negative
                        StockAfter = product.CurrentStockQty,
                        ReferenceType = "Sale",
                        ReferenceId = sale.SaleId,
                        Reason = "POS Sale",
                        Note = $"Invoice: {sale.InvoiceNo}"
                    };
                    _db.StockAdjustments.Add(stockAdj);
                }

                // ── ধাপ ৭: Payment যোগ করা (Split Payment) ──
                var totalPaid = dto.Payments.Sum(p => p.Amount);
                foreach (var payment in dto.Payments)
                {
                    _db.SalePayments.Add(new SalePayment
                    {
                        SaleId = sale.SaleId,
                        PaymentMethod = payment.PaymentMethod,
                        Amount = payment.Amount,
                        TransactionRef = payment.TransactionRef
                    });
                }

                // ── Sale Header এর মূল্য হিসাব ফাইনাল করা ──
                var grandTotal = subTotal - dto.DiscountAmount;
                var dueAmount = grandTotal - totalPaid;

                sale.SubTotal = subTotal;
                sale.GrandTotal = grandTotal;
                sale.PaidAmount = totalPaid;
                sale.DueAmount = dueAmount > 0 ? dueAmount : 0;

                // ── ধাপ ৮: Customer Due আপডেট (বাকিতে বিক্রি হলে) ──
                if (dto.CustomerId.HasValue && dueAmount > 0)
                {
                    var customer = await _db.Customers.FindAsync(dto.CustomerId.Value);
                    if (customer == null)
                    {
                        await transaction.RollbackAsync();
                        return ApiResponse<SaleDto>.Fail("গ্রাহক পাওয়া যায়নি।");
                    }
                    customer.CurrentDue += dueAmount;
                }
                else if (!dto.CustomerId.HasValue && dueAmount > 0)
                {
                    await transaction.RollbackAsync();
                    return ApiResponse<SaleDto>.Fail("Walk-in গ্রাহকের ক্ষেত্রে বাকি রাখা যাবে না। গ্রাহক নির্বাচন করুন অথবা পুরো টাকা নিন।");
                }

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return await GetByIdAsync(sale.SaleId);
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return ApiResponse<SaleDto>.Fail($"বিক্রয় সম্পন্ন করতে সমস্যা হয়েছে। {ex.Message}");
            }
        }

        // ════════════════════════════════════════════════
        //  CANCEL SALE — Stock ফেরত দেওয়া (Batch এ ফেরত)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> CancelAsync(int saleId)
        {
            var sale = await _db.Sales
                .Include(s => s.SaleDetails)
                .Include(s => s.Customer)
                .FirstOrDefaultAsync(s => s.SaleId == saleId);

            if (sale == null) return ApiResponse<bool>.Fail("বিক্রয় তথ্য পাওয়া যায়নি।");
            if (sale.SaleStatus == SaleStatus.Cancelled)
                return ApiResponse<bool>.Fail("এই বিক্রয় আগেই বাতিল করা হয়েছে।");

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                foreach (var detail in sale.SaleDetails)
                {
                    // ── Batch এ stock ফেরত ──
                    if (detail.BatchId.HasValue)
                    {
                        var batch = await _db.ProductBatches.FindAsync(detail.BatchId.Value);
                        if (batch != null) batch.RemainingQty += detail.Quantity;
                    }

                    // ── Product stock বৃদ্ধি ──
                    var product = await _db.Products.FindAsync(detail.ProductId);
                    if (product != null)
                    {
                        product.CurrentStockQty += detail.Quantity;

                        _db.StockAdjustments.Add(new StockAdjustment
                        {
                            ProductId = detail.ProductId,
                            AdjustmentNo = await GenerateAdjustmentNoAsync(),
                            AdjustmentDate = DateTime.UtcNow,
                            AdjustmentType = AdjustmentType.Correction,
                            Quantity = detail.Quantity,   // (+) ফেরত
                            StockAfter = product.CurrentStockQty,
                            ReferenceType = "SaleCancel",
                            ReferenceId = sale.SaleId,
                            Reason = "Sale Cancelled - Stock Reverted",
                            Note = $"Invoice: {sale.InvoiceNo}"
                        });
                    }
                }

                // ── Customer Due কমানো (যদি বাকি ছিল) ──
                if (sale.CustomerId.HasValue && sale.DueAmount > 0)
                {
                    var customer = await _db.Customers.FindAsync(sale.CustomerId.Value);
                    if (customer != null)
                    {
                        customer.CurrentDue -= sale.DueAmount;
                        if (customer.CurrentDue < 0) customer.CurrentDue = 0;
                    }
                }

                sale.SaleStatus = SaleStatus.Cancelled;

                await _db.SaveChangesAsync();
                await transaction.CommitAsync();

                return ApiResponse<bool>.Ok(true, "বিক্রয় বাতিল করা হয়েছে এবং স্টক ফেরত দেওয়া হয়েছে।");
            }
            catch
            {
                await transaction.RollbackAsync();
                return ApiResponse<bool>.Fail("বিক্রয় বাতিল করতে সমস্যা হয়েছে।");
            }
        }

        // ════════════════════════════════════════════════
        //  HELPER: Invoice Number Generator
        // ════════════════════════════════════════════════
        private async Task<string> GenerateInvoiceNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.Sales.CountAsync(s => s.InvoiceNo.Contains(today));
            return $"INV-{today}-{(countToday + 1):D4}";
        }

        private async Task<string> GenerateAdjustmentNoAsync()
        {
            var today = DateTime.UtcNow.ToString("yyyyMMdd");
            var countToday = await _db.StockAdjustments.CountAsync(a => a.AdjustmentNo.Contains(today));
            return $"ADJ-{today}-{(countToday + 1):D4}";
        }

        // ════════════════════════════════════════════════
        //  HELPER: Entity → DTO mapping
        // ════════════════════════════════════════════════
        private static SaleDto MapToDto(Sale s) => new()
        {
            SaleId = s.SaleId,
            InvoiceNo = s.InvoiceNo,
            CustomerId = s.CustomerId,
            CustomerName = s.Customer?.CustomerName ?? "Walk-in Customer",
            SaleDate = s.SaleDate,
            SubTotal = s.SubTotal,
            DiscountAmount = s.DiscountAmount,
            GrandTotal = s.GrandTotal,
            PaidAmount = s.PaidAmount,
            DueAmount = s.DueAmount,
            SaleStatus = s.SaleStatus,
            Items = s.SaleDetails.Select(d => new SaleItemDto
            {
                ProductId = d.ProductId,
                ProductName = d.Product.ProductName,
                Quantity = d.Quantity,
                UnitPrice = d.UnitPrice,
                UnitCost = d.UnitCost,
                Discount = d.Discount,
                LineTotal = d.LineTotal
            }).ToList(),
            Payments = s.SalePayments.Select(p => new SalePaymentDto
            {
                PaymentMethod = p.PaymentMethod,
                Amount = p.Amount,
                TransactionRef = p.TransactionRef
            }).ToList()
        };
    }

}
