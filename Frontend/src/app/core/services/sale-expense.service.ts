// src/app/core/services/sale-expense.service.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../../models/auth.model';
import {
  CreateSaleReturn,
  SaleReturn,
  SaleReturnResponse,
  SaleReturnList,
  SaleReturnFilter,
  SaleReturnDetailResponse,
  SaleReturnHistory,
  ProcessRefundDto,
  RefundResponseDto,
  RefundSummaryDto,
  ReturnStatus
} from '../../models/sale.model';

@Injectable({ providedIn: 'root' })
export class SaleService {
  constructor(private api: ApiService) {}

  getAll(): Observable<ApiResponse<any[]>> {
    return this.api.get('sale');
  }

  getById(id: number): Observable<ApiResponse<any>> {
    return this.api.get(`sale/${id}`);
  }

  cancel(id: number): Observable<ApiResponse<boolean>> {
    return this.api.patch(`sale/${id}/cancel`);
  }

  payCustomerDue(dto: { customerId: number; saleId?: number; amount: number; paymentMethod: number }): Observable<ApiResponse<boolean>> {
    return this.api.post('sale/pay-due', dto);
  }
}

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  constructor(private api: ApiService) {}

  getAll(): Observable<ApiResponse<any[]>> {
    return this.api.get('expense');
  }

  getCategories(): Observable<ApiResponse<any[]>> {
    return this.api.get('expensecategory');
  }

  getCategoryOptions(): Observable<any[]> {
    return new Observable(observer => {
      this.getCategories().subscribe({
        next: (res) => {
          const payload = res?.data as any;
          const list = Array.isArray(payload)
            ? payload
            : (Array.isArray(payload?.items) ? payload.items : []);
          observer.next(list);
          observer.complete();
        },
        error: (err) => observer.error(err)
      });
    });
  }

  create(dto: any): Observable<ApiResponse<any>> {
    return this.api.post('expense', dto);
  }

  update(id: number, dto: any): Observable<ApiResponse<any>> {
    return this.api.put(`expense/${id}`, dto);
  }

  delete(id: number): Observable<ApiResponse<boolean>> {
    return this.api.delete(`expense/${id}`);
  }
}

// ── Sale Return Service ──────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class SaleReturnService {
  constructor(private api: ApiService) {}

  // ─── Get all returns ──────────────────────────────────────
  getAll(): Observable<ApiResponse<SaleReturnList[]>> {
    return this.api.get<ApiResponse<SaleReturnList[]>>('salereturn');
  }

  // ─── Get all refunds ──────────────────────────────────────
  getAllRefunds(params?: { fromDate?: string; toDate?: string; method?: number | string; search?: string }): Observable<ApiResponse<any[]>> {
    return this.api.get<ApiResponse<any[]>>('refund', params);
  }

  // ─── Get refund by ID ─────────────────────────────────────
  getRefundById(id: number): Observable<ApiResponse<any>> {
    return this.api.get<ApiResponse<any>>(`refund/${id}`);
  }

  // ─── Get return by ID ─────────────────────────────────────
  getById(id: number): Observable<ApiResponse<SaleReturnDetailResponse>> {
    return this.api.get<ApiResponse<SaleReturnDetailResponse>>(`salereturn/${id}`);
  }

  // ─── Create return ────────────────────────────────────────
  create(dto: CreateSaleReturn | any): Observable<ApiResponse<SaleReturnResponse>> {
    return this.api.post<ApiResponse<SaleReturnResponse>>('salereturn', dto);
  }

  // ─── Get filtered returns ─────────────────────────────────
  getFiltered(filter: SaleReturnFilter): Observable<ApiResponse<any>> {
    return this.api.post('salereturn/filter', filter);
  }

  // ─── Update status ────────────────────────────────────────
  updateStatus(id: number, status: ReturnStatus, note?: string): Observable<ApiResponse<boolean>> {
    return this.api.patch(`salereturn/${id}/status`, { status, note });
  }

  // ─── Process refund ───────────────────────────────────────
  processRefund(dto: ProcessRefundDto): Observable<ApiResponse<RefundResponseDto>> {
    return this.api.post<ApiResponse<RefundResponseDto>>('refund/process', dto);
  }

  // ─── Process cash refund ──────────────────────────────────
  processCashRefund(id: number): Observable<ApiResponse<RefundResponseDto>> {
    return this.api.post<ApiResponse<RefundResponseDto>>(`refund/${id}/cash-refund`, {});
  }

  // ─── Process store credit ─────────────────────────────────
  processStoreCredit(id: number): Observable<ApiResponse<boolean>> {
    return this.api.post<ApiResponse<boolean>>(`refund/${id}/store-credit`, {});
  }

  // ─── Get refund summary ───────────────────────────────────
  getRefundSummary(fromDate?: string, toDate?: string): Observable<ApiResponse<RefundSummaryDto>> {
    return this.api.get<ApiResponse<RefundSummaryDto>>('refund/summary', { fromDate, toDate });
  }

  // ─── Soft delete ──────────────────────────────────────────
  delete(id: number): Observable<ApiResponse<boolean>> {
    return this.api.delete(`salereturn/${id}`);
  }

  // ─── Get history ──────────────────────────────────────────
  getHistory(id: number): Observable<ApiResponse<SaleReturnHistory[]>> {
    return this.api.get<ApiResponse<SaleReturnHistory[]>>(`salereturn/${id}/history`);
  }

  // ─── Get summary ──────────────────────────────────────────
  getSummary(fromDate?: string, toDate?: string): Observable<ApiResponse<any>> {
    return this.api.get('salereturn/summary', { fromDate, toDate });
  }
}