// src/app/components/reports/activity/activity-report.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { Router } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { AuditService } from '../../../core/services/audit.service';

interface AuditLogDto {
  auditLogId: number;
  entityType: number;
  entityTypeName: string;
  entityId: number;
  action: number;
  actionName: string;
  oldValue: string | null;
  newValue: string | null;
  changedFields: string | null;
  performedBy: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  additionalInfo: string | null;
  createdAt: string;
}

interface AuditSummaryDto {
  totalActivities: number;
  todayActivities: number;
  weekActivities: number;
  monthActivities: number;
  byEntityType: { [key: string]: number };
  byAction: { [key: string]: number };
}

@Component({
  selector: 'app-activity-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule,
    MatProgressSpinnerModule, MatTableModule,
    MatDividerModule, MatChipsModule, MatTooltipModule,
    MatPaginatorModule, MatSortModule,MatSelectModule,
  ],
  template: `
    <div class="activity-report-container">
      <!-- Header -->
      <header class="report-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>history</mat-icon>
          </div>
          <div>
            <h1>Activity Report</h1>
            <p class="header-subtitle">Complete system activity history</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-raised-button color="primary" (click)="loadReport()" [disabled]="loading">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
          <button mat-stroked-button (click)="exportPDF()">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-stroked-button (click)="exportExcel()">
            <mat-icon>table_chart</mat-icon> Excel
          </button>
        </div>
      </header>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Loading activity report...</p>
      </div>

      <!-- Report Content -->
      <div *ngIf="!loading && summary">
        
        <!-- Date Range Filter -->
        <div class="filter-bar">
          <mat-form-field appearance="outline">
            <mat-label>From Date</mat-label>
            <input matInput [matDatepicker]="fromPicker" [(ngModel)]="fromDate">
            <mat-datepicker-toggle matSuffix [for]="fromPicker"></mat-datepicker-toggle>
            <mat-datepicker #fromPicker></mat-datepicker>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>To Date</mat-label>
            <input matInput [matDatepicker]="toPicker" [(ngModel)]="toDate">
            <mat-datepicker-toggle matSuffix [for]="toPicker"></mat-datepicker-toggle>
            <mat-datepicker #toPicker></mat-datepicker>
          </mat-form-field>
          <button mat-raised-button color="primary" (click)="applyDateFilter()">
            <mat-icon>filter_list</mat-icon> Apply
          </button>
          <button mat-stroked-button (click)="clearFilters()">
            <mat-icon>clear</mat-icon> Clear
          </button>
        </div>

        <!-- Summary Cards -->
        <div class="summary-cards">
          <div class="summary-card total">
            <div class="card-icon"><mat-icon>analytics</mat-icon></div>
            <div class="card-content">
              <span class="card-value">{{ summary.totalActivities | number }}</span>
              <span class="card-label">Total Activities</span>
            </div>
          </div>
          <div class="summary-card today">
            <div class="card-icon"><mat-icon>today</mat-icon></div>
            <div class="card-content">
              <span class="card-value">{{ summary.todayActivities | number }}</span>
              <span class="card-label">Today</span>
            </div>
          </div>
          <div class="summary-card week">
            <div class="card-icon"><mat-icon>date_range</mat-icon></div>
            <div class="card-content">
              <span class="card-value">{{ summary.weekActivities | number }}</span>
              <span class="card-label">This Week</span>
            </div>
          </div>
          <div class="summary-card month">
            <div class="card-icon"><mat-icon>calendar_month</mat-icon></div>
            <div class="card-content">
              <span class="card-value">{{ summary.monthActivities | number }}</span>
              <span class="card-label">This Month</span>
            </div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="charts-row">
          <!-- By Entity Type -->
          <div class="chart-card">
            <h3>📊 By Entity Type</h3>
            <div class="chart-items">
              <div class="chart-item" *ngFor="let item of entityTypeList | slice:0:8">
                <span class="chart-label">{{ item.key }}</span>
                <div class="chart-bar-track">
                  <div class="chart-bar" [style.width.%]="getPercentage(item.value, summary.totalActivities)"></div>
                </div>
                <span class="chart-value">{{ item.value }}</span>
              </div>
            </div>
          </div>

          <!-- By Action -->
          <div class="chart-card">
            <h3>⚡ By Action</h3>
            <div class="chart-items">
              <div class="chart-item" *ngFor="let item of actionList | slice:0:8">
                <span class="chart-label">{{ item.key }}</span>
                <div class="chart-bar-track">
                  <div class="chart-bar" [style.width.%]="getPercentage(item.value, summary.totalActivities)"></div>
                </div>
                <span class="chart-value">{{ item.value }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Activity Table -->
        <div class="table-card">
          <div class="table-header">
            <h3>📋 Recent Activities</h3>
            <div class="table-actions">
              <mat-form-field appearance="outline" class="search-field">
                <mat-label>Search</mat-label>
                <input matInput (keyup)="applyFilter($event)" placeholder="Search activities...">
                <mat-icon matSuffix>search</mat-icon>
              </mat-form-field>
              <mat-form-field appearance="outline" class="filter-field">
                <mat-label>Entity Type</mat-label>
                <mat-select [(value)]="entityTypeFilter" (selectionChange)="applyEntityFilter()">
                  <mat-option value="all">All</mat-option>
                  <mat-option *ngFor="let type of entityTypeOptions" [value]="type.value">
                    {{ type.label }}
                  </mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" class="filter-field">
                <mat-label>Action</mat-label>
                <mat-select [(value)]="actionFilter" (selectionChange)="applyActionFilter()">
                  <mat-option value="all">All</mat-option>
                  <mat-option *ngFor="let act of actionOptions" [value]="act.value">
                    {{ act.label }}
                  </mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>

          <div class="table-container">
            <table mat-table [dataSource]="dataSource" matSort>

              <ng-container matColumnDef="entityTypeName">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Entity</th>
                <td mat-cell *matCellDef="let row">{{ row.entityTypeName }}</td>
              </ng-container>

              <ng-container matColumnDef="entityId">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>ID</th>
                <td mat-cell *matCellDef="let row">#{{ row.entityId }}</td>
              </ng-container>

              <ng-container matColumnDef="actionName">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Action</th>
                <td mat-cell *matCellDef="let row">
                  <span class="action-badge" [style.background]="getActionColor(row.actionName)">
                    {{ row.actionName }}
                  </span>
                </td>
              </ng-container>

              <ng-container matColumnDef="performedBy">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>User</th>
                <td mat-cell *matCellDef="let row">{{ row.performedBy || 'System' }}</td>
              </ng-container>

              <ng-container matColumnDef="changedFields">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Changes</th>
                <td mat-cell *matCellDef="let row">{{ row.changedFields || '—' }}</td>
              </ng-container>

              <ng-container matColumnDef="createdAt">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>Time</th>
                <td mat-cell *matCellDef="let row">{{ row.createdAt | date:'dd MMM yyyy, hh:mm a' }}</td>
              </ng-container>

              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>Actions</th>
                <td mat-cell *matCellDef="let row">
                  <button mat-icon-button matTooltip="View Details" (click)="viewDetail(row.auditLogId)">
                    <mat-icon>visibility</mat-icon>
                  </button>
                </td>
              </ng-container>

              <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
              <mat-row *matRowDef="let row; columns: displayedColumns"></mat-row>

              <tr class="mat-row" *matNoDataRow>
                <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                  <div class="no-data">
                    <mat-icon>history</mat-icon>
                    <p>No activities found</p>
                    <span>Try adjusting your filters</span>
                  </div>
                </td>
              </tr>

            </table>

            <mat-paginator 
              [pageSizeOptions]="[10, 25, 50, 100]"
              [pageSize]="pageSize"
              [length]="totalCount"
              (page)="onPageChange($event)"
              showFirstLastButtons>
            </mat-paginator>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .activity-report-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
    }

    .report-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 24px;
      border-radius: 12px;
      margin-bottom: 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
      flex-wrap: wrap;
      gap: 12px;
    }

    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #1a237e, #283593);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .header-icon mat-icon { color: white; font-size: 28px; width: 28px; height: 28px; }
    .header-left h1 { margin: 0; font-size: 24px; font-weight: 700; color: #0f172a; }
    .header-subtitle { margin: 4px 0 0; font-size: 14px; color: #64748b; }

    .header-right { display: flex; gap: 12px; flex-wrap: wrap; }

    .filter-bar {
      background: white;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 24px;
      display: flex;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }
    .filter-bar mat-form-field { width: 180px; }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 20px;
      background: white;
      border-radius: 12px;
    }
    .loading-state p { margin-top: 16px; color: #64748b; }

    .summary-cards {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }

    .summary-card {
      background: white;
      border-radius: 12px;
      padding: 18px 22px;
      display: flex;
      align-items: center;
      gap: 16px;
      border-left: 4px solid #1a237e;
    }
    .summary-card.total { border-left-color: #1a237e; }
    .summary-card.today { border-left-color: #f59e0b; }
    .summary-card.week { border-left-color: #3b82f6; }
    .summary-card.month { border-left-color: #22c55e; }

    .card-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #f1f5f9;
    }
    .card-icon mat-icon { font-size: 22px; width: 22px; height: 22px; }

    .card-content { display: flex; flex-direction: column; }
    .card-value { font-size: 24px; font-weight: 700; color: #0f172a; }
    .card-label { font-size: 13px; color: #94a3b8; }

    .charts-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    .chart-card {
      background: white;
      border-radius: 12px;
      padding: 20px 24px;
    }
    .chart-card h3 { margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a; }

    .chart-items { display: flex; flex-direction: column; gap: 6px; }
    .chart-item { display: flex; align-items: center; gap: 10px; }
    .chart-label { font-size: 12px; color: #475569; min-width: 100px; }
    .chart-bar-track { flex: 1; height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
    .chart-bar { height: 100%; background: linear-gradient(90deg, #1a237e, #3b82f6); border-radius: 4px; transition: width 0.5s ease; }
    .chart-value { font-size: 12px; font-weight: 600; color: #0f172a; min-width: 30px; text-align: right; }

    .table-card {
      background: white;
      border-radius: 12px;
      overflow: hidden;
    }

    .table-header {
      padding: 16px 20px;
      border-bottom: 1px solid #e2e8f0;
    }
    .table-header h3 { margin: 0 0 12px; font-size: 16px; font-weight: 600; color: #0f172a; }

    .table-actions {
      display: flex;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }
    .search-field { flex: 2; min-width: 200px; }
    .filter-field { flex: 0.8; min-width: 140px; }

    .table-container { padding: 0 20px; overflow-x: auto; }
    ::ng-deep .table-container th.mat-header-cell {
      background: #f8fafc !important;
      color: #0f172a !important;
      font-weight: 600 !important;
      font-size: 11px !important;
      padding: 12px 16px !important;
      border-bottom: 2px solid #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    ::ng-deep .table-container td.mat-cell {
      padding: 10px 16px !important;
      font-size: 13px;
      border-bottom: 1px solid #f1f5f9;
    }

    .action-badge {
      padding: 3px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
    }

    .no-data {
      text-align: center;
      padding: 40px 20px;
      color: #94a3b8;
    }
    .no-data mat-icon { font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; }
    .no-data p { margin: 8px 0 4px; font-size: 16px; color: #475569; }
    .no-data span { font-size: 13px; }

    @media (max-width: 768px) {
      .summary-cards { grid-template-columns: 1fr 1fr; }
      .charts-row { grid-template-columns: 1fr; }
      .filter-bar { flex-direction: column; }
      .filter-bar mat-form-field { width: 100%; }
      .table-actions { flex-direction: column; }
      .search-field, .filter-field { width: 100%; flex: unset; }
      .report-header { flex-direction: column; align-items: stretch; }
      .header-right { flex-wrap: wrap; }
    }

    @media (max-width: 480px) {
      .summary-cards { grid-template-columns: 1fr; }
      .activity-report-container { padding: 12px; }
    }
  `]
})
export class ActivityReportComponent implements OnInit {

