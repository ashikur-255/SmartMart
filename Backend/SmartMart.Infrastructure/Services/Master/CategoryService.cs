using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Category;
using SmartMart.Application.Interfaces.Master;
using SmartMart.Domain.Entities.Master;
using SmartMart.Infrastructure.Data;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace SmartMart.Infrastructure.Services.Master
{
    public class CategoryService : ICategoryService
    {
        private readonly AppDbContext _db;
        public CategoryService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<CategoryDto>>> GetAllAsync()
        {
            var list = await _db.Categories
                .Include(c => c.ParentCategory)
                .Select(c => new CategoryDto
                {
                    CategoryId = c.CategoryId,
                    CategoryName = c.CategoryName,
                    ParentCategoryId = c.ParentCategoryId,
                    ParentCategoryName = c.ParentCategory != null ? c.ParentCategory.CategoryName : null,
                    Description = c.Description,
                    IsActive = c.IsActive
                })
                .ToListAsync();

            return ApiResponse<List<CategoryDto>>.Ok(list);
        }

        public async Task<ApiResponse<CategoryDto>> GetByIdAsync(int id)
        {
            var c = await _db.Categories.Include(x => x.ParentCategory)
                .FirstOrDefaultAsync(x => x.CategoryId == id);

            if (c == null)
                return ApiResponse<CategoryDto>.Fail("ক্যাটাগরি পাওয়া যায়নি।");

            return ApiResponse<CategoryDto>.Ok(new CategoryDto
            {
                CategoryId = c.CategoryId,
                CategoryName = c.CategoryName,
                ParentCategoryId = c.ParentCategoryId,
                ParentCategoryName = c.ParentCategory?.CategoryName,
                Description = c.Description,
                IsActive = c.IsActive
            });
        }

        public async Task<ApiResponse<CategoryDto>> CreateAsync(CreateCategoryDto dto)
        {
            var exists = await _db.Categories.AnyAsync(x => x.CategoryName == dto.CategoryName);
            if (exists)
                return ApiResponse<CategoryDto>.Fail("এই নামে ক্যাটাগরি ইতিমধ্যে আছে।");

            var category = new Category
            {
                CategoryName = dto.CategoryName,
                ParentCategoryId = dto.ParentCategoryId,
                Description = dto.Description,
                IsActive = true
            };

            _db.Categories.Add(category);
            await _db.SaveChangesAsync();

            return ApiResponse<CategoryDto>.Ok(new CategoryDto
            {
                CategoryId = category.CategoryId,
                CategoryName = category.CategoryName,
                ParentCategoryId = category.ParentCategoryId,
                Description = category.Description,
                IsActive = category.IsActive
            }, "ক্যাটাগরি তৈরি হয়েছে।");
        }

        public async Task<ApiResponse<CategoryDto>> UpdateAsync(int id, UpdateCategoryDto dto)
        {
            var category = await _db.Categories.FindAsync(id);
            if (category == null)
                return ApiResponse<CategoryDto>.Fail("ক্যাটাগরি পাওয়া যায়নি।");

            category.CategoryName = dto.CategoryName;
            category.ParentCategoryId = dto.ParentCategoryId;
            category.Description = dto.Description;
            category.IsActive = dto.IsActive;

            await _db.SaveChangesAsync();

            return ApiResponse<CategoryDto>.Ok(new CategoryDto
            {
                CategoryId = category.CategoryId,
                CategoryName = category.CategoryName,
                ParentCategoryId = category.ParentCategoryId,
                Description = category.Description,
                IsActive = category.IsActive
            }, "ক্যাটাগরি আপডেট হয়েছে।");
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var category = await _db.Categories.FindAsync(id);
            if (category == null)
                return ApiResponse<bool>.Fail("ক্যাটাগরি পাওয়া যায়নি।");

            var hasProducts = await _db.Products.AnyAsync(p => p.CategoryId == id);
            if (hasProducts)
                return ApiResponse<bool>.Fail("এই ক্যাটাগরিতে পণ্য আছে, মুছে ফেলা যাবে না। আগে Inactive করুন।");

            _db.Categories.Remove(category);
            await _db.SaveChangesAsync();

            return ApiResponse<bool>.Ok(true, "ক্যাটাগরি মুছে ফেলা হয়েছে।");
        }
    }
}
