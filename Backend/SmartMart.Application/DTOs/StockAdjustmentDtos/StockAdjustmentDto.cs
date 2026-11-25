using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static SmartMart.Domain.Enums.Enums;

namespace SmartMart.Application.DTOs.StockAdjustmentDtos
{
    public class StockAdjustmentDto
    {
        public int AdjustmentId { get; set; }
        public string AdjustmentNo { get; set; } = string.Empty;
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public DateTime AdjustmentDate { get; set; }
        public AdjustmentType AdjustmentType { get; set; }
        public int Quantity { get; set; }
        public int StockAfter { get; set; }
        public string? ReferenceType { get; set; }
        public string? Reason { get; set; }
        public string? Note { get; set; }
    }
}
