namespace SmartMart.Application.DTOs.Dashboard
{
    public class RecentOrderDto
    {
        public int Id { get; set; }
        public string OrderNo { get; set; } = string.Empty;
        public string CustomerName { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Status { get; set; } = string.Empty; // Paid, Pending, Cancelled
    }
}