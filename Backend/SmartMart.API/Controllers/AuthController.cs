using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SmartMart.Application.Interfaces.Auth;
using System.Security.Claims;
using static SmartMart.Application.DTOs.Auth.AuthDtos;

namespace SmartMart.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        // ════════════════════════════════════════════════
        //  POST /api/auth/login
        //  সবাই access করতে পারবে (Anonymous)
        // ════════════════════════════════════════════════
        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
        {
            var result = await _authService.LoginAsync(dto);
            return result.Success ? Ok(result) : Unauthorized(result);
        }

        // ════════════════════════════════════════════════
        //  POST /api/auth/register & POST /api/auth/users
        //  Admin creates a new user
        // ════════════════════════════════════════════════
        [HttpPost("register")]
        [HttpPost("users")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Register([FromBody] RegisterRequestDto dto)
        {
            var result = await _authService.RegisterAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  POST /api/auth/change-password
        //  Authenticated users can change their own password
        // ════════════════════════════════════════════════
        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequestDto dto)
        {
            var userId = GetCurrentUserId();
            var result = await _authService.ChangePasswordAsync(userId, dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  GET /api/auth/users
        //  Admin gets all users
        // ════════════════════════════════════════════════
        [HttpGet("users")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers(
            [FromQuery] string? searchTerm = null,
            [FromQuery] string? role = null,
            [FromQuery] bool? isActive = null)
        {
            var result = await _authService.GetAllUsersAsync(searchTerm, role, isActive);
            return Ok(result);
        }

        // ════════════════════════════════════════════════
        //  GET /api/auth/users/{userId}
        //  Admin or self can view user details
        // ════════════════════════════════════════════════
        [HttpGet("users/{userId}")]
        [Authorize]
        public async Task<IActionResult> GetUserById(int userId)
        {
            if (!User.IsInRole("Admin") && GetCurrentUserId() != userId)
                return Forbid();

            var result = await _authService.GetUserByIdAsync(userId);
            return result.Success ? Ok(result) : NotFound(result);
        }

        // ════════════════════════════════════════════════
        //  PUT /api/auth/users/{userId}
        //  Admin or self can update profile info
        // ════════════════════════════════════════════════
        [HttpPut("users/{userId}")]
        [Authorize]
        public async Task<IActionResult> UpdateUser(int userId, [FromBody] UpdateUserRequestDto dto)
        {
            if (!User.IsInRole("Admin") && GetCurrentUserId() != userId)
                return Forbid();

            var result = await _authService.UpdateUserAsync(userId, dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  PUT /api/auth/users/{userId}/role
        //  Admin updates user role
        // ════════════════════════════════════════════════
        [HttpPut("users/{userId}/role")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateUserRole(int userId, [FromBody] UpdateUserRoleRequestDto dto)
        {
            var result = await _authService.UpdateUserRoleAsync(userId, dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  POST /api/auth/users/{userId}/reset-password
        //  Admin resets a user's password
        // ════════════════════════════════════════════════
        [HttpPost("users/{userId}/reset-password")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AdminResetPassword(int userId, [FromBody] AdminResetPasswordDto dto)
        {
            var result = await _authService.AdminResetPasswordAsync(userId, dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  PATCH /api/auth/users/{userId}/toggle-status
        //  Admin toggles active/inactive status
        // ════════════════════════════════════════════════
        [HttpPatch("users/{userId}/toggle-status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ToggleUserStatus(int userId)
        {
            var result = await _authService.ToggleUserStatusAsync(userId, GetCurrentUserId());
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  DELETE /api/auth/users/{userId}
        //  Admin deletes user
        // ════════════════════════════════════════════════
        [HttpDelete("users/{userId}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> DeleteUser(int userId)
        {
            var result = await _authService.DeleteUserAsync(userId, GetCurrentUserId());
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  GET /api/auth/me
        //  Current authenticated user's profile
        // ════════════════════════════════════════════════
        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> Me()
        {
            var userId = GetCurrentUserId();
            var result = await _authService.GetUserByIdAsync(userId);
            if (result.Success && result.Data != null)
                return Ok(result);

            return Ok(new
            {
                userId,
                userName = User.FindFirstValue(ClaimTypes.Name),
                fullName = User.FindFirstValue("FullName"),
                email = User.FindFirstValue(ClaimTypes.Email),
                roles = User.FindAll(ClaimTypes.Role).Select(c => c.Value)
            });
        }

        // ── Helper: JWT token থেকে UserId বের করা ──────────
        private int GetCurrentUserId() =>
            int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    }
}
