import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import { ApiResponse } from '../../models/auth.model';
import { Product } from '../../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {

  constructor(private api: ApiService) {}

  private normalizeProduct(product: any): Product {
    const stockValue = this.getStockValue(product);
    const reorderLevel = Number(product?.reorderLevel ?? 0);

    return {
      ...product,
      currentStockQty: Number(stockValue) || 0,
      reorderLevel,
      isLowStock: Boolean(product?.isLowStock ?? (Number(stockValue) || 0) <= reorderLevel)
    } as Product;
  }

  private getStockValue(product: any): number {
    return Number(
      product?.currentStockQty ??
      product?.stockQty ??
      product?.currentStock ??
      product?.stock ??
      product?.availableStock ??
      product?.quantity ??
      0
    );
  }

  private buildStockPayload(dto: any): any {
    const stockValue = this.getStockValue(dto);
    return {
      ...dto,
      currentStockQty: stockValue,
      stockQty: stockValue,
      currentStock: stockValue,
      stock: stockValue
    };
  }

  // ─── Error Handler ──────────────────────────────────────────
  private handleError(error: any): Observable<never> {
    console.error('❌ Product Service Error:', error);
    
    let errorMessage = 'An error occurred. Please try again.';
    
    if (error.error?.message) {
      errorMessage = error.error.message;
    } else if (error.error?.errors) {
      const messages = Object.values(error.error.errors).flat();
      errorMessage = messages.join(', ');
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    console.error('❌ Error Message:', errorMessage);
    return throwError(() => ({ ...error, message: errorMessage }));
  }

  // ─── Get All ────────────────────────────────────────────────
  getAll(): Observable<ApiResponse<Product[]>> {
    return this.api.get<ApiResponse<any[]>>('product').pipe(
      map(res => ({ 
        ...res, 
        data: (res.data ?? []).map(p => this.normalizeProduct(p)) 
      })),
      catchError((err) => this.handleError(err))
    );
  }

  // ─── Get By ID ─────────────────────────────────────────────
  getById(id: number): Observable<ApiResponse<Product>> {
    return this.api.get<ApiResponse<any>>(`product/${id}`).pipe(
      map(res => ({ 
        ...res, 
        data: this.normalizeProduct(res.data) 
      })),
      catchError((err) => this.handleError(err))
    );
  }

  // ─── Get Low Stock ──────────────────────────────────────────
  getLowStock(): Observable<ApiResponse<Product[]>> {
    return this.api.get<ApiResponse<any[]>>('product/low-stock').pipe(
      map(res => ({ 
        ...res, 
        data: (res.data ?? []).map(p => this.normalizeProduct(p)) 
      })),
      catchError((err) => this.handleError(err))
    );
  }

  // ─── Create ─────────────────────────────────────────────────
  create(data: any): Observable<ApiResponse<any>> {
    console.log('📤 PRODUCT CREATE - Request Data:', JSON.stringify(data, null, 2));
    
    const payload = {
      productName: data.productName || '',
      categoryId: Number(data.categoryId) || 0,
      brandId: Number(data.brandId) || 0,
      uomId: Number(data.uomId) || 0,
      supplierId: Number(data.supplierId) || 0,
      barcode: data.barcode || '',
      sku: data.sku || '',
      costPrice: Number(data.costPrice) || 0,
      sellingPrice: Number(data.sellingPrice) || 0,
      wholesalePrice: data.wholesalePrice ? Number(data.wholesalePrice) : null,
      mrp: data.mrp ? Number(data.mrp) : null,
      currentStockQty: Number(data.currentStockQty) || 0,
      reorderLevel: Number(data.reorderLevel) || 0,
      imageUrl: data.imageUrl || '',
      hasExpiry: data.hasExpiry || false
    };

    console.log('📤 PRODUCT CREATE - Final Payload:', JSON.stringify(payload, null, 2));
    
    return this.api.post<ApiResponse<any>>('product', payload).pipe(
      map(res => {
        console.log('✅ PRODUCT CREATE - Response:', res);
        return res;
      }),
      catchError((err) => this.handleError(err))
    );
  }

  // ─── Update ─────────────────────────────────────────────────
  update(id: number, data: any): Observable<ApiResponse<Product>> {
    console.log(`📤 PRODUCT UPDATE ${id} - Data:`, JSON.stringify(data, null, 2));
    
    const payload = {
      productName: data.productName || '',
      categoryId: Number(data.categoryId) || 0,
      brandId: Number(data.brandId) || 0,
      uomId: Number(data.uomId) || 0,
      supplierId: Number(data.supplierId) || 0,
      barcode: data.barcode || '',
      sku: data.sku || '',
      costPrice: Number(data.costPrice) || 0,
      sellingPrice: Number(data.sellingPrice) || 0,
      wholesalePrice: data.wholesalePrice ? Number(data.wholesalePrice) : null,
      mrp: data.mrp ? Number(data.mrp) : null,
      currentStockQty: Number(data.currentStockQty) || 0,
      reorderLevel: Number(data.reorderLevel) || 0,
      imageUrl: data.imageUrl || '',
      hasExpiry: data.hasExpiry || false,
      isActive: data.isActive !== undefined ? data.isActive : true
    };

    return this.api.put<ApiResponse<Product>>(`product/${id}`, payload).pipe(
      map(res => {
        console.log(`✅ PRODUCT UPDATE ${id} - Response:`, res);
        return res;
      }),
      catchError((err) => this.handleError(err))
    );
  }

  // ─── Delete ─────────────────────────────────────────────────
  delete(id: number): Observable<ApiResponse<boolean>> {
    return this.api.delete<ApiResponse<boolean>>(`product/${id}`).pipe(
      catchError((err) => this.handleError(err))
    );
  }
}