using Microsoft.EntityFrameworkCore;
using SmartMart.Application.Common;
using SmartMart.Application.DTOs.Customer;
using SmartMart.Application.DTOs.Supplier;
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
    // ════════════════════════════════════════════════
    //  SupplierService
    // ════════════════════════════════════════════════
    public class SupplierService : ISupplierService
    {
        private readonly AppDbContext _db;
        public SupplierService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<SupplierDto>>> GetAllAsync()
        {
            var list = await _db.Suppliers.Select(s => new SupplierDto
            {
                SupplierId = s.SupplierId,
                SupplierName = s.SupplierName,
                Phone = s.Phone,
                Email = s.Email,
                Address = s.Address,
                OpeningDue = s.OpeningDue,
                CurrentDue = s.CurrentDue
            }).ToListAsync();

            return ApiResponse<List<SupplierDto>>.Ok(list);
        }

        public async Task<ApiResponse<SupplierDto>> GetByIdAsync(int id)
        {
            var s = await _db.Suppliers.FindAsync(id);
            if (s == null) return ApiResponse<SupplierDto>.Fail("সরবরাহকারী পাওয়া যায়নি।");

            return ApiResponse<SupplierDto>.Ok(new SupplierDto
            {
                SupplierId = s.SupplierId,
                SupplierName = s.SupplierName,
                Phone = s.Phone,
                Email = s.Email,
                Address = s.Address,
                OpeningDue = s.OpeningDue,
                CurrentDue = s.CurrentDue
            });
        }

        public async Task<ApiResponse<SupplierDto>> CreateAsync(CreateSupplierDto dto)
        {
            var supplier = new Supplier
            {
                SupplierName = dto.SupplierName,
                Phone = dto.Phone,
                Email = dto.Email,
                Address = dto.Address,
                OpeningDue = dto.OpeningDue,
                CurrentDue = dto.OpeningDue
                // 👆 শুরুতে CurrentDue = OpeningDue (এখনো কোনো payment হয়নি)
            };

            _db.Suppliers.Add(supplier);
            await _db.SaveChangesAsync();

            return ApiResponse<SupplierDto>.Ok(new SupplierDto
            {
                SupplierId = supplier.SupplierId,
                SupplierName = supplier.SupplierName,
                Phone = supplier.Phone,
                Email = supplier.Email,
                Address = supplier.Address,
                OpeningDue = supplier.OpeningDue,
                CurrentDue = supplier.CurrentDue
            }, "সরবরাহকারী যোগ হয়েছে।");
        }

        public async Task<ApiResponse<SupplierDto>> UpdateAsync(int id, UpdateSupplierDto dto)
        {
            var supplier = await _db.Suppliers.FindAsync(id);
            if (supplier == null) return ApiResponse<SupplierDto>.Fail("সরবরাহকারী পাওয়া যায়নি।");

            supplier.SupplierName = dto.SupplierName;
            supplier.Phone = dto.Phone;
            supplier.Email = dto.Email;
            supplier.Address = dto.Address;
            await _db.SaveChangesAsync();

            return ApiResponse<SupplierDto>.Ok(new SupplierDto
            {
                SupplierId = supplier.SupplierId,
                SupplierName = supplier.SupplierName,
                Phone = supplier.Phone,
                Email = supplier.Email,
                Address = supplier.Address,
                OpeningDue = supplier.OpeningDue,
                CurrentDue = supplier.CurrentDue
            }, "সরবরাহকারী আপডেট হয়েছে।");
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var supplier = await _db.Suppliers.FindAsync(id);
            if (supplier == null) return ApiResponse<bool>.Fail("সরবরাহকারী পাওয়া যায়নি।");

            var hasPurchase = await _db.Purchases.AnyAsync(p => p.SupplierId == id);
            if (hasPurchase) return ApiResponse<bool>.Fail("এই সরবরাহকারীর ক্রয় রেকর্ড আছে, মুছে ফেলা যাবে না।");

            _db.Suppliers.Remove(supplier);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "সরবরাহকারী মুছে ফেলা হয়েছে।");
        }
    }

    // ════════════════════════════════════════════════
    //  CustomerService
    // ════════════════════════════════════════════════
    public class CustomerService : ICustomerService
    {
        private readonly AppDbContext _db;
        public CustomerService(AppDbContext db) => _db = db;

        public async Task<ApiResponse<List<CustomerDto>>> GetAllAsync()
        {
            var list = await _db.Customers.Select(c => new CustomerDto
            {
                CustomerId = c.CustomerId,
                CustomerName = c.CustomerName,
                Phone = c.Phone,
                Email = c.Email,
                Address = c.Address,
                OpeningDue = c.OpeningDue,
                CurrentDue = c.CurrentDue
            }).ToListAsync();

            return ApiResponse<List<CustomerDto>>.Ok(list);
        }

        public async Task<ApiResponse<CustomerDto>> GetByIdAsync(int id)
        {
            var c = await _db.Customers.FindAsync(id);
            if (c == null) return ApiResponse<CustomerDto>.Fail("গ্রাহক পাওয়া যায়নি।");

            return ApiResponse<CustomerDto>.Ok(new CustomerDto
            {
                CustomerId = c.CustomerId,
                CustomerName = c.CustomerName,
                Phone = c.Phone,
                Email = c.Email,
                Address = c.Address,
                OpeningDue = c.OpeningDue,
                CurrentDue = c.CurrentDue
            });
        }

        public async Task<ApiResponse<CustomerDto>> CreateAsync(CreateCustomerDto dto)
        {
            var customer = new Customer
            {
                CustomerName = dto.CustomerName,
                Phone = dto.Phone,
                Email = dto.Email,
                Address = dto.Address,
                OpeningDue = dto.OpeningDue,
                CurrentDue = dto.OpeningDue
            };

            _db.Customers.Add(customer);
            await _db.SaveChangesAsync();

            return ApiResponse<CustomerDto>.Ok(new CustomerDto
            {
                CustomerId = customer.CustomerId,
                CustomerName = customer.CustomerName,
                Phone = customer.Phone,
                Email = customer.Email,
                Address = customer.Address,
                OpeningDue = customer.OpeningDue,
                CurrentDue = customer.CurrentDue
            }, "গ্রাহক যোগ হয়েছে।");
        }

        public async Task<ApiResponse<CustomerDto>> UpdateAsync(int id, UpdateCustomerDto dto)
        {
            var customer = await _db.Customers.FindAsync(id);
            if (customer == null) return ApiResponse<CustomerDto>.Fail("গ্রাহক পাওয়া যায়নি।");

            customer.CustomerName = dto.CustomerName;
            customer.Phone = dto.Phone;
            customer.Email = dto.Email;
            customer.Address = dto.Address;
            await _db.SaveChangesAsync();

            return ApiResponse<CustomerDto>.Ok(new CustomerDto
            {
                CustomerId = customer.CustomerId,
                CustomerName = customer.CustomerName,
                Phone = customer.Phone,
                Email = customer.Email,
                Address = customer.Address,
                OpeningDue = customer.OpeningDue,
                CurrentDue = customer.CurrentDue
            }, "গ্রাহক আপডেট হয়েছে।");
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            var customer = await _db.Customers.FindAsync(id);
            if (customer == null) return ApiResponse<bool>.Fail("গ্রাহক পাওয়া যায়নি।");

            var hasSale = await _db.Sales.AnyAsync(s => s.CustomerId == id);
            if (hasSale) return ApiResponse<bool>.Fail("এই গ্রাহকের বিক্রয় রেকর্ড আছে, মুছে ফেলা যাবে না।");

            _db.Customers.Remove(customer);
            await _db.SaveChangesAsync();
            return ApiResponse<bool>.Ok(true, "গ্রাহক মুছে ফেলা হয়েছে।");
        }
    }
}
