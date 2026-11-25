using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.UOM
{
    public class UOMDto
    {
        public int UOMId { get; set; }
        public string UOMName { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
    }
}
