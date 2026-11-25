using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.Return
{
    public class CreateSaleReturnDto
    {
        public int SaleId { get; set; }
        public RefundMethod RefundMethod { get; set; }
        public string? Reason { get; set; }
        public List<CreateSaleReturnItemDto> Items { get; set; } = new();
    }
}
