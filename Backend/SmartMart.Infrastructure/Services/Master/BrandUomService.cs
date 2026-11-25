using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Brand;
using SmartMart.Application.DTOs.UOM;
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
//  BrandService
// ════════════════════════════════════════════════
public class BrandService : IBrandService
    {
        private readonly AppDbContext _db;
        public BrandService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<BrandDto>>> GetAllAsync()
        {
            var list = await _db.Brands
                .Select(b => new BrandDto { BrandId = b.BrandId, BrandName = b.BrandName, Description = b.Description })
                .ToListAsync();
            return ApiResponse<List<BrandDto>>.Ok(list);
        }

        public async Task<ApiResponse<BrandDto>> CreateAsync(CreateBrandDto dto)
        {
            var exists = await _db.Brands.AnyAsync(b => b.BrandName == dto.BrandName);
            if (exists) return ApiResponse<BrandDto>.Fail("এই নামে ব্র্যান্ড ইতিমধ্যে আছে।");

            var brand = new Brand { BrandName = dto.BrandName, Description = dto.Description };
            _db.Brands.Add(brand);
            await _db.SaveChangesAsync();

            return ApiResponse<BrandDto>.Ok(new BrandDto
            {
                BrandId = brand.BrandId,
                BrandName = brand.BrandName,
                Description = brand.Description
            }, "ব্র্যান্ড তৈরি হয়েছে।");
        }

        public async Task<ApiResponse<BrandDto>> UpdateAsync(int id, CreateBrandDto dto)
        {
            var brand = await _db.Brands.FindAsync(id);
            if (brand == null) return ApiResponse<BrandDto>.Fail("ব্র্যান্ড পাওয়া যায়নি।");

            brand.BrandName = dto.BrandName;
            brand.Description = dto.Description;
            await _db.SaveChangesAsync();

            return ApiResponse<BrandDto>.Ok(new BrandDto
            {
                BrandId = brand.BrandId,
                BrandName = brand.BrandName,
                Description = brand.Description
            }, "ব্র্যান্ড আপডেট হয়েছে।");
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var brand = await _db.Brands.FindAsync(id);
            if (brand == null) return ApiResponse<bool>.Fail("ব্র্যান্ড পাওয়া যায়নি।");

            var hasProducts = await _db.Products.AnyAsync(p => p.BrandId == id);
            if (hasProducts) return ApiResponse<bool>.Fail("এই ব্র্যান্ডে পণ্য আছে, মুছে ফেলা যাবে না।");

            _db.Brands.Remove(brand);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "ব্র্যান্ড মুছে ফেলা হয়েছে।");
        }
    }

    // ════════════════════════════════════════════════
    //  UOMService
    // ════════════════════════════════════════════════
    public class UOMService : IUOMService
    {
        private readonly AppDbContext _db;
        public UOMService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<UOMDto>>> GetAllAsync()
        {
            var list = await _db.UOMs
                .Select(u => new UOMDto { UOMId = u.UOMId, UOMName = u.UOMName, ShortName = u.ShortName })
                .ToListAsync();
            return ApiResponse<List<UOMDto>>.Ok(list);
        }

        public async Task<ApiResponse<UOMDto>> CreateAsync(CreateUOMDto dto)
        {
            var exists = await _db.UOMs.AnyAsync(u => u.UOMName == dto.UOMName);
            if (exists) return ApiResponse<UOMDto>.Fail("এই নামে একক (Unit) ইতিমধ্যে আছে।");

            var uom = new UOM { UOMName = dto.UOMName, ShortName = dto.ShortName };
            _db.UOMs.Add(uom);
            await _db.SaveChangesAsync();

            return ApiResponse<UOMDto>.Ok(new UOMDto
            {
                UOMId = uom.UOMId,
                UOMName = uom.UOMName,
                ShortName = uom.ShortName
            }, "একক তৈরি হয়েছে।");
        }

        public async Task<ApiResponse<UOMDto>> UpdateAsync(int id, CreateUOMDto dto)
        {
            var uom = await _db.UOMs.FindAsync(id);
            if (uom == null) return ApiResponse<UOMDto>.Fail("একক পাওয়া যায়নি।");

            uom.UOMName = dto.UOMName;
            uom.ShortName = dto.ShortName;
            await _db.SaveChangesAsync();

            return ApiResponse<UOMDto>.Ok(new UOMDto
            {
                UOMId = uom.UOMId,
                UOMName = uom.UOMName,
                ShortName = uom.ShortName
            }, "একক আপডেট হয়েছে।");
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var uom = await _db.UOMs.FindAsync(id);
            if (uom == null) return ApiResponse<bool>.Fail("একক পাওয়া যায়নি।");

            var hasProducts = await _db.Products.AnyAsync(p => p.UOMId == id);
            if (hasProducts) return ApiResponse<bool>.Fail("এই এককে পণ্য আছে, মুছে ফেলা যাবে না।");

            _db.UOMs.Remove(uom);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "একক মুছে ফেলা হয়েছে।");
        }
    }
}
