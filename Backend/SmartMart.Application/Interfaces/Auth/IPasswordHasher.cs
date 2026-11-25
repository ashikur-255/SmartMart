using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Auth
{
    /// <summary>
    /// Password Hash/Verify করার জন্য — Infrastructure layer এ implement হবে
    /// </summary>
    public interface IPasswordHasher
    {
        string Hash(string password);
        bool Verify(string password, string hash);
    }
}