  // ─── Data ──────────────────────────────────────────────────
  summary: AuditSummaryDto | null = null;
  activities: AuditLogDto[] = [];
  dataSource = new MatTableDataSource<AuditLogDto>([]);
  
  // ─── Filters ──────────────────────────────────────────────
  fromDate: Date | null = null;
  toDate: Date | null = null;
  entityTypeFilter = 'all';
  actionFilter = 'all';
  searchTerm = '';

  // ─── Pagination ───────────────────────────────────────────
  pageSize = 10;
  currentPage = 1;
  totalCount = 0;

  // ─── UI State ─────────────────────────────────────────────
  loading = false;
  displayedColumns = ['entityTypeName', 'entityId', 'actionName', 'performedBy', 'changedFields', 'createdAt', 'actions'];

  // ─── Options ──────────────────────────────────────────────
  entityTypeOptions = [
    { value: 0, label: 'Product' },
    { value: 1, label: 'Sale' },
    { value: 2, label: 'Purchase' },
    { value: 3, label: 'Customer' },
    { value: 4, label: 'Supplier' },
    { value: 5, label: 'Payment' },
    { value: 6, label: 'Expense' },
    { value: 7, label: 'Return' },
    { value: 8, label: 'Stock Adjustment' },
    { value: 9, label: 'Category' },
    { value: 10, label: 'Brand' },
    { value: 11, label: 'User' }
  ];

