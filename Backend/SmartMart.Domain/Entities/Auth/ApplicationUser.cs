using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Auth
{
    public class ApplicationUser : BaseEntity
    {
        public int UserId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Address { get; set; }
        public string UserName { get; set; } = string.Empty; //must be unique
        public string PasswordHash { get; set; } = string.Empty;
        public bool IsActive { get; set; } = false;

        // Navigation
        public ICollection<UserRole> UserRoles { get; set; } = [];
    }
}
