using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using SmartMart.Application.Interfaces.Auth;
using SmartMart.Domain.Entities.Auth;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Infrastructure.Services.Auth
{
    public class JwtTokenGenerator : IJwtTokenGenerator
    {
        private readonly IConfiguration _config;

        public JwtTokenGenerator(IConfiguration config)
        {
            _config = config;
        }

        public (string token, DateTime expiresAt) GenerateToken(ApplicationUser user, List<string> roles)
        {
            var key = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(_config["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new(ClaimTypes.Name, user.UserName),
            new("FullName", user.FullName),
            new(ClaimTypes.Email, user.Email),
        };

            // Role গুলো claim হিসেবে যুক্ত হবে — [Authorize(Roles = "Admin")] কাজ করবে এজন্য
            claims.AddRange(roles.Select(r => new Claim(ClaimTypes.Role, r)));

            var expiresAt = DateTime.UtcNow.AddHours(8);   // 8 ঘণ্টা valid থাকবে

            var token = new JwtSecurityToken(
                issuer: _config["Jwt:Issuer"],
                audience: _config["Jwt:Audience"],
                claims: claims,
                expires: expiresAt,
                signingCredentials: creds);

            return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
        }
    }
}