  actionOptions = [
    { value: 0, label: 'Created' },
    { value: 1, label: 'Updated' },
    { value: 2, label: 'Deleted' },
    { value: 3, label: 'Status Changed' },
    { value: 4, label: 'Paid' },
    { value: 5, label: 'Refunded' },
    { value: 6, label: 'Approved' },
    { value: 7, label: 'Rejected' },
    { value: 8, label: 'Completed' },
    { value: 9, label: 'Cancelled' }
  ];

  constructor(
    private auditService: AuditService,
    private toast: ToastService,
    private exportService: ExportService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Set default dates
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    this.fromDate = firstDay;
    this.toDate = today;
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.auditService.getSummary().subscribe({
      next: (res) => {
        if (res.success) {
          this.summary = res.data;
          console.log('📊 Summary:', this.summary);
        }
      },
      error: (err) => {
        console.error('❌ Summary error:', err);
      }
    });

    this.loadActivities();
  }

  loadActivities(): void {
    this.loading = true;
    
    const params: any = {
      page: this.currentPage,
      pageSize: this.pageSize
    };

    if (this.fromDate) {
      params.fromDate = this.fromDate.toISOString().split('T')[0];
    }
    if (this.toDate) {
      params.toDate = this.toDate.toISOString().split('T')[0];
    }
    if (this.entityTypeFilter !== 'all') {
      params.entityType = parseInt(this.entityTypeFilter);
    }
    if (this.actionFilter !== 'all') {
      params.action = parseInt(this.actionFilter);
    }
    if (this.searchTerm) {
      params.searchTerm = this.searchTerm;
    }

    this.auditService.getHistory(params).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.activities = res.data.items || [];
          this.totalCount = res.data.totalCount || 0;
          this.dataSource.data = this.activities;
          console.log('📋 Activities:', this.activities);
        } else {
          this.toast.error(res.message || 'Failed to load activities');
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('❌ Activities error:', err);
        this.toast.error('Failed to load activities');
      }
    });
  }

  applyDateFilter(): void {
    this.currentPage = 1;
    this.loadActivities();
  }

  clearFilters(): void {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    this.fromDate = firstDay;
    this.toDate = today;
    this.entityTypeFilter = 'all';
    this.actionFilter = 'all';
    this.searchTerm = '';
    this.currentPage = 1;
    this.loadActivities();
  }

  applyFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm = value;
    this.currentPage = 1;
    this.loadActivities();
  }

  applyEntityFilter(): void {
    this.currentPage = 1;
    this.loadActivities();
  }

  applyActionFilter(): void {
    this.currentPage = 1;
    this.loadActivities();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex + 1;
    this.loadActivities();
  }

  viewDetail(id: number): void {
    this.router.navigate(['/audit', id]);
  }

  get entityTypeList(): { key: string; value: number }[] {
    if (!this.summary) return [];
    return Object.entries(this.summary.byEntityType)
      .map(([key, value]) => ({ key, value }))
      .sort((a, b) => b.value - a.value);
  }

  get actionList(): { key: string; value: number }[] {
    if (!this.summary) return [];
    return Object.entries(this.summary.byAction)
      .map(([key, value]) => ({ key, value }))
      .sort((a, b) => b.value - a.value);
  }

  getPercentage(value: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }

  getActionColor(action: string): string {
    const colors: { [key: string]: string } = {
      'Created': '#22c55e',
      'Updated': '#3b82f6',
      'Deleted': '#ef4444',
      'Status Changed': '#f59e0b',
      'Paid': '#22c55e',
      'Refunded': '#f59e0b',
      'Approved': '#22c55e',
      'Rejected': '#ef4444',
      'Completed': '#22c55e',
      'Cancelled': '#ef4444'
    };
    return colors[action] || '#64748b';
  }

  // ─── Export Methods ──────────────────────────────────────

  async exportPDF(): Promise<void> {
    if (this.activities.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }

    const columns: ExportColumn[] = [
      { key: 'entityTypeName', label: 'Entity' },
      { key: 'actionName', label: 'Action' },
      { key: 'performedBy', label: 'User' },
      { key: 'changedFields', label: 'Changes' },
      { key: 'createdAt', label: 'Time' }
    ];

    const data = this.activities.map(a => ({
      ...a,
      createdAt: new Date(a.createdAt).toLocaleString()
    }));

    await this.exportService.exportToPdf(
      data, 
      columns, 
      `Activity Report - ${new Date().toLocaleDateString()}`,
      'Activity_Report'
    );
  }

  async exportExcel(): Promise<void> {
    if (this.activities.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }

    const columns: ExportColumn[] = [
      { key: 'entityTypeName', label: 'Entity' },
      { key: 'actionName', label: 'Action' },
      { key: 'performedBy', label: 'User' },
      { key: 'changedFields', label: 'Changes' },
      { key: 'createdAt', label: 'Time' }
    ];

    const data = this.activities.map(a => ({
      ...a,
      createdAt: new Date(a.createdAt).toLocaleString()
    }));

    await this.exportService.exportToExcel(data, columns, 'Activity_Report');
  }
}