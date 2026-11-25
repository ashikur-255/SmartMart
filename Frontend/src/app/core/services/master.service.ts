import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../../models/auth.model';
import { Category, Brand, UOM, Supplier, Customer } from '../../models/master.model';

@Injectable({ providedIn: 'root' })
export class MasterService {

  constructor(private api: ApiService) {}

  // ── Category ──────────────────────────────────
  getCategories(): Observable<ApiResponse<Category[]>> {
    return this.api.get('category');
  }
  createCategory(dto: any): Observable<ApiResponse<Category>> {
    return this.api.post('category', dto);
  }
  updateCategory(id: number, dto: any): Observable<ApiResponse<Category>> {
    return this.api.put(`category/${id}`, dto);
  }
  deleteCategory(id: number): Observable<ApiResponse<boolean>> {
    return this.api.delete(`category/${id}`);
  }

  // ── Brand ─────────────────────────────────────
  getBrands(): Observable<ApiResponse<Brand[]>> {
    return this.api.get('brand');
  }
  createBrand(dto: any): Observable<ApiResponse<Brand>> {
    return this.api.post('brand', dto);
  }
  updateBrand(id: number, dto: any): Observable<ApiResponse<Brand>> {
    return this.api.put(`brand/${id}`, dto);
  }

  // ── UOM ───────────────────────────────────────
  getUOMs(): Observable<ApiResponse<UOM[]>> {
    return this.api.get('uom');
  }

  // ── Supplier ──────────────────────────────────
  getSuppliers(): Observable<ApiResponse<Supplier[]>> {
    return this.api.get('supplier');
  }
  createSupplier(dto: any): Observable<ApiResponse<Supplier>> {
    return this.api.post('supplier', dto);
  }
  updateSupplier(id: number, dto: any): Observable<ApiResponse<Supplier>> {
    return this.api.put(`supplier/${id}`, dto);
  }

  // ── Customer ──────────────────────────────────
  getCustomers(): Observable<ApiResponse<Customer[]>> {
    return this.api.get('customer');
  }
  createCustomer(dto: any): Observable<ApiResponse<Customer>> {
    return this.api.post('customer', dto);
  }
  updateCustomer(id: number, dto: any): Observable<ApiResponse<Customer>> {
    return this.api.put(`customer/${id}`, dto);
  }
}