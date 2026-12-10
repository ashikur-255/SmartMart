using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.OpenApi.Models;
using SmartMart.Application.Interfaces.Audit;
using SmartMart.Application.Interfaces.Auth;
using SmartMart.Application.Interfaces.Dashboard;
using SmartMart.Application.Interfaces.Expense;
using SmartMart.Application.Interfaces.Master;
using SmartMart.Application.Interfaces.Product;
using SmartMart.Application.Interfaces.Purchase;
using SmartMart.Application.Interfaces.Report;
using SmartMart.Application.Interfaces.Return;
using SmartMart.Application.Interfaces.Sales;
using SmartMart.Infrastructure.Data;
using SmartMart.Infrastructure.Services.Audit;
using SmartMart.Infrastructure.Services.Auth;
using SmartMart.Infrastructure.Services.Dashboard;
using SmartMart.Infrastructure.Services.Expense;
using SmartMart.Infrastructure.Services.Master;
using SmartMart.Infrastructure.Services.Purchase;
using SmartMart.Infrastructure.Services.Report;
using SmartMart.Infrastructure.Services.Return;
using SmartMart.Infrastructure.Services.Sales;
using System.Text;

namespace SmartMart.API.Extensions
{
    public static class ServiceExtensions
    {
        // ── Database ──────────────────────────────────────
        public static IServiceCollection AddDatabase(this IServiceCollection services, IConfiguration config)
        {
            services.AddDbContext<AppDbContext>(opt =>
                opt.UseSqlServer(config.GetConnectionString("DefaultConnection"))
                   .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning)));
            return services;
        }

        // ── JWT Authentication ────────────────────────────
        public static IServiceCollection AddJwtAuth(this IServiceCollection services, IConfiguration config)
        {
            services.AddAuthentication(opt =>
            {
                opt.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                opt.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            })
            .AddJwtBearer(opt =>
            {
                opt.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = config["Jwt:Issuer"],
                    ValidAudience = config["Jwt:Audience"],
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(config["Jwt:Key"]!))
                };
            });

            services.AddAuthorization();
            return services;
        }

        // ── Swagger + JWT Bearer Input বক্স ────────────────
        public static IServiceCollection AddSwaggerWithJwt(this IServiceCollection services)
        {
            services.AddSwaggerGen(c =>
            {
                c.SwaggerDoc("v1", new OpenApiInfo
                {
                    Title = "POS API",
                    Version = "v1",
                    Description = "SmartMart POS System API"
                });

                c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
                {
                    Name = "Authorization",
                    Type = SecuritySchemeType.ApiKey,
                    Scheme = "Bearer",
                    BearerFormat = "JWT",
                    In = ParameterLocation.Header,
                    Description = "এখানে শুধু Token দিন (Bearer লেখার দরকার নেই)। উদাহরণ: eyJhbGc..."
                });

                c.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                {
                    new OpenApiSecurityScheme
                    {
                        Reference = new OpenApiReference
                        {
                            Type = ReferenceType.SecurityScheme,
                            Id   = "Bearer"
                        }
                    },
                    Array.Empty<string>()
                }
            });
            });
            return services;
        }

        // ── Application Services (DI) ─────────────────────
        public static IServiceCollection AddApplicationServices(this IServiceCollection services)
        {
            // Auth
            services.AddScoped<IPasswordHasher, PasswordHasher>();
            services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
            services.AddScoped<IAuthService, AuthService>();

            // Master
            services.AddScoped<ICategoryService, CategoryService>();
            services.AddScoped<IBrandService, BrandService>();
            services.AddScoped<IUOMService, UOMService>();
            services.AddScoped<ISupplierService, SupplierService>();
            services.AddScoped<ICustomerService, CustomerService>();

            services.AddScoped<IReportService, ReportService>();
            services.AddScoped<IAuditService, AuditService>();
            services.AddScoped<IDashboardService, DashboardService>();


            // Product
            services.AddScoped<IProductService, Infrastructure.Services.Product.ProductService>();
            // Purchase
            services.AddScoped<IPurchaseService, PurchaseService>();
            services.AddScoped<IPurchaseReturnService, PurchaseReturnService>();

            // Sales
            services.AddScoped<ISaleService, SaleService>();

            // Return + Stock
            services.AddScoped<ISaleReturnService, SaleReturnService>();
            services.AddScoped<IRefundService, RefundService>();
            services.AddScoped<IStockAdjustmentService, StockAdjustmentService>();

            // Expense
            services.AddScoped<IExpenseCategoryService, ExpenseCategoryService>();
            services.AddScoped<IExpenseService, ExpenseService>();
            return services;
        }

        // ── CORS (Frontend থেকে call করার জন্য) ────────────
        public static IServiceCollection AddCorsPolicy(this IServiceCollection services)
        {
            services.AddCors(opt =>
                opt.AddPolicy("AllowAll", p =>
                    p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));
            return services;
        }
    }


}
