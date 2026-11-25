using SmartMart.Domain.Entities.Auth;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Auth
{
    public interface IJwtTokenGenerator
    {
        (string token, DateTime expiresAt) GenerateToken(ApplicationUser user, List<string> roles);
    }

}
