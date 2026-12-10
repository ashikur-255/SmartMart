using Microsoft.EntityFrameworkCore;
using SmartMart.API.Extensions;
using SmartMart.API.Middleware;
using SmartMart.Application.Interfaces.Report;
using SmartMart.Infrastructure.Services.Report;

var builder = WebApplication.CreateBuilder(args);

// ── Controllers + Swagger ─────────────────────────
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// ── Custom Extension Methods (পরিষ্কার ও readable রাখার জন্য) ──
builder.Services.AddDatabase(builder.Configuration);
builder.Services.AddJwtAuth(builder.Configuration);
builder.Services.AddSwaggerWithJwt();
builder.Services.AddApplicationServices();
builder.Services.AddCorsPolicy();
var app = builder.Build();

// ── Middleware Pipeline ────────────────────────────
app.UseMiddleware<ExceptionMiddleware>();   // সবার আগে — সব error catch করবে

if (app.Environment.IsDevelopment() || builder.Configuration.GetValue<bool>("EnableSwagger"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAll");

app.UseAuthentication();   // ⚠️ Authorization এর আগে অবশ্যই Authentication লাগবে
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }))
    .AllowAnonymous();

app.MapControllers();

// ── প্রথমবার চালানোর সময় Default Admin User তৈরি ──
await SeedAdminUserAsync(app);

app.Run();


