// src/app/components/audit/audit-log.component.ts

import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { Subject, takeUntil, finalize } from 'rxjs';
import { AuditService } from '../../core/services/audit.service';
import { ToastService } from '../../core/services/toast.service';
import {
  AuditLog, AuditFilter, AuditSummary,
  getEntityTypes, getAuditActions,
  getEntityTypeLabel,
  getActionLabel, getActionColor, getActionIcon
} from '../../models/audit.model';
import { TimeAgoPipe } from '../../shared/pipes/time-ago.pipe';
import { AuditDetailComponent } from './audit-detail.component';

interface EntityCard {
  id: number;
  name: string;
  icon: string;
  color: string;
  count: number;
  description: string;
}

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatNativeDateModule,
    MatProgressSpinnerModule, MatTooltipModule, MatChipsModule,
    MatDialogModule, TimeAgoPipe
  ],
  templateUrl: './audit-log.component.html',
  styleUrls: ['./audit-log.component.css']
})
export class AuditLogComponent implements OnInit, OnDestroy {
  
  // ─── Data Properties ────────────────────────────────────────
  logs: AuditLog[] = [];
  loading = false;
  summary: AuditSummary | null = null;
  today = new Date().toISOString().split('T')[0];

  // ─── Filters ─────────────────────────────────────────────────
  filters: AuditFilter = {
    page: 1,
    pageSize: 50
  };

  // ─── Pagination ──────────────────────────────────────────────
  currentPage = 1;
  totalPages = 1;
  totalCount = 0;
  pageSize = 50;
  hasNext = false;
  hasPrevious = false;

  // ─── Table Configuration ─────────────────────────────────────
  displayedColumns: string[] = ['entity', 'action', 'user', 'changes', 'ipAddress', 'time', 'actions'];
  
  // ─── Dropdown Options ────────────────────────────────────────
  entityTypes = getEntityTypes();
  auditActions = getAuditActions();
  getEntityTypeLabel = getEntityTypeLabel;
  getActionLabel = getActionLabel;
  getActionColor = getActionColor;
  getActionIcon = getActionIcon;
  
  // ─── Selected Entity for Filter ─────────────────────────────
  selectedEntityType: string | null = null;
  
  Math = Math;
  private destroy$ = new Subject<void>();

  // ─── Entity Cards Configuration ─────────────────────────────
  entityCards: EntityCard[] = [
    { id: 0, name: 'Sale', icon: 'receipt_long', color: '#22c55e', count: 0, description: 'Sales transactions' },
    { id: 1, name: 'Purchase', icon: 'shopping_cart', color: '#3b82f6', count: 0, description: 'Purchase orders' },
    { id: 2, name: 'Payment', icon: 'payments', color: '#8b5cf6', count: 0, description: 'Payment transactions' },
    { id: 3, name: 'Sale Return', icon: 'undo', color: '#f59e0b', count: 0, description: 'Sales returns' },
    { id: 4, name: 'Expense', icon: 'money_off', color: '#ef4444', count: 0, description: 'Expense records' },
    { id: 5, name: 'Product', icon: 'inventory_2', color: '#06b6d4', count: 0, description: 'Product management' },
    { id: 6, name: 'Customer', icon: 'person', color: '#ec4899', count: 0, description: 'Customer management' },
    { id: 7, name: 'Supplier', icon: 'business', color: '#14b8a6', count: 0, description: 'Supplier management' },
    { id: 8, name: 'Stock', icon: 'swap_horiz', color: '#f97316', count: 0, description: 'Stock adjustments' },
    { id: 9, name: 'Category', icon: 'folder', color: '#8b5cf6', count: 0, description: 'Categories' },
    { id: 10, name: 'Brand', icon: 'label', color: '#f59e0b', count: 0, description: 'Brands' },
    { id: 11, name: 'UOM', icon: 'straighten', color: '#06b6d4', count: 0, description: 'Units of Measurement' },
    { id: 12, name: 'User', icon: 'person', color: '#ec4899', count: 0, description: 'User management' },
    { id: 13, name: 'Role', icon: 'vpn_key', color: '#8b5cf6', count: 0, description: 'Role management' },
    { id: 14, name: 'Expense Category', icon: 'category', color: '#ef4444', count: 0, description: 'Expense categories' }
  ];

  // ─── Entity Display Maps ────────────────────────────────────
  private readonly entityDisplayMap: Record<number, string> = {
    0: 'Sale',
    1: 'Purchase',
    2: 'Payment',
    3: 'Sale Return',
    4: 'Expense',
    5: 'Product',
    6: 'Customer',
    7: 'Supplier',
    8: 'Stock',
    9: 'Category',
    10: 'Brand',
    11: 'UOM',
    12: 'User',
    13: 'Role',
    14: 'Expense Category'
  };

  private readonly entityIconMap: Record<number, string> = {
    0: 'receipt_long',
    1: 'shopping_cart',
    2: 'payments',
    3: 'undo',
    4: 'money_off',
    5: 'inventory_2',
    6: 'person',
    7: 'business',
    8: 'swap_horiz',
    9: 'folder',
    10: 'label',
    11: 'straighten',
    12: 'person',
    13: 'vpn_key',
    14: 'category'
  };

