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
                return ApiResponse<LoginResponseDto>.Fail("Invalid username or password.");

            if (!user.IsActive)
                return ApiResponse<LoginResponseDto>.Fail("Your account has been deactivated. Please contact an administrator.");

            if (!_hasher.Verify(dto.Password, user.PasswordHash))
                return ApiResponse<LoginResponseDto>.Fail("Invalid username or password.");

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
            }, "Login successful.");
        }

        // ════════════════════════════════════════════════
        //  REGISTER (Admin creates new user)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<UserListDto>> RegisterAsync(RegisterRequestDto dto)
        {
            var userName = dto.UserName?.Trim() ?? string.Empty;
            var email = dto.Email?.Trim() ?? string.Empty;
            var roleName = string.IsNullOrWhiteSpace(dto.RoleName) ? "Cashier" : dto.RoleName.Trim();

            if (string.IsNullOrWhiteSpace(dto.FullName) || string.IsNullOrWhiteSpace(userName) || string.IsNullOrWhiteSpace(email))
                return ApiResponse<UserListDto>.Fail("Full name, username, and email are required.");

            if (string.IsNullOrWhiteSpace(dto.Password) || dto.Password.Length < 6)
                return ApiResponse<UserListDto>.Fail("Password must be at least 6 characters.");

            var exists = await _db.ApplicationUsers
                .AnyAsync(u => u.UserName == userName || u.Email == email);

            if (exists)
                return ApiResponse<UserListDto>.Fail("Username or email is already in use.");

            var role = await _db.Roles.FirstOrDefaultAsync(r => r.RoleName == roleName);
            if (role == null)
                return ApiResponse<UserListDto>.Fail($"Role '{roleName}' was not found. Valid roles: Admin, Manager, Cashier.");

            var user = new ApplicationUser
            {
                FullName = dto.FullName.Trim(),
                Email = email,
                Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim(),
                Address = string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim(),
                UserName = userName,
                PasswordHash = _hasher.Hash(dto.Password),
                IsActive = true
            };

            _db.ApplicationUsers.Add(user);
            await _db.SaveChangesAsync();

            _db.UserRoles.Add(new UserRole
            {
                UserId = user.UserId,
                RoleId = role.RoleId
            });
            await _db.SaveChangesAsync();

            return ApiResponse<UserListDto>.Ok(MapToUserDto(user, new List<string> { role.RoleName }), "User created successfully.");
        }

        // ════════════════════════════════════════════════
        //  CHANGE PASSWORD
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> ChangePasswordAsync(int userId, ChangePasswordRequestDto dto)
        {
            var user = await _db.ApplicationUsers.FindAsync(userId);
            if (user == null)
                return ApiResponse<bool>.Fail("User not found.");

            var oldPassword = !string.IsNullOrEmpty(dto.OldPassword)
                ? dto.OldPassword
                : (dto.CurrentPassword ?? string.Empty);

            if (string.IsNullOrWhiteSpace(oldPassword) || !_hasher.Verify(oldPassword, user.PasswordHash))
                return ApiResponse<bool>.Fail("Current password is incorrect.");

            if (string.IsNullOrWhiteSpace(dto.NewPassword) || dto.NewPassword.Length < 6)
                return ApiResponse<bool>.Fail("New password must be at least 6 characters.");

            user.PasswordHash = _hasher.Hash(dto.NewPassword);
            user.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Password changed successfully.");
        }

        // ════════════════════════════════════════════════
        //  GET ALL USERS (Admin Panel)
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<List<UserListDto>>> GetAllUsersAsync(
            string? searchTerm = null,
            string? role = null,
            bool? isActive = null)
        {
            var query = _db.ApplicationUsers
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                var term = searchTerm.Trim().ToLower();
                query = query.Where(u =>
                    u.FullName.ToLower().Contains(term) ||
                    u.UserName.ToLower().Contains(term) ||
                    u.Email.ToLower().Contains(term) ||
                    (u.Phone != null && u.Phone.ToLower().Contains(term)));
            }

            if (!string.IsNullOrWhiteSpace(role) && !role.Equals("All", StringComparison.OrdinalIgnoreCase))
            {
                query = query.Where(u => u.UserRoles.Any(ur => ur.Role.RoleName == role));
            }

            if (isActive.HasValue)
            {
                query = query.Where(u => u.IsActive == isActive.Value);
            }

            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .Select(u => new UserListDto
                {
                    UserId = u.UserId,
                    FullName = u.FullName,
                    Email = u.Email,
                    Phone = u.Phone,
                    Address = u.Address,
                    UserName = u.UserName,
                    IsActive = u.IsActive,
                    Roles = u.UserRoles.Select(ur => ur.Role.RoleName).ToList(),
                    CreatedAt = u.CreatedAt,
                    UpdatedAt = u.UpdatedAt
                })
                .ToListAsync();

            return ApiResponse<List<UserListDto>>.Ok(users);
        }

        // ════════════════════════════════════════════════
        //  GET USER BY ID
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<UserListDto>> GetUserByIdAsync(int userId)
        {
            var user = await _db.ApplicationUsers
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
                return ApiResponse<UserListDto>.Fail("User not found.");

            var roles = user.UserRoles.Select(ur => ur.Role.RoleName).ToList();
            return ApiResponse<UserListDto>.Ok(MapToUserDto(user, roles));
        }

        // ════════════════════════════════════════════════
        //  UPDATE USER PROFILE / DETAILS
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<UserListDto>> UpdateUserAsync(int userId, UpdateUserRequestDto dto)
        {
            var user = await _db.ApplicationUsers
                .Include(u => u.UserRoles)
                    .ThenInclude(ur => ur.Role)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
                return ApiResponse<UserListDto>.Fail("User not found.");

            var email = dto.Email?.Trim() ?? string.Empty;
            if (string.IsNullOrWhiteSpace(dto.FullName) || string.IsNullOrWhiteSpace(email))
                return ApiResponse<UserListDto>.Fail("Full name and email are required.");

            var emailInUse = await _db.ApplicationUsers
                .AnyAsync(u => u.Email == email && u.UserId != userId);

            if (emailInUse)
                return ApiResponse<UserListDto>.Fail("Email is already used by another account.");

            user.FullName = dto.FullName.Trim();
            user.Email = email;
            user.Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim();
            user.Address = string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim();
            user.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();

            var roles = user.UserRoles.Select(ur => ur.Role.RoleName).ToList();
            return ApiResponse<UserListDto>.Ok(MapToUserDto(user, roles), "User updated successfully.");
        }

        // ════════════════════════════════════════════════
        //  UPDATE USER ROLE
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> UpdateUserRoleAsync(int userId, UpdateUserRoleRequestDto dto)
        {
            var user = await _db.ApplicationUsers
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
                return ApiResponse<bool>.Fail("User not found.");

            var roleName = dto.RoleName?.Trim() ?? string.Empty;
            var role = await _db.Roles.FirstOrDefaultAsync(r => r.RoleName == roleName);
            if (role == null)
                return ApiResponse<bool>.Fail($"Role '{roleName}' was not found.");

            if (user.UserRoles.Any())
                _db.UserRoles.RemoveRange(user.UserRoles);

            _db.UserRoles.Add(new UserRole
            {
                UserId = user.UserId,
                RoleId = role.RoleId
            });
            user.UpdatedAt = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, $"User role updated to {role.RoleName}.");
        }

        // ════════════════════════════════════════════════
        //  ADMIN RESET USER PASSWORD
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> AdminResetPasswordAsync(int userId, AdminResetPasswordDto dto)
        {
            var user = await _db.ApplicationUsers.FindAsync(userId);
            if (user == null)
                return ApiResponse<bool>.Fail("User not found.");

            if (string.IsNullOrWhiteSpace(dto.NewPassword) || dto.NewPassword.Length < 6)
                return ApiResponse<bool>.Fail("New password must be at least 6 characters.");

            user.PasswordHash = _hasher.Hash(dto.NewPassword);
            user.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "Password reset successfully.");
        }

        // ════════════════════════════════════════════════
        //  ACTIVATE / DEACTIVATE USER
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> ToggleUserStatusAsync(int userId, int currentUserId = 0)
        {
            if (currentUserId > 0 && userId == currentUserId)
                return ApiResponse<bool>.Fail("You cannot deactivate your own account.");

            var user = await _db.ApplicationUsers.FindAsync(userId);
            if (user == null)
                return ApiResponse<bool>.Fail("User not found.");

            user.IsActive = !user.IsActive;
            user.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();

            var statusText = user.IsActive ? "activated" : "deactivated";
            return ApiResponse<bool>.Ok(true, $"User has been {statusText}.");
        }

        // ════════════════════════════════════════════════
        //  DELETE USER
        // ════════════════════════════════════════════════
        public async Task<ApiResponse<bool>> DeleteUserAsync(int userId, int currentUserId = 0)
        {
            if (currentUserId > 0 && userId == currentUserId)
                return ApiResponse<bool>.Fail("You cannot delete your own account.");

            var user = await _db.ApplicationUsers
                .Include(u => u.UserRoles)
                .FirstOrDefaultAsync(u => u.UserId == userId);

            if (user == null)
                return ApiResponse<bool>.Fail("User not found.");

            try
            {
                if (user.UserRoles.Any())
                    _db.UserRoles.RemoveRange(user.UserRoles);

                _db.ApplicationUsers.Remove(user);
                await _db.SaveChangesAsync();
                return ApiResponse<bool>.Ok(true, "User deleted successfully.");
            }
            catch (DbUpdateException)
            {
                return ApiResponse<bool>.Fail("Cannot delete this user because they have associated records. Please deactivate the account instead.");
            }
        }

        private static UserListDto MapToUserDto(ApplicationUser user, List<string> roles) => new()
        {
            UserId = user.UserId,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            Address = user.Address,
            UserName = user.UserName,
            IsActive = user.IsActive,
            Roles = roles,
            CreatedAt = user.CreatedAt,
            UpdatedAt = user.UpdatedAt
        };
    }
}
