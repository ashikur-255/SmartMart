using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.DTOs.Return
{
    public class CreateSaleReturnItemDto
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
    }
}
