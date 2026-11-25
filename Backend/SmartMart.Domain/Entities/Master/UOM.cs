using SmartMart.Domain.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Domain.Entities.Master
{
    /// <summary>
    /// Unit Of Measurement — Piece, Kg, Liter ইত্যাদি
    /// </summary>
    public class UOM : BaseEntity
    {
        public int UOMId { get; set; }
        public string UOMName { get; set; } = string.Empty;     // Piece
        public string ShortName { get; set; } = string.Empty;   // Pcs

        // Navigation
        public ICollection<Product.Product> Products { get; set; } = [];
    }
}