  private readonly entityColorMap: Record<number, string> = {
    0: '#22c55e',
    1: '#3b82f6',
    2: '#8b5cf6',
    3: '#f59e0b',
    4: '#ef4444',
    5: '#06b6d4',
    6: '#ec4899',
    7: '#14b8a6',
    8: '#f97316',
    9: '#8b5cf6',
    10: '#f59e0b',
    11: '#06b6d4',
    12: '#ec4899',
    13: '#8b5cf6',
    14: '#ef4444'
  };

  constructor(
    private auditService: AuditService,
    private toast: ToastService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private dialog: MatDialog
  ) {}

  // ─── Lifecycle Hooks ────────────────────────────────────────

  ngOnInit(): void {
    this.loadData();
    this.loadSummary();
    this.loadEntityCounts();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Data Loading ────────────────────────────────────────────

  loadData(): void {
    this.loading = true;
    
    this.auditService.getHistory(this.filters)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (res) => {
          if (res.success) {
            this.processResponse(res);
          } else {
            this.toast.error(res.message || 'Failed to load audit logs');
            this.logs = [];
          }
        },
        error: (error) => {
          console.error('❌ Error loading audit logs:', error);
          this.toast.error('Failed to load audit logs');
          this.logs = [];
        }
      });
  }

  private processResponse(res: any): void {
    let logs: AuditLog[] = [];
    
    if (res.data?.items && Array.isArray(res.data.items)) {
      logs = res.data.items;
      this.totalCount = res.data.totalCount || 0;
      this.totalPages = res.data.totalPages || 1;
      this.currentPage = res.data.page || 1;
      this.pageSize = res.data.pageSize || 50;
      this.hasNext = res.data.hasNext || false;
      this.hasPrevious = res.data.hasPrevious || false;
    } else if (Array.isArray(res.data)) {
      logs = res.data;
      this.totalCount = res.totalCount || logs.length;
      this.totalPages = res.totalPages || 1;
      this.currentPage = res.page || 1;
      this.pageSize = res.pageSize || 50;
    } else if (res.data && typeof res.data === 'object') {
      if (res.data.auditLogId || res.data.entityType) {
        logs = [res.data];
        this.totalCount = 1;
        this.totalPages = 1;
        this.currentPage = 1;
        this.pageSize = 50;
      }
    }
    
    this.logs = logs;
  }

  loadSummary(): void {
    this.auditService.getSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.summary = res.data;
          }
        },
        error: () => console.error('Failed to load summary')
      });
  }

  loadEntityCounts(): void {
    this.auditService.getSummary()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res.success && res.data && res.data.byEntityType) {
            this.entityCards.forEach(card => {
              const entityKey = Object.keys(res.data.byEntityType).find(
                key => key.toLowerCase() === card.name.toLowerCase() || 
                       key.toLowerCase() === card.name.replace(' ', '').toLowerCase()
              );
              if (entityKey) {
                card.count = res.data.byEntityType[entityKey] || 0;
              }
            });
            this.cdr.detectChanges();
          }
        },
        error: () => console.error('Failed to load entity counts')
      });
  }

  // ─── Entity Display Methods ──────────────────────────────────

  getEntityDisplayName(entityType: number | string): string {
    if (entityType === undefined || entityType === null) return 'Unknown';
    
    if (typeof entityType === 'number') {
      return this.entityDisplayMap[entityType] || `Entity ${entityType}`;
    }
    return entityType || 'Unknown';
  }

  getEntityIcon(entityType: number | string): string {
    if (entityType === undefined || entityType === null) return 'category';
    
    if (typeof entityType === 'number') {
      return this.entityIconMap[entityType] || 'category';
    }
    
    const card = this.entityCards.find(c => 
      c.name.toLowerCase() === entityType.toLowerCase() ||
      c.name.replace(' ', '').toLowerCase() === entityType.toLowerCase()
    );
    return card?.icon || 'category';
  }

  getEntityColor(entityType: number | string): string {
    if (entityType === undefined || entityType === null) return '#64748b';
    
    if (typeof entityType === 'number') {
      return this.entityColorMap[entityType] || '#64748b';
    }
    
    const card = this.entityCards.find(c => 
      c.name.toLowerCase() === entityType.toLowerCase() ||
      c.name.replace(' ', '').toLowerCase() === entityType.toLowerCase()
    );
    return card?.color || '#64748b';
  }

  // ─── Entity Card Click Handler ──────────────────────────────

  filterByEntity(entityName: string): void {
    console.log('🔍 Filtering by entity:', entityName);
    
    const card = this.entityCards.find(c => 
      c.name.toLowerCase() === entityName.toLowerCase() ||
      c.name.replace(' ', '').toLowerCase() === entityName.toLowerCase()
    );
    
    if (card) {
      this.filters.entityType = card.id as any;
      this.selectedEntityType = entityName;
      this.filters.page = 1;
      this.loadData();
      
      setTimeout(() => {
        const tableElement = document.querySelector('.table-container');
        if (tableElement) {
          tableElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 300);
      
      this.toast.info(`Showing audit logs for: ${entityName}`);
    } else {
      this.toast.warning(`No audit logs found for: ${entityName}`);
    }
  }

  clearEntityFilter(): void {
    this.filters.entityType = undefined;
    this.selectedEntityType = null;
    this.filters.page = 1;
    this.loadData();
    this.toast.info('Showing all audit logs');
  }

  // ─── User Display Methods ────────────────────────────────────

  getUserColor(name: string): string {
    if (!name) return '#94a3b8';
    const colors = [
      '#1a237e', '#283593', '#4a6cf7', '#7c3aed',
      '#2563eb', '#059669', '#d97706', '#dc2626',
      '#0d9488', '#ea580c', '#4f46e5', '#0891b2'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }

  getUserInitials(name: string): string {
    if (!name) return 'S';
    const parts = name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  // ─── Summary Cards ───────────────────────────────────────────

  get summaryCards(): Array<{ label: string; value: number; icon: string; color: string }> {
    if (!this.summary) {
      return [
        { label: 'Total Activities', value: 0, icon: 'analytics', color: '#1a237e' },
        { label: 'Today', value: 0, icon: 'today', color: '#22c55e' },
        { label: 'This Week', value: 0, icon: 'date_range', color: '#3b82f6' },
        { label: 'This Month', value: 0, icon: 'calendar_month', color: '#8b5cf6' }
      ];
    }
    return [
      { label: 'Total Activities', value: this.summary.totalActivities || 0, icon: 'analytics', color: '#1a237e' },
      { label: 'Today', value: this.summary.todayActivities || 0, icon: 'today', color: '#22c55e' },
      { label: 'This Week', value: this.summary.weekActivities || 0, icon: 'date_range', color: '#3b82f6' },
      { label: 'This Month', value: this.summary.monthActivities || 0, icon: 'calendar_month', color: '#8b5cf6' }
    ];
  }

  // ─── Filters ─────────────────────────────────────────────────

  applyFilters(): void {
    this.filters.page = 1;
    this.loadData();
  }

  resetFilters(): void {
    this.filters = { page: 1, pageSize: 50 };
    this.selectedEntityType = null;
    this.loadData();
  }

  clearSearch(): void {
    this.filters.searchTerm = '';
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return !!(this.filters.entityType ||
      this.filters.action ||
      this.filters.fromDate ||
      this.filters.toDate ||
      this.filters.searchTerm);
  }

  removeFilter(key: string): void {
    switch (key) {
      case 'entityType':
        this.filters.entityType = undefined;
        this.selectedEntityType = null;
        break;
      case 'action':
        this.filters.action = undefined;
        break;
      case 'fromDate':
        this.filters.fromDate = undefined;
        break;
      case 'toDate':
        this.filters.toDate = undefined;
        break;
      case 'searchTerm':
        this.filters.searchTerm = '';
        break;
    }
    this.applyFilters();
  }

  // ─── Pagination ──────────────────────────────────────────────

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages || page === this.currentPage) return;
    this.filters.page = page;
    this.loadData();
  }

  getPageNumbers(): number[] {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(this.totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    if (start > 1) {
      pages.push(1);
      if (start > 2) pages.push(-1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < this.totalPages) {
      if (end < this.totalPages - 1) pages.push(-1);
      pages.push(this.totalPages);
    }

    return pages;
  }

  // ─── Actions ─────────────────────────────────────────────────

  /**
   * View Audit Details - Opens Modal Dialog
   */
  viewDetail(id: number): void {
    if (!id) return;
    
    // Find from existing logs
    const log = this.logs.find(l => l.auditLogId === id);
    
    if (log) {
      this.openDetailDialog(log);
    } else {
      // Fetch from API
      this.auditService.getDetail(id).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.openDetailDialog(res.data);
          } else {
            this.toast.error('Failed to load audit details');
          }
        },
        error: () => {
          this.toast.error('Failed to load audit details');
        }
      });
    }
  }

  /**
   * Open Audit Detail Dialog
   */
  openDetailDialog(log: AuditLog): void {
    this.dialog.open(AuditDetailComponent, {
      data: log,
      width: '700px',
      maxWidth: '95vw',
      panelClass: 'audit-dialog-panel',
      autoFocus: false
    });
  }

  copyToClipboard(log: AuditLog): void {
    const text = `═══════════════════════════════════════
📋 AUDIT LOG DETAILS
═══════════════════════════════════════
📌 Entity: ${this.getEntityDisplayName(log.entityType)}
⚡ Action: ${this.getActionLabel(log.action)}
👤 User: ${log.performedBy || 'System'}
🕐 Time: ${log.createdAt}
📝 Changes: ${log.changedFields || 'None'}
🌐 IP: ${log.ipAddress || 'Unknown'}
═══════════════════════════════════════`;

    navigator.clipboard.writeText(text)
      .then(() => this.toast.success('Copied to clipboard'))
      .catch(() => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        this.toast.success('Copied to clipboard');
      });
  }
}