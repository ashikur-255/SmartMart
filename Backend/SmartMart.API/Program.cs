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

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAll");

app.UseAuthentication();   // ⚠️ Authorization এর আগে অবশ্যই Authentication লাগবে
app.UseAuthorization();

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

    // ── ১. সমস্ত Default Role তৈরি করা (স্থায়ী সমাধান) ──
    string[] defaultRoles = { "Admin", "Cashier", "User" };
    foreach (var roleName in defaultRoles)
    {
        if (!await db.Roles.AnyAsync(r => r.RoleName == roleName))
        {
            db.Roles.Add(new SmartMart.Domain.Entities.Auth.Role { RoleName = roleName });
        }
    }
    await db.SaveChangesAsync(); // সব Role একসাথে সেভ করুন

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