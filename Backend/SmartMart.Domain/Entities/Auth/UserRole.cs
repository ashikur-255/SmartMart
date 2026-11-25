using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Auth
{
    /// <summary>
    /// User ↔ Role এর মাঝের সংযোগ table (Many-to-Many)
    /// </summary>
    public class UserRole
    {
        public int UserRoleId { get; set; }
        public int UserId { get; set; }
        public int RoleId { get; set; }

        // Navigation
        public ApplicationUser User { get; set; } = null!;
        public Role Role { get; set; } = null!;
    }
}
