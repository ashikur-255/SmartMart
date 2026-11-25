using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Product;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Application.Interfaces.Product
{
    public interface IProductService
    {
        Task<ApiResponse<List<ProductDto>>> GetAllAsync();
        Task<ApiResponse<ProductDto>> GetByIdAsync(int id);
        Task<ApiResponse<ProductSearchDto>> GetByBarcodeAsync(string barcode);   // POS এ scan করার জন্য
        Task<ApiResponse<List<ProductSearchDto>>> SearchAsync(string keyword);    // POS এ নাম দিয়ে খোঁজার জন্য
        Task<ApiResponse<List<ProductDto>>> GetLowStockAsync();                 // Low stock alert
        Task<ApiResponse<ProductDto>> CreateAsync(CreateProductDto dto);
        Task<ApiResponse<ProductDto>> UpdateAsync(int id, UpdateProductDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }
}
