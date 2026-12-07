using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Application.DTOs.Auth.AuthDtos;
using SmartMart.Application.Common;

namespace SmartMart.Application.Interfaces.Auth
{
    public interface IAuthService
    {
        Task<ApiResponse<LoginResponseDto>> LoginAsync(LoginRequestDto dto);
        Task<ApiResponse<UserListDto>> RegisterAsync(RegisterRequestDto dto);
        Task<ApiResponse<bool>> ChangePasswordAsync(int userId, ChangePasswordRequestDto dto);
        Task<ApiResponse<List<UserListDto>>> GetAllUsersAsync(string? searchTerm = null, string? role = null, bool? isActive = null);
        Task<ApiResponse<UserListDto>> GetUserByIdAsync(int userId);
        Task<ApiResponse<UserListDto>> UpdateUserAsync(int userId, UpdateUserRequestDto dto);
        Task<ApiResponse<bool>> UpdateUserRoleAsync(int userId, UpdateUserRoleRequestDto dto);
        Task<ApiResponse<bool>> AdminResetPasswordAsync(int userId, AdminResetPasswordDto dto);
        Task<ApiResponse<bool>> ToggleUserStatusAsync(int userId, int currentUserId = 0);
        Task<ApiResponse<bool>> DeleteUserAsync(int userId, int currentUserId = 0);
    }
}
