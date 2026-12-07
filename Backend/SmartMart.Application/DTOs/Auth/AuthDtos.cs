using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Auth
{
    public class AuthDtos
    {
        // ── Login ─────────────────────────────────────────
        public class LoginRequestDto
        {
            public string UserName { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class LoginResponseDto
        {
            public string Token { get; set; } = string.Empty;
            public DateTime ExpiresAt { get; set; }
            public int UserId { get; set; }
            public string FullName { get; set; } = string.Empty;
            public string UserName { get; set; } = string.Empty;
            public List<string> Roles { get; set; } = new();
        }

        // ── Register (Admin শুধু নতুন Cashier/User বানাতে পারবে) ──
        public class RegisterRequestDto
        {
            public string FullName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public string? Address { get; set; }
            public string UserName { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
            public string RoleName { get; set; } = "Cashier";   // Default Role
        }

        // ── Change Password ──────────────────────────────
        public class ChangePasswordRequestDto
        {
            public string OldPassword { get; set; } = string.Empty;
            public string? CurrentPassword { get; set; }
            public string NewPassword { get; set; } = string.Empty;
        }

        // ── User List (Admin) ────────────────────────────
        public class UserListDto
        {
            public int UserId { get; set; }
            public string FullName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public string? Address { get; set; }
            public string UserName { get; set; } = string.Empty;
            public bool IsActive { get; set; }
            public List<string> Roles { get; set; } = new();
            public DateTime CreatedAt { get; set; }
            public DateTime? UpdatedAt { get; set; }
        }

        public class UpdateUserRequestDto
        {
            public string FullName { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
            public string? Phone { get; set; }
            public string? Address { get; set; }
        }

        public class UpdateUserRoleRequestDto
        {
            public string RoleName { get; set; } = string.Empty;
        }

        public class AdminResetPasswordDto
        {
            public string NewPassword { get; set; } = string.Empty;
        }
    }
}
