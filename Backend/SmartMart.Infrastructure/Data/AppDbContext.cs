using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using SmartMart.Domain.Entities.Auth;
using SmartMart.Domain.Entities.Expense;
using SmartMart.Domain.Entities.Master;
using SmartMart.Domain.Entities.Product;
using SmartMart.Domain.Entities.Purchase;
using SmartMart.Domain.Entities.Return;
using SmartMart.Domain.Entities.Sales;
using SmartMart.Domain.Entities.Stock;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Infrastructure.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        // ── AUTH ──────────────────────────────────────────────
        public DbSet<ApplicationUser> ApplicationUsers => Set<ApplicationUser>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<UserRole> UserRoles => Set<UserRole>();

        // ── MASTER ────────────────────────────────────────────
        public DbSet<Category> Categories => Set<Category>();
        public DbSet<Brand> Brands => Set<Brand>();
        public DbSet<UOM> UOMs => Set<UOM>();
        public DbSet<Supplier> Suppliers => Set<Supplier>();
        public DbSet<Customer> Customers => Set<Customer>();

        // ── PRODUCT ───────────────────────────────────────────
        public DbSet<Product> Products => Set<Product>();
        public DbSet<ProductBatch> ProductBatches => Set<ProductBatch>();

        // ── PURCHASE ──────────────────────────────────────────
        public DbSet<Purchase> Purchases => Set<Purchase>();
        public DbSet<PurchaseDetail> PurchaseDetails => Set<PurchaseDetail>();
        public DbSet<SupplierPayment> SupplierPayments => Set<SupplierPayment>();
        public DbSet<PurchaseReturn> PurchaseReturns => Set<PurchaseReturn>();
        public DbSet<PurchaseReturnDetail> PurchaseReturnDetails => Set<PurchaseReturnDetail>();
        public DbSet<PurchaseReturnHistory> PurchaseReturnHistories => Set<PurchaseReturnHistory>();

        // ── SALES ─────────────────────────────────────────────
        public DbSet<Sale> Sales => Set<Sale>();
        public DbSet<SaleDetail> SaleDetails => Set<SaleDetail>();
        public DbSet<SalePayment> SalePayments => Set<SalePayment>();

        // ── RETURN ────────────────────────────────────────────
        public DbSet<SaleReturn> SaleReturns => Set<SaleReturn>();
        public DbSet<SaleReturnDetail> SaleReturnDetails => Set<SaleReturnDetail>();

        // ── STOCK ─────────────────────────────────────────────
        public DbSet<StockAdjustment> StockAdjustments => Set<StockAdjustment>();

        // ── EXPENSE ───────────────────────────────────────────
        public DbSet<ExpenseCategory> ExpenseCategories => Set<ExpenseCategory>();
        public DbSet<Expense> Expenses => Set<Expense>();


        protected override void OnModelCreating(ModelBuilder b)
        {
            base.OnModelCreating(b);

            // ══════════════════════════════════════════════════
            //  AUTH MODULE
            // ══════════════════════════════════════════════════
            b.Entity<ApplicationUser>(e =>
            {
                e.HasKey(x => x.UserId);
                e.Property(x => x.UserId).ValueGeneratedOnAdd();
                e.HasIndex(x => x.UserName).IsUnique();
                e.HasIndex(x => x.Email).IsUnique();
            });

            b.Entity<Role>(e =>
            {
                e.HasKey(x => x.RoleId);
                e.HasIndex(x => x.RoleName).IsUnique();
            });

            b.Entity<UserRole>(e =>
            {
                e.HasKey(x => x.UserRoleId);

                e.HasOne(x => x.User)
                 .WithMany(u => u.UserRoles)
                 .HasForeignKey(x => x.UserId)
                 .OnDelete(DeleteBehavior.Cascade);

                e.HasOne(x => x.Role)
                 .WithMany(r => r.UserRoles)
                 .HasForeignKey(x => x.RoleId)
                 .OnDelete(DeleteBehavior.Cascade);

                // একজন User একটা Role একবারই পাবে
                e.HasIndex(x => new { x.UserId, x.RoleId }).IsUnique();
            });

            // ══════════════════════════════════════════════════
            //  MASTER MODULE
            // ══════════════════════════════════════════════════
            b.Entity<Category>(e =>
            {
                e.HasKey(x => x.CategoryId);

                // Self-referencing (ParentCategory)
                e.HasOne(x => x.ParentCategory)
                 .WithMany(x => x.SubCategories)
                 .HasForeignKey(x => x.ParentCategoryId)
                 .OnDelete(DeleteBehavior.Restrict);   // Parent delete হলে child আটকে যাবে

                e.HasIndex(x => x.CategoryName);
            });

            b.Entity<Brand>(e =>
            {
                e.HasKey(x => x.BrandId);
                e.HasIndex(x => x.BrandName);
            });

            b.Entity<UOM>(e =>
            {
                e.HasKey(x => x.UOMId);
            });

            b.Entity<Supplier>(e =>
            {
                e.HasKey(x => x.SupplierId);
                e.HasIndex(x => x.Phone).HasFilter("[Phone] IS NOT NULL");
                e.Property(x => x.OpeningDue).HasPrecision(18, 2);
                e.Property(x => x.CurrentDue).HasPrecision(18, 2);
            });

            b.Entity<Customer>(e =>
            {
                e.HasKey(x => x.CustomerId);
                e.HasIndex(x => x.Phone).HasFilter("[Phone] IS NOT NULL");
                e.Property(x => x.OpeningDue).HasPrecision(18, 2);
                e.Property(x => x.CurrentDue).HasPrecision(18, 2);
            });

            // ══════════════════════════════════════════════════
            //  PRODUCT MODULE
            // ══════════════════════════════════════════════════
            b.Entity<Product>(e =>
            {
                e.HasKey(x => x.ProductId);

                e.HasIndex(x => x.Barcode).IsUnique().HasFilter("[Barcode] IS NOT NULL");
                e.HasIndex(x => x.SKU).IsUnique().HasFilter("[SKU] IS NOT NULL");
                e.HasIndex(x => x.ProductName);

                e.Property(x => x.CostPrice).HasPrecision(18, 4);
                e.Property(x => x.SellingPrice).HasPrecision(18, 4);
                e.Property(x => x.WholesalePrice).HasPrecision(18, 4);
                e.Property(x => x.MRP).HasPrecision(18, 4);

                e.HasOne(x => x.Category).WithMany(c => c.Products)
                 .HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);

                e.HasOne(x => x.Brand).WithMany(c => c.Products)
                 .HasForeignKey(x => x.BrandId).OnDelete(DeleteBehavior.Restrict);

                e.HasOne(x => x.UOM).WithMany(c => c.Products)
                 .HasForeignKey(x => x.UOMId).OnDelete(DeleteBehavior.Restrict);

                e.HasOne(x => x.Supplier).WithMany(c => c.Products)
                 .HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<ProductBatch>(e =>
            {
                e.HasKey(x => x.BatchId);

                // FIFO query এর জন্য সবচেয়ে গুরুত্বপূর্ণ index
                // (ProductId দিয়ে খুঁজে, ExpiryDate তারপর CreatedAt অনুযায়ী sort করে পুরনো batch আগে পাওয়া যাবে)
                e.HasIndex(x => new { x.ProductId, x.ExpiryDate, x.CreatedAt });

                e.Property(x => x.CostPrice).HasPrecision(18, 4);

                e.HasOne(x => x.Product).WithMany(p => p.ProductBatches)
                 .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);

                e.HasOne(x => x.PurchaseDetail).WithMany()
                 .HasForeignKey(x => x.PurchaseDetailId).OnDelete(DeleteBehavior.SetNull);
            });

            // ══════════════════════════════════════════════════
            //  PURCHASE MODULE
            // ══════════════════════════════════════════════════
            b.Entity<Purchase>(e =>
            {
                e.HasKey(x => x.PurchaseId);
                e.HasIndex(x => x.PurchaseNo).IsUnique();
                e.HasIndex(x => x.PurchaseDate);    // Report এর জন্য

                e.Property(x => x.SubTotal).HasPrecision(18, 2);
                e.Property(x => x.DiscountAmount).HasPrecision(18, 2);
                e.Property(x => x.GrandTotal).HasPrecision(18, 2);
                e.Property(x => x.PaidAmount).HasPrecision(18, 2);
                e.Property(x => x.DueAmount).HasPrecision(18, 2);

                e.HasOne(x => x.Supplier).WithMany(s => s.Purchases)
                 .HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<PurchaseDetail>(e =>
            {
                e.HasKey(x => x.PurchaseDetailId);

                e.Property(x => x.UnitCost).HasPrecision(18, 4);
                e.Property(x => x.LineTotal).HasPrecision(18, 2);

                e.HasOne(x => x.Purchase).WithMany(p => p.PurchaseDetails)
                 .HasForeignKey(x => x.PurchaseId).OnDelete(DeleteBehavior.Cascade);

                e.HasOne(x => x.Product).WithMany()
                 .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<SupplierPayment>(e =>
            {
                e.HasKey(x => x.SupplierPaymentId);
                e.Property(x => x.Amount).HasPrecision(18, 2);
                e.HasOne(x => x.Supplier).WithMany().HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Purchase).WithMany().HasForeignKey(x => x.PurchaseId).OnDelete(DeleteBehavior.SetNull);
            });

            b.Entity<PurchaseReturn>(e =>
            {
                e.HasKey(x => x.PurchaseReturnId);
                e.HasIndex(x => x.ReturnNumber).IsUnique();
                e.Property(x => x.TotalReturnAmount).HasPrecision(18, 2);
                e.Property(x => x.RefundAmount).HasPrecision(18, 2);
                e.HasOne(x => x.Purchase).WithMany().HasForeignKey(x => x.PurchaseId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Supplier).WithMany().HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<PurchaseReturnDetail>(e =>
            {
                e.HasKey(x => x.PurchaseReturnDetailId);
                e.Property(x => x.UnitCost).HasPrecision(18, 4);
                e.Property(x => x.ReturnAmount).HasPrecision(18, 2);
                e.HasOne(x => x.PurchaseReturn).WithMany(pr => pr.Details).HasForeignKey(x => x.PurchaseReturnId).OnDelete(DeleteBehavior.Cascade);
                e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<PurchaseReturnHistory>(e =>
            {
                e.HasKey(x => x.PurchaseReturnHistoryId);
                e.Property(x => x.AmountChanged).HasPrecision(18, 2);
                e.HasOne(x => x.PurchaseReturn).WithMany(pr => pr.Histories).HasForeignKey(x => x.PurchaseReturnId).OnDelete(DeleteBehavior.Cascade);
            });

            // ══════════════════════════════════════════════════
            //  SALES MODULE
            // ══════════════════════════════════════════════════
            b.Entity<Sale>(e =>
            {
                e.HasKey(x => x.SaleId);
                e.HasIndex(x => x.InvoiceNo).IsUnique();
                e.HasIndex(x => x.SaleDate);              // Daily/Monthly/Yearly Report
                e.HasIndex(x => x.SaleStatus);
                e.HasIndex(x => new { x.SaleDate, x.SaleStatus });   // Filtered report combo

                e.Property(x => x.SubTotal).HasPrecision(18, 2);
                e.Property(x => x.DiscountAmount).HasPrecision(18, 2);
                e.Property(x => x.GrandTotal).HasPrecision(18, 2);
                e.Property(x => x.PaidAmount).HasPrecision(18, 2);
                e.Property(x => x.DueAmount).HasPrecision(18, 2);

                e.HasOne(x => x.Customer).WithMany(c => c.Sales)
                 .HasForeignKey(x => x.CustomerId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<SaleDetail>(e =>
            {
                e.HasKey(x => x.SaleDetailId);
                e.HasIndex(x => x.SaleId);
                e.HasIndex(x => x.ProductId);    // Product-wise sale report

                e.Property(x => x.UnitPrice).HasPrecision(18, 4);
                e.Property(x => x.UnitCost).HasPrecision(18, 4);
                e.Property(x => x.Discount).HasPrecision(18, 2);
                e.Property(x => x.LineTotal).HasPrecision(18, 2);

                e.HasOne(x => x.Sale).WithMany(s => s.SaleDetails)
                 .HasForeignKey(x => x.SaleId).OnDelete(DeleteBehavior.Cascade);

                e.HasOne(x => x.Product).WithMany()
                 .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);

                e.HasOne(x => x.Batch).WithMany()
                 .HasForeignKey(x => x.BatchId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<SalePayment>(e =>
            {
                e.HasKey(x => x.SalePaymentId);
                e.HasIndex(x => x.SaleId);

                e.Property(x => x.Amount).HasPrecision(18, 2);

                e.HasOne(x => x.Sale).WithMany(s => s.SalePayments)
                 .HasForeignKey(x => x.SaleId).OnDelete(DeleteBehavior.Cascade);
            });

            // ══════════════════════════════════════════════════
            //  RETURN MODULE
            // ══════════════════════════════════════════════════
            b.Entity<SaleReturn>(e =>
            {
                e.HasKey(x => x.SaleReturnId);
                e.HasIndex(x => x.ReturnDate);   // Report

                e.Property(x => x.TotalAmount).HasPrecision(18, 2);

                e.HasOne(x => x.Sale).WithMany()
                 .HasForeignKey(x => x.SaleId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<SaleReturnDetail>(e =>
            {
                e.HasKey(x => x.SaleReturnDetailId);

                e.Property(x => x.UnitPrice).HasPrecision(18, 4);

                e.HasOne(x => x.SaleReturn).WithMany(r => r.SaleReturnDetails)
                 .HasForeignKey(x => x.SaleReturnId).OnDelete(DeleteBehavior.Cascade);

                e.HasOne(x => x.Product).WithMany()
                 .HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<SupplierPayment>(e =>
            {
                e.HasKey(x => x.SupplierPaymentId);
                e.Property(x => x.Amount).HasPrecision(18, 2);
                e.HasOne(x => x.Supplier).WithMany().HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Purchase).WithMany().HasForeignKey(x => x.PurchaseId).OnDelete(DeleteBehavior.SetNull);
            });

            b.Entity<PurchaseReturn>(e =>
            {
                e.HasKey(x => x.PurchaseReturnId);
                e.HasIndex(x => x.ReturnNumber).IsUnique();
                e.Property(x => x.TotalReturnAmount).HasPrecision(18, 2);
                e.Property(x => x.RefundAmount).HasPrecision(18, 2);
                e.HasOne(x => x.Purchase).WithMany().HasForeignKey(x => x.PurchaseId).OnDelete(DeleteBehavior.Restrict);
                e.HasOne(x => x.Supplier).WithMany().HasForeignKey(x => x.SupplierId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<PurchaseReturnDetail>(e =>
            {
                e.HasKey(x => x.PurchaseReturnDetailId);
                e.Property(x => x.UnitCost).HasPrecision(18, 4);
                e.Property(x => x.ReturnAmount).HasPrecision(18, 2);
                e.HasOne(x => x.PurchaseReturn).WithMany(pr => pr.Details).HasForeignKey(x => x.PurchaseReturnId).OnDelete(DeleteBehavior.Cascade);
                e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            });

            b.Entity<PurchaseReturnHistory>(e =>
            {
                e.HasKey(x => x.PurchaseReturnHistoryId);
                e.Property(x => x.AmountChanged).HasPrecision(18, 2);
                e.HasOne(x => x.PurchaseReturn).WithMany(pr => pr.Histories).HasForeignKey(x => x.PurchaseReturnId).OnDelete(DeleteBehavior.Cascade);
            });

            // ══════════════════════════════════════════════════
            //  STOCK MODULE
            // ══════════════════════════════════════════════════
            b.Entity<StockAdjustment>(e =>
            {
                e.HasKey(x => x.AdjustmentId);
                e.HasIndex(x => x.AdjustmentNo).IsUnique();
                e.HasIndex(x => x.AdjustmentDate);
                e.HasIndex(x => new { x.ReferenceType, x.ReferenceId });

                // ✅ Proper FK constraint to Product (যেমন আপনি note এ চেয়েছিলেন)
                e.HasOne(x => x.Product).WithMany()
                 .HasForeignKey(x => x.ProductId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // ══════════════════════════════════════════════════
            //  EXPENSE MODULE
            // ══════════════════════════════════════════════════
            b.Entity<ExpenseCategory>(e =>
            {
                e.HasKey(x => x.ExpenseCategoryId);
                e.HasIndex(x => x.CategoryName).IsUnique();
            });

            b.Entity<Expense>(e =>
            {
                e.HasKey(x => x.ExpenseId);
                e.HasIndex(x => x.ExpenseNo).IsUnique();
                e.HasIndex(x => x.ExpenseDate);   // Daily/Monthly Report

                e.Property(x => x.Amount).HasPrecision(18, 2);

                e.HasOne(x => x.ExpenseCategory).WithMany(c => c.Expenses)
                 .HasForeignKey(x => x.ExpenseCategoryId)
                 .OnDelete(DeleteBehavior.Restrict);
            });

            // ══════════════════════════════════════════════════
            //  SEED DATA — শুরুতে কিছু default data
            // ══════════════════════════════════════════════════
            SeedData(b);
        }


        private static void SeedData(ModelBuilder b)
        {
            var d = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

            // Roles
            b.Entity<Role>().HasData(
                new Role { RoleId = 1, RoleName = "Admin", CreatedAt = d },
                new Role { RoleId = 2, RoleName = "Cashier", CreatedAt = d }
            );

            // UOM
            b.Entity<UOM>().HasData(
                new UOM { UOMId = 1, UOMName = "Piece", ShortName = "Pcs", CreatedAt = d },
                new UOM { UOMId = 2, UOMName = "Kilogram", ShortName = "Kg", CreatedAt = d },
                new UOM { UOMId = 3, UOMName = "Liter", ShortName = "Ltr", CreatedAt = d },
                new UOM { UOMId = 4, UOMName = "Dozen", ShortName = "Dzn", CreatedAt = d },
                new UOM { UOMId = 5, UOMName = "Packet", ShortName = "Pkt", CreatedAt = d }
            );

            // Expense Categories
            b.Entity<ExpenseCategory>().HasData(
                new ExpenseCategory { ExpenseCategoryId = 1, CategoryName = "ভাড়া", CreatedAt = d },
                new ExpenseCategory { ExpenseCategoryId = 2, CategoryName = "বেতন", CreatedAt = d },
                new ExpenseCategory { ExpenseCategoryId = 3, CategoryName = "বিদ্যুৎ", CreatedAt = d },
                new ExpenseCategory { ExpenseCategoryId = 4, CategoryName = "পরিবহন", CreatedAt = d },
                new ExpenseCategory { ExpenseCategoryId = 5, CategoryName = "অন্যান্য", CreatedAt = d }
            );
        }


        // ══════════════════════════════════════════════════
        //  AUTO SET UpdatedAt ON SAVE
        // ══════════════════════════════════════════════════
        public override Task<int> SaveChangesAsync(CancellationToken ct = default)
        {
            foreach (var entry in ChangeTracker.Entries<Domain.Common.BaseEntity>())
                if (entry.State == EntityState.Modified)
                    entry.Entity.UpdatedAt = DateTime.UtcNow;

            return base.SaveChangesAsync(ct);
        }
    }
}