// ════════════════════════════════════════════════════
//  SEED: Default Admin User (UserName: admin / Password: Admin@123)
// ════════════════════════════════════════════════════
static async Task SeedAdminUserAsync(WebApplication app)
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<SmartMart.Infrastructure.Data.AppDbContext>();
    var hasher = scope.ServiceProvider.GetRequiredService<SmartMart.Application.Interfaces.Auth.IPasswordHasher>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
    var rawConn = config.GetConnectionString("DefaultConnection") ?? "";
    try
    {
        var csb = new Microsoft.Data.SqlClient.SqlConnectionStringBuilder(rawConn);
        logger.LogInformation("Connecting to SQL Server: {Server} | Database: {Database}", csb.DataSource, csb.InitialCatalog);
    }
    catch
    {
        logger.LogWarning("DefaultConnection string could not be parsed.");
    }

    // Ensure database is ready & EF Core migrations are applied (supports fresh Docker SQL Server startup)
    for (var attempt = 1; attempt <= 10; attempt++)
    {
        try
        {
            await db.Database.MigrateAsync();
            break;
        }
        catch (Exception ex) when (attempt < 10)
        {
            logger.LogWarning(ex, "Database not ready yet (attempt {Attempt}/10). Retrying in 3s...", attempt);
            await Task.Delay(TimeSpan.FromSeconds(3));
        }
    }

    // ── Seed Default Roles ──
    string[] defaultRoles = { "Admin", "Manager", "Cashier", "User" };
    foreach (var roleName in defaultRoles)
    {
        if (!await db.Roles.AnyAsync(r => r.RoleName == roleName))
        {
            db.Roles.Add(new SmartMart.Domain.Entities.Auth.Role { RoleName = roleName });
        }
    }
    await db.SaveChangesAsync(); // সব Role একসাথে সেভ করুন

    // ── Ensure PurchaseReturn & SupplierPayment tables exist (idempotent) ──
    await db.Database.ExecuteSqlRawAsync(@"
        IF OBJECT_ID(N'[dbo].[SupplierPayments]', N'U') IS NULL
        BEGIN
            CREATE TABLE [dbo].[SupplierPayments] (
                [SupplierPaymentId] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                [SupplierId] INT NOT NULL,
                [PurchaseId] INT NULL,
                [Amount] DECIMAL(18,2) NOT NULL,
                [PaymentMethod] INT NOT NULL DEFAULT 1,
                [TransactionRef] NVARCHAR(200) NULL,
                [Note] NVARCHAR(500) NULL,
                [PaymentDate] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                [CreatedBy] NVARCHAR(150) NOT NULL DEFAULT 'System',
                CONSTRAINT [FK_SupplierPayments_Suppliers] FOREIGN KEY ([SupplierId]) REFERENCES [dbo].[Suppliers]([SupplierId]),
                CONSTRAINT [FK_SupplierPayments_Purchases] FOREIGN KEY ([PurchaseId]) REFERENCES [dbo].[Purchases]([PurchaseId])
            );
            INSERT INTO [dbo].[SupplierPayments] ([SupplierId], [PurchaseId], [Amount], [PaymentMethod], [Note], [PaymentDate], [CreatedBy])
            SELECT [SupplierId], [PurchaseId], [PaidAmount], 1, N'Initial purchase payment', [PurchaseDate], N'System'
            FROM [dbo].[Purchases] WHERE [PaidAmount] > 0;
        END

        IF OBJECT_ID(N'[dbo].[PurchaseReturns]', N'U') IS NULL
        BEGIN
            CREATE TABLE [dbo].[PurchaseReturns] (
                [PurchaseReturnId] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                [ReturnNumber] NVARCHAR(100) NOT NULL UNIQUE,
                [PurchaseId] INT NOT NULL,
                [SupplierId] INT NOT NULL,
                [ReturnDate] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                [ReturnType] INT NOT NULL DEFAULT 1,
                [Status] INT NOT NULL DEFAULT 0,
                [TotalReturnAmount] DECIMAL(18,2) NOT NULL,
                [RefundAmount] DECIMAL(18,2) NULL,
                [RefundMethod] INT NOT NULL DEFAULT 0,
                [RefundDate] DATETIME2 NULL,
                [RefundTransactionId] NVARCHAR(200) NULL,
                [IsRefundProcessed] BIT NOT NULL DEFAULT 0,
                [ReasonNote] NVARCHAR(500) NULL,
                [SupplierNote] NVARCHAR(500) NULL,
                [IsDeleted] BIT NOT NULL DEFAULT 0,
                [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                CONSTRAINT [FK_PurchaseReturns_Purchases] FOREIGN KEY ([PurchaseId]) REFERENCES [dbo].[Purchases]([PurchaseId]),
                CONSTRAINT [FK_PurchaseReturns_Suppliers] FOREIGN KEY ([SupplierId]) REFERENCES [dbo].[Suppliers]([SupplierId])
            );
        END

        IF OBJECT_ID(N'[dbo].[PurchaseReturnDetails]', N'U') IS NULL
        BEGIN
            CREATE TABLE [dbo].[PurchaseReturnDetails] (
                [PurchaseReturnDetailId] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                [PurchaseReturnId] INT NOT NULL,
                [ProductId] INT NOT NULL,
                [ReturnQuantity] INT NOT NULL,
                [UnitCost] DECIMAL(18,4) NOT NULL,
                [ReturnAmount] DECIMAL(18,2) NOT NULL,
                [Reason] INT NOT NULL DEFAULT 0,
                [ReasonNote] NVARCHAR(500) NULL,
                [Condition] INT NOT NULL DEFAULT 0,
                [IsStockReduced] BIT NOT NULL DEFAULT 0,
                CONSTRAINT [FK_PurchaseReturnDetails_PurchaseReturns] FOREIGN KEY ([PurchaseReturnId]) REFERENCES [dbo].[PurchaseReturns]([PurchaseReturnId]) ON DELETE CASCADE,
                CONSTRAINT [FK_PurchaseReturnDetails_Products] FOREIGN KEY ([ProductId]) REFERENCES [dbo].[Products]([ProductId])
            );
        END

        IF OBJECT_ID(N'[dbo].[PurchaseReturnHistories]', N'U') IS NULL
        BEGIN
            CREATE TABLE [dbo].[PurchaseReturnHistories] (
                [PurchaseReturnHistoryId] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
                [PurchaseReturnId] INT NOT NULL,
                [PreviousStatus] INT NOT NULL,
                [PreviousStatusDisplay] NVARCHAR(50) NOT NULL,
                [NewStatus] INT NOT NULL,
                [NewStatusDisplay] NVARCHAR(50) NOT NULL,
                [Note] NVARCHAR(500) NULL,
                [AmountChanged] DECIMAL(18,2) NULL,
                [CreatedAt] DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                [CreatedBy] NVARCHAR(150) NOT NULL DEFAULT 'System',
                CONSTRAINT [FK_PurchaseReturnHistories_PurchaseReturns] FOREIGN KEY ([PurchaseReturnId]) REFERENCES [dbo].[PurchaseReturns]([PurchaseReturnId]) ON DELETE CASCADE
            );
        END
    ");

    // ── ২. Admin User তৈরি করা ──
    var adminExists = await db.ApplicationUsers.AnyAsync(u => u.UserName == "admin");
    if (adminExists) return; // Admin থাকলে আর কিছু করবেন না

    var adminRole = await db.Roles.FirstAsync(r => r.RoleName == "Admin");
    var adminUser = new SmartMart.Domain.Entities.Auth.ApplicationUser
    {
        FullName = "System Admin",
        Email = "admin@smartmart.com",
        UserName = "admin",
        PasswordHash = hasher.Hash("Admin@123"),
        IsActive = true
    };

    db.ApplicationUsers.Add(adminUser);
    await db.SaveChangesAsync();

    db.UserRoles.Add(new SmartMart.Domain.Entities.Auth.UserRole
    {
        UserId = adminUser.UserId,
        RoleId = adminRole.RoleId
    });
    await db.SaveChangesAsync();
}