// src/app/core/services/dashboard.service.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../../models/auth.model';

export interface DashboardStats {
  totalProducts: number;
  todaySales: number;
  todayPurchases: number;
  lowStockCount: number;
  totalCustomers: number;
  totalSuppliers: number;
  totalOrders: number;
}

export interface RecentOrder {
  id: number;
  orderNo: string;
  amount: number;
  status: string;
  customerName: string;
  createdAt: string;
}

export interface TopProduct {
  id: number;
  name: string;
  sales: number;
  category: string;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {

  constructor(private api: ApiService) {}

  // ─── Get Dashboard Stats ──────────────────────────────────
  getStats(): Observable<ApiResponse<DashboardStats>> {
    return this.api.get<ApiResponse<DashboardStats>>('dashboard/stats');
  }

  // ─── Get Recent Orders ────────────────────────────────────
  getRecentOrders(count: number = 10): Observable<ApiResponse<RecentOrder[]>> {
    return this.api.get<ApiResponse<RecentOrder[]>>('dashboard/recent-orders', { count });
  }

  // ─── Get Top Products ─────────────────────────────────────
  getTopProducts(count: number = 6): Observable<ApiResponse<TopProduct[]>> {
    return this.api.get<ApiResponse<TopProduct[]>>('dashboard/top-products', { count });
  }

  // ─── Get Sales Overview ──────────────────────────────────
  getSalesOverview(period: string = 'weekly'): Observable<ApiResponse<any>> {
    return this.api.get<ApiResponse<any>>('report/sales-overview', { period });
  }
}