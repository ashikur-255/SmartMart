// src/app/models/audit.model.ts

// ─── Enums ──────────────────────────────────────────────────────

export enum EntityType {
  Sale = 0,
  Purchase = 1,
  Payment = 2,
  SaleReturn = 3,
  Expense = 4,
  Product = 5,
  Customer = 6,
  Supplier = 7,
  StockAdjustment = 8,
  Category = 9,
  Brand = 10,
  UOM = 11,
  User = 12,
  Role = 13,
  ExpenseCategory = 14
}

export enum AuditAction {
  Created = 0,
  Updated = 1,
  Deleted = 2,
  StatusChanged = 3,
  Paid = 4,
  Refunded = 5,
  StockAdjusted = 6,
  Approved = 7,
  Rejected = 8,
  Received = 9,
  Cancelled = 10,
  Hold = 11,
  Completed = 12
}

// ─── Interfaces ──────────────────────────────────────────────────

export interface AuditLog {
  auditLogId: number;
  entityType: number;
  entityId: number;
  action: number;
  performedBy: string;
  ipAddress?: string;
  userAgent?: string;
  changedFields?: string;
  additionalInfo?: string;
  oldValue?: string;
  newValue?: string;
  createdAt: string;
}

export interface AuditSummary {
  totalActivities: number;
  todayActivities: number;
  weekActivities: number;
  monthActivities: number;
  byEntityType: { [key: string]: number };
  byAction: { [key: string]: number };
}

// ✅ AuditDetail Interface
export interface AuditDetail {
  log: AuditLog;
  entitySummary?: string;
}

// ✅ PaginatedAuditResponse Interface
export interface PaginatedAuditResponse {
  items: AuditLog[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

// ✅ AuditActionSummary Interface
export interface AuditActionSummary {
  action: number;
  actionName: string;
  count: number;
}

// ✅ AuditEntitySummary Interface
export interface AuditEntitySummary {
  entityType: number;
  entityTypeName: string;
  count: number;
  entityId: number;
  lastActivity: string;
}

export interface AuditFilter {
  entityType?: number;
  entityId?: number;
  action?: number;
  fromDate?: string;
  toDate?: string;
  performedBy?: string;
  searchTerm?: string;
  page: number;
  pageSize: number;
}

// ─── Helper Functions ──────────────────────────────────────────

export const EntityTypeLabels: Record<number, string> = {
  0: '🧾 Sale',
  1: '🛒 Purchase',
  2: '💳 Payment',
  3: '🔄 Return',
  4: '💰 Expense',
  5: '📦 Product',
  6: '👤 Customer',
  7: '🏢 Supplier',
  8: '📊 Stock Adjustment',
  9: '📁 Category',
  10: '🏷️ Brand',
  11: '📐 UOM',
  12: '👤 User',
  13: '🔑 Role',
  14: '📂 Expense Category'
};

export const ActionLabels: Record<number, string> = {
  0: '➕ Created',
  1: '✏️ Updated',
  2: '🗑️ Deleted',
  3: '🔄 Status Changed',
  4: '💳 Paid',
  5: '↩️ Refunded',
  6: '📊 Stock Adjusted',
  7: '✅ Approved',
  8: '❌ Rejected',
  9: '📦 Received',
  10: '❌ Cancelled',
  11: '⏸️ Hold',
  12: '✅ Completed'
};

export const ActionColors: Record<number, string> = {
  0: '#22c55e',
  1: '#3b82f6',
  2: '#ef4444',
  3: '#f59e0b',
  4: '#22c55e',
  5: '#f59e0b',
  6: '#3b82f6',
  7: '#22c55e',
  8: '#ef4444',
  9: '#06b6d4',
  10: '#ef4444',
  11: '#f59e0b',
  12: '#22c55e'
};

export const ActionIcons: Record<number, string> = {
  0: 'add_circle',
  1: 'edit',
  2: 'delete',
  3: 'swap_horiz',
  4: 'payments',
  5: 'currency_exchange',
  6: 'inventory',
  7: 'check_circle',
  8: 'cancel',
  9: 'inbox',
  10: 'block',
  11: 'pause_circle',
  12: 'done_all'
};

// ─── Helper Functions ──────────────────────────────────────────

export function getEntityTypeLabel(entityType: number): string {
  return EntityTypeLabels[entityType] || `Entity ${entityType}`;
}

export function getActionLabel(action: number): string {
  return ActionLabels[action] || `Action ${action}`;
}

export function getActionColor(action: number): string {
  return ActionColors[action] || '#94a3b8';
}

export function getActionIcon(action: number): string {
  return ActionIcons[action] || 'info';
}

export function getEntityTypes(): number[] {
  return Object.values(EntityType).filter(v => typeof v === 'number') as number[];
}

export function getAuditActions(): number[] {
  return Object.values(AuditAction).filter(v => typeof v === 'number') as number[];
}