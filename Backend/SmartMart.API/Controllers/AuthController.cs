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
        //  POST /api/auth/register
        //  শুধু Admin নতুন User (Cashier) বানাতে পারবে
        // ════════════════════════════════════════════════
        [HttpPost("register")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Register([FromBody] RegisterRequestDto dto)
        {
            var result = await _authService.RegisterAsync(dto);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  POST /api/auth/change-password
        //  Login করা যে কেউ নিজের পাসওয়ার্ড বদলাতে পারবে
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
        //  শুধু Admin সব ইউজারের তালিকা দেখতে পারবে
        // ════════════════════════════════════════════════
        [HttpGet("users")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> GetAllUsers()
        {
            var result = await _authService.GetAllUsersAsync();
            return Ok(result);
        }

        // ════════════════════════════════════════════════
        //  PATCH /api/auth/users/{userId}/toggle-status
        //  Admin কোনো Cashier-কে Active/Inactive করতে পারবে
        // ════════════════════════════════════════════════
        [HttpPatch("users/{userId}/toggle-status")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> ToggleUserStatus(int userId)
        {
            var result = await _authService.ToggleUserStatusAsync(userId);
            return result.Success ? Ok(result) : BadRequest(result);
        }

        // ════════════════════════════════════════════════
        //  GET /api/auth/me
        //  বর্তমান Login করা ইউজারের তথ্য দেখাবে (Token verify test)
        // ════════════════════════════════════════════════
        [HttpGet("me")]
        [Authorize]
        public IActionResult Me()
        {
            return Ok(new
            {
                userId = GetCurrentUserId(),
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
