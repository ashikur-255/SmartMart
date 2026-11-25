using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.Interfaces.Auth;
using SmartMart.Domain.Entities.Auth;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Auth.AuthDtos;

namespace SmartMart.Infrastructure.Services.Auth
{
    public class AuthService : IAuthService
    {
        private readonly AppDbContext _db;
        private readonly IPasswordHasher _hasher;
        private readonly IJwtTokenGenerator _jwt;

        public AuthService(AppDbContext db, IPasswordHasher hasher, IJwtTokenGenerator jwt)
        {
            _db = db;
            _hasher = hasher;
            _jwt = jwt;
        }

        // ════════════════════════════════════════════════
        //  LOGIN
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<LoginResponseDto>> LoginAsync(LoginRequestDto dto)
        {
            var user = await _db.ApplicationUsers
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.UserName == dto.UserName);

            if (user == null)
                return ApiResponse<LoginResponseDto>.Fail("ইউজারনেম বা পাসওয়ার্ড ভুল।");

            if (!user.IsActive)
                return ApiResponse<LoginResponseDto>.Fail("আপনার অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে। অ্যাডমিনের সাথে যোগাযোগ করুন।");

            if (!_hasher.Verify(dto.Password, user.PasswordHash))
                return ApiResponse<LoginResponseDto>.Fail("ইউজারনেম বা পাসওয়ার্ড ভুল।");

            var roles = user.UserRoles.Select(ur => ur.Role.RoleName).ToList();
            var (token, expiresAt) = _jwt.GenerateToken(user, roles);

            return ApiResponse<LoginResponseDto>.Ok(new LoginResponseDto
            {
                Token = token,
                ExpiresAt = expiresAt,
                UserId = user.UserId,
                FullName = user.FullName,
                UserName = user.UserName,
                Roles = roles
            }, "লগইন সফল হয়েছে।");
        }

        // ════════════════════════════════════════════════
        //  REGISTER (নতুন Cashier/Admin তৈরি — শুধু Admin করতে পারবে)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<UserListDto>> RegisterAsync(RegisterRequestDto dto)
        {
            var exists = await _db.ApplicationUsers
                .AnyAsync(u => u.UserName == dto.UserName || u.Email == dto.Email);

            if (exists)
                return ApiResponse<UserListDto>.Fail("এই ইউজারনেম বা ইমেইল ইতিমধ্যে ব্যবহৃত হয়েছে।");

            var role = await _db.Roles.FirstOrDefaultAsync(r => r.RoleName == dto.RoleName);
            if (role == null)
                return ApiResponse<UserListDto>.Fail("এই নামে কোনো Role পাওয়া যায়নি। (Admin / Cashier)");

            var user = new ApplicationUser
            {
                FullName = dto.FullName,
                Email = dto.Email,
                Phone = dto.Phone,
                Address = dto.Address,
                UserName = dto.UserName,
                PasswordHash = _hasher.Hash(dto.Password),
                IsActive = true
            };

            _db.ApplicationUsers.Add(user);
            await _db.SaveChangesAsync();   // UserId পেতে আগে save করতে হবে

            _db.UserRoles.Add(new UserRole
            {
                UserId = user.UserId,
                RoleId = role.RoleId
            });
            await _db.SaveChangesAsync();

            return ApiResponse<UserListDto>.Ok(new UserListDto
            {
                UserId = user.UserId,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                UserName = user.UserName,
                IsActive = user.IsActive,
                Roles = new List<string> { role.RoleName },
                CreatedAt = user.CreatedAt
            }, "নতুন ইউজার তৈরি হয়েছে।");
        }

        // ════════════════════════════════════════════════
        //  CHANGE PASSWORD
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> ChangePasswordAsync(int userId, ChangePasswordRequestDto dto)
        {
            var user = await _db.ApplicationUsers.FindAsync(userId);
            if (user == null)
                return ApiResponse<bool>.Fail("ইউজার পাওয়া যায়নি।");

            if (!_hasher.Verify(dto.OldPassword, user.PasswordHash))
                return ApiResponse<bool>.Fail("পুরাতন পাসওয়ার্ড সঠিক নয়।");

            user.PasswordHash = _hasher.Hash(dto.NewPassword);
            await _db.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "পাসওয়ার্ড পরিবর্তন হয়েছে।");
        }

        // ════════════════════════════════════════════════
        //  GET ALL USERS (Admin Panel)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<UserListDto>>> GetAllUsersAsync()
        {
            var users = await _db.ApplicationUsers
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.RoleId)
                .Select(u => new UserListDto
                {
                    UserId = u.UserId,
                    FullName = u.FullName,
                    Email = u.Email,
                    Phone = u.Phone,
                    UserName = u.UserName,
                    IsActive = u.IsActive,
                    Roles = u.UserRoles.Select(ur => ur.Role.RoleName).ToList(),
                    CreatedAt = u.CreatedAt
                })
                .ToListAsync();

            return ApiResponse<List<UserListDto>>.Ok(users);
        }

        // ════════════════════════════════════════════════
        //  ACTIVATE / DEACTIVATE USER
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> ToggleUserStatusAsync(int userId)
        {
            var user = await _db.ApplicationUsers.FindAsync(userId);
            if (user == null)
                return ApiResponse<bool>.Fail("ইউজার পাওয়া যায়নি।");

            user.IsActive = !user.IsActive;
            await _db.SaveChangesAsync();

            var statusText = user.IsActive ? "সক্রিয়" : "নিষ্ক্রিয়";
            return ApiResponse<bool>.Ok(true, $"ইউজার {statusText} করা হয়েছে।");
        }
    }
}
