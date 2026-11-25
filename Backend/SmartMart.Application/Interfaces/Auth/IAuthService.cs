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
        Task<ApiResponse<List<UserListDto>>> GetAllUsersAsync();
        Task<ApiResponse<bool>> ToggleUserStatusAsync(int userId);
    }
}
