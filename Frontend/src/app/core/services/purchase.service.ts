// src/app/core/services/purchase.service.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../../models/auth.model';

@Injectable({ providedIn: 'root' })
export class PurchaseService {

  constructor(private api: ApiService) {}

  // ─── Purchase ──────────────────────────────────────────────
  getAll(): Observable<ApiResponse<any[]>> {
    return this.api.get('purchase');
  }

  getById(id: number): Observable<ApiResponse<any>> {
    return this.api.get(`purchase/${id}`);
  }

  create(dto: any): Observable<ApiResponse<any>> {
    return this.api.post('purchase', dto);
  }

  update(id: number, dto: any): Observable<ApiResponse<any>> {
    return this.api.put(`purchase/${id}`, dto);
  }

  cancelPurchase(id: number): Observable<ApiResponse<boolean>> {
    return this.api.patch(`purchase/${id}/cancel`, {});
  }

  paySupplierDue(dto: any): Observable<ApiResponse<boolean>> {
    return this.api.post('purchase/pay-due', dto);
  }

  getPaymentHistory(purchaseId?: number): Observable<ApiResponse<any[]>> {
    const params: any = {};
    if (purchaseId) {
      params.purchaseId = purchaseId;
    }
    return this.api.get('purchase/payment-history', params);
  }

  // ─── Purchase Return ───────────────────────────────────────
  getAllReturns(): Observable<ApiResponse<any[]>> {
    return this.api.get('purchasereturn');
  }

  getReturnById(id: number): Observable<ApiResponse<any>> {
    return this.api.get(`purchasereturn/${id}`);
  }

  createReturn(dto: any): Observable<ApiResponse<any>> {
    return this.api.post('purchasereturn', dto);
  }

  updateReturnStatus(id: number, status: number, note?: string): Observable<ApiResponse<boolean>> {
    return this.api.patch(`purchasereturn/${id}/status`, { status, note });
  }

  processReturnRefund(id: number): Observable<ApiResponse<boolean>> {
    return this.api.post(`purchasereturn/${id}/process-refund`, {});
  }

  deleteReturn(id: number): Observable<ApiResponse<boolean>> {
    return this.api.delete(`purchasereturn/${id}`);
  }

  restoreReturn(id: number): Observable<ApiResponse<boolean>> {
    return this.api.post(`purchasereturn/${id}/restore`, {});
  }

  getReturnHistory(id: number): Observable<ApiResponse<any[]>> {
    return this.api.get(`purchasereturn/${id}/history`);
  }

  addReturnNote(id: number, note: string): Observable<ApiResponse<boolean>> {
    return this.api.post(`purchasereturn/${id}/note`, { note });
  }

  validateReturn(purchaseId: number, items: any[]): Observable<ApiResponse<boolean>> {
    return this.api.post('purchasereturn/validate', { purchaseId, items });
  }
}