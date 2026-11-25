// src/app/core/services/audit.service.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from './api.service';
import { 
  AuditLog, 
  AuditSummary, 
  AuditDetail,
  PaginatedAuditResponse,
  AuditFilter,
  AuditActionSummary,
  AuditEntitySummary
} from '../../models/audit.model';

@Injectable({ providedIn: 'root' })
export class AuditService {

  constructor(private api: ApiService) {}

  // ─── Get Paginated History ──────────────────────────────────
  getHistory(filter: AuditFilter): Observable<any> {
    const params: any = {};

    if (filter.page) params.page = filter.page;
    if (filter.pageSize) params.pageSize = filter.pageSize;
    if (filter.entityType !== undefined && filter.entityType !== null) {
      params.entityType = filter.entityType;
    }
    if (filter.entityId) params.entityId = filter.entityId;
    if (filter.action !== undefined && filter.action !== null) {
      params.action = filter.action;
    }
    if (filter.fromDate) params.fromDate = filter.fromDate;
    if (filter.toDate) params.toDate = filter.toDate;
    if (filter.performedBy) params.performedBy = filter.performedBy;
    if (filter.searchTerm) params.searchTerm = filter.searchTerm;

    return this.api.get<any>('audit', params).pipe(
      map((res: any) => {
        if (res && res.success && res.data) {
          let items: any[] = [];
          let totalCount = 0;
          let page = 1;
          let pageSize = 50;
          let totalPages = 1;
          let hasNext = false;
          let hasPrevious = false;

          if (res.data.items && Array.isArray(res.data.items)) {
            items = res.data.items;
            totalCount = res.data.totalCount || 0;
            page = res.data.page || 1;
            pageSize = res.data.pageSize || 50;
            totalPages = res.data.totalPages || 1;
            hasNext = res.data.hasNext || false;
            hasPrevious = res.data.hasPrevious || false;
          } else if (Array.isArray(res.data)) {
            items = res.data;
            totalCount = res.totalCount || items.length;
            page = res.page || 1;
            pageSize = res.pageSize || 50;
            totalPages = res.totalPages || 1;
          } else if (res.data && typeof res.data === 'object') {
            if (res.data.auditLogId || res.data.entityType) {
              items = [res.data];
              totalCount = 1;
              page = 1;
              pageSize = 50;
              totalPages = 1;
            }
          }

          return {
            success: true,
            data: items,
            totalCount: totalCount,
            page: page,
            pageSize: pageSize,
            totalPages: totalPages,
            hasNext: hasNext,
            hasPrevious: hasPrevious
          };
        }
        return res;
      })
    );
  }

  // ─── Get Entity History ─────────────────────────────────────
  getEntityHistory(entityType: string, entityId: number, limit: number = 50): Observable<any> {
    return this.api.get<any>(`audit/entity/${entityType}/${entityId}`, { limit });
  }

  // ─── Get Recent Activity ────────────────────────────────────
  getRecent(limit: number = 50): Observable<any> {
    return this.api.get<any>('audit/recent', { limit });
  }

  // ─── Get Summary ────────────────────────────────────────────
  getSummary(): Observable<any> {
    return this.api.get<any>('audit/summary').pipe(
      map((res: any) => {
        if (res && res.success && res.data) {
          return {
            success: true,
            data: {
              totalActivities: res.data.totalActivities || 0,
              todayActivities: res.data.todayActivities || 0,
              weekActivities: res.data.weekActivities || 0,
              monthActivities: res.data.monthActivities || 0,
              byEntityType: res.data.byEntityType || {},
              byAction: res.data.byAction || {}
            }
          };
        }
        return res;
      })
    );
  }

  // ─── Get Detail ─────────────────────────────────────────────
  getDetail(id: number): Observable<any> {
    return this.api.get<any>(`audit/${id}`).pipe(
      map((res: any) => {
        if (res && res.success && res.data) {
          const log = res.data;
          return {
            success: true,
            data: {
              auditLogId: log.auditLogId || log.id,
              entityType: log.entityType,
              entityId: log.entityId,
              action: log.action,
              performedBy: log.performedBy || log.user || 'System',
              ipAddress: log.ipAddress,
              userAgent: log.userAgent,
              changedFields: log.changedFields,
              additionalInfo: log.additionalInfo,
              oldValue: log.oldValue,
              newValue: log.newValue,
              createdAt: log.createdAt || log.createdDate
            }
          };
        }
        return res;
      })
    );
  }

  // ─── Get Date Range Activity ────────────────────────────────
  getByDateRange(from: string, to: string, limit: number = 100): Observable<any> {
    return this.api.get<any>('audit/date-range', { from, to, limit });
  }

  // ─── Get Action Summary ─────────────────────────────────────
  getActionSummary(from?: string, to?: string): Observable<any> {
    const params: any = {};
    if (from) params.from = from;
    if (to) params.to = to;
    return this.api.get<any>('audit/action-summary', params);
  }

  // ─── Get Entity Summary ─────────────────────────────────────
  getEntitySummary(entityType?: string): Observable<any> {
    const params: any = {};
    if (entityType) params.entityType = entityType;
    return this.api.get<any>('audit/entity-summary', params);
  }

  // ─── Get Sale History ──────────────────────────────────────
  getSaleHistory(saleId: number, limit: number = 50): Observable<any> {
    return this.api.get<any>(`audit/sale/${saleId}`, { limit });
  }

  // ─── Get Purchase History ──────────────────────────────────
  getPurchaseHistory(purchaseId: number, limit: number = 50): Observable<any> {
    return this.api.get<any>(`audit/purchase/${purchaseId}`, { limit });
  }

  // ─── Get Today Count ────────────────────────────────────────
  getTodayCount(): Observable<any> {
    return this.api.get<any>('audit/today-count');
  }

  // ─── Get Dashboard Stats ────────────────────────────────────
  getDashboardStats(): Observable<any> {
    return this.api.get<any>('audit/dashboard-stats');
  }
}