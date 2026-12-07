// src/app/components/purchase/return/purchase-return-list.component.ts

import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PurchaseService } from '../../../core/services/purchase.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';

@Component({
  selector: 'app-purchase-return-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="page-wrapper">
      <!-- Hero Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>assignment_return</mat-icon>
          </div>
          <div>
            <div class="title-row">
              <h2>Purchase Returns</h2>
              <span class="count-badge">{{ totalCount }} {{ totalCount === 1 ? 'Return' : 'Returns' }}</span>
            </div>
            <p class="header-subtitle">Manage supplier stock returns, approvals, and refund settlements</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-stroked-button class="btn-outline" (click)="router.navigate(['/purchase'])">
            <mat-icon>shopping_cart</mat-icon> Purchases
          </button>
          <button mat-stroked-button class="btn-pdf" (click)="exportPDF()" matTooltip="Export PDF">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-stroked-button class="btn-excel" (click)="exportExcel()" matTooltip="Export Excel">
            <mat-icon>grid_on</mat-icon> Excel
          </button>
          <button mat-raised-button class="btn-primary" (click)="newReturn()">
            <mat-icon>add</mat-icon> New Return
          </button>
        </div>
      </div>

      <!-- KPI Stats -->
      <div class="stats-grid">
        <div class="stat-card accent-indigo">
          <div class="stat-icon indigo">
            <mat-icon>assignment_return</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Returns</span>
            <span class="stat-value">{{ totalCount }}</span>
            <span class="stat-hint">৳{{ totalReturnValue | number:'1.0-0' }} value</span>
          </div>
        </div>

        <div class="stat-card accent-amber">
          <div class="stat-icon amber">
            <mat-icon>hourglass_top</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Pending Approval</span>
            <span class="stat-value pending">{{ pendingCount }}</span>
            <span class="stat-hint">Awaiting review</span>
          </div>
        </div>

        <div class="stat-card accent-cyan">
          <div class="stat-icon cyan">
            <mat-icon>thumb_up</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Approved</span>
            <span class="stat-value approved">{{ approvedCount }}</span>
            <span class="stat-hint">Ready for refund</span>
          </div>
        </div>

        <div class="stat-card accent-emerald">
          <div class="stat-icon emerald">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Completed</span>
            <span class="stat-value completed">{{ completedCount }}</span>
            <span class="stat-hint">৳{{ totalRefundedValue | number:'1.0-0' }} refunded</span>
          </div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-row">
          <mat-form-field appearance="outline" class="search-field" subscriptSizing="dynamic">
            <mat-label>Search Returns</mat-label>
            <input matInput [(ngModel)]="searchTerm" (input)="applyFilters()"
                   placeholder="Search by return #, PO #, or supplier">
            <mat-icon matPrefix>search</mat-icon>
            <button *ngIf="searchTerm" matSuffix mat-icon-button type="button" (click)="searchTerm = ''; applyFilters()">
              <mat-icon>close</mat-icon>
            </button>
          </mat-form-field>

          <div class="filter-pills">
            <button type="button" class="pill-btn" [class.active]="statusFilter === 'all'" (click)="setStatusFilter('all')">All</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === '0'" (click)="setStatusFilter('0')">Pending</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === '1'" (click)="setStatusFilter('1')">Approved</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === '4'" (click)="setStatusFilter('4')">Completed</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === '2'" (click)="setStatusFilter('2')">Rejected</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === '3'" (click)="setStatusFilter('3')">Cancelled</button>
          </div>

          <button mat-stroked-button class="btn-refresh" (click)="load(true)" [disabled]="loading">
            <mat-icon [class.spin]="loading">refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div class="loading-box" *ngIf="loading">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading purchase returns...</p>
      </div>

      <!-- Table Card -->
      <div class="table-card" *ngIf="!loading">
        <div class="table-toolbar" *ngIf="dataSource.filteredData.length > 0">
          <span>Showing <strong>{{ dataSource.filteredData.length }}</strong> of <strong>{{ totalCount }}</strong> returns</span>
        </div>

        <div class="table-wrap">
          <table mat-table [dataSource]="dataSource" matSort class="modern-table">

            <ng-container matColumnDef="returnNumber">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Return #</th>
              <td mat-cell *matCellDef="let r" class="clickable" (click)="viewReturn(r.purchaseReturnId)">
                <span class="return-number">{{ r.returnNumber }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="purchaseNo">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Purchase #</th>
              <td mat-cell *matCellDef="let r">
                <span class="po-pill">{{ r.purchaseNo || 'N/A' }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="supplierName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</th>
              <td mat-cell *matCellDef="let r">
                <strong class="supplier-name">{{ r.supplierName }}</strong>
              </td>
            </ng-container>

            <ng-container matColumnDef="returnDate">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Return Date</th>
              <td mat-cell *matCellDef="let r">
                <span class="date-text">{{ r.returnDate | date:'dd MMM yyyy' }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="totalReturnAmount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Amount</th>
              <td mat-cell *matCellDef="let r" class="amount-cell">
                ৳{{ r.totalReturnAmount | number:'1.0-2' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="refundAmount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Refunded</th>
              <td mat-cell *matCellDef="let r">
                <span *ngIf="r.refundAmount" class="refund-amount">
                  ৳{{ r.refundAmount | number:'1.0-2' }}
                </span>
                <span *ngIf="!r.refundAmount" class="na">—</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
              <td mat-cell *matCellDef="let r">
                <span class="status-badge" [ngClass]="getStatusClass(r.status)">
                  <span class="status-dot"></span>
                  {{ getStatusLabel(r.status) }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let r">
                <div class="action-buttons">
                  <button mat-icon-button class="act-view" matTooltip="View Details" (click)="viewReturn(r.purchaseReturnId)">
                    <mat-icon>visibility</mat-icon>
                  </button>
                  <button mat-icon-button class="act-approve" matTooltip="Approve Return" *ngIf="r.status === 0"
                          (click)="approveReturn(r)">
                    <mat-icon>check_circle</mat-icon>
                  </button>
                  <button mat-icon-button class="act-refund" matTooltip="Process Refund"
                          *ngIf="(r.status === 1 || r.status === 0) && !r.isRefundProcessed"
                          (click)="processRefund(r)">
                    <mat-icon>payments</mat-icon>
                  </button>
                </div>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns" class="table-row"></tr>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                <div class="empty-state">
                  <div class="empty-icon"><mat-icon>assignment_return</mat-icon></div>
                  <h3>No purchase returns found</h3>
                  <p *ngIf="allReturns.length > 0">Try adjusting your search or status filter.</p>
                  <p *ngIf="allReturns.length === 0">Create a purchase return when sending stock back to a supplier.</p>
                  <button mat-raised-button class="btn-primary" (click)="newReturn()">
                    <mat-icon>add</mat-icon> Create First Return
                  </button>
                </div>
              </td>
            </tr>
          </table>
        </div>

        <mat-paginator [pageSizeOptions]="[5, 10, 25, 50]" [pageSize]="10" showFirstLastButtons></mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; max-width: 1440px; margin: 0 auto; background: #f1f5f9; min-height: 100vh; }

    .page-header {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;
      background: #ffffff; padding: 20px 24px; border-radius: 16px; margin-bottom: 22px;
      border: 1px solid #e2e8f0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #d97706, #f59e0b); color: #ffffff;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 20px rgba(217, 119, 6, 0.25); flex-shrink: 0;
    }
    .header-icon mat-icon { font-size: 28px; width: 28px; height: 28px; }
    .title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .header-left h2 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .count-badge {
      background: #fef3c7; color: #b45309; border: 1px solid #fde68a;
      padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 600;
    }
    .header-subtitle { margin: 4px 0 0; font-size: 13.5px; color: #64748b; }
    .header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

    .btn-outline, .btn-pdf, .btn-excel, .btn-refresh {
      height: 40px; border-radius: 10px !important; font-weight: 600 !important;
    }
    .btn-pdf { color: #dc2626 !important; border-color: #fecaca !important; }
    .btn-excel { color: #16a34a !important; border-color: #bbf7d0 !important; }
    .btn-primary {
      height: 40px; padding: 0 20px !important; border-radius: 10px !important; font-weight: 600 !important;
      background: linear-gradient(135deg, #4f46e5, #6366f1) !important; color: #ffffff !important;
      box-shadow: 0 6px 16px rgba(79, 70, 229, 0.25) !important;
    }
    .btn-primary ::ng-deep .mdc-button__label, .btn-primary mat-icon { color: #ffffff !important; }

    @keyframes spin { to { transform: rotate(360deg); } }
    .spin { animation: spin 1s linear infinite; }

    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
    .stat-card {
      background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0;
      padding: 18px 20px; display: flex; align-items: center; gap: 16px;
      position: relative; overflow: hidden; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .stat-card::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; }
    .stat-card.accent-indigo::before { background: linear-gradient(90deg, #4f46e5, #6366f1); }
    .stat-card.accent-amber::before { background: linear-gradient(90deg, #d97706, #f59e0b); }
    .stat-card.accent-cyan::before { background: linear-gradient(90deg, #0284c7, #0ea5e9); }
    .stat-card.accent-emerald::before { background: linear-gradient(90deg, #059669, #10b981); }
    .stat-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08); }

    .stat-icon {
      width: 50px; height: 50px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .stat-icon.indigo { background: #eef2ff; color: #4f46e5; }
    .stat-icon.amber { background: #fef3c7; color: #d97706; }
    .stat-icon.cyan { background: #e0f2fe; color: #0284c7; }
    .stat-icon.emerald { background: #dcfce7; color: #16a34a; }
    .stat-icon mat-icon { font-size: 25px; width: 25px; height: 25px; }

    .stat-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .stat-label { font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; }
    .stat-value { font-size: 23px; font-weight: 800; color: #0f172a; line-height: 1.2; }
    .stat-value.pending { color: #d97706; }
    .stat-value.approved { color: #0284c7; }
    .stat-value.completed { color: #16a34a; }
    .stat-hint { font-size: 12px; color: #94a3b8; }

    .filter-bar {
      background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0;
      padding: 16px 20px; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }
    .filter-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .search-field { flex: 1; min-width: 240px; }
    .filter-pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .pill-btn {
      border: 1px solid #cbd5e1; background: #f8fafc; color: #475569;
      border-radius: 999px; padding: 7px 13px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .pill-btn.active { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }

    .loading-box {
      background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; padding: 56px 24px;
      display: flex; flex-direction: column; align-items: center; gap: 12px; color: #64748b;
    }

    .table-card {
      background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05); overflow: hidden;
    }
    .table-toolbar { padding: 12px 20px; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #64748b; }
    .table-toolbar strong { color: #0f172a; }
    .table-wrap { overflow-x: auto; }
    .modern-table { width: 100%; min-width: 900px; background: transparent; }
    .modern-table .mat-mdc-header-row { background: #f8fafc; }
    .modern-table .mat-mdc-header-cell {
      font-weight: 700 !important; font-size: 12px !important; text-transform: uppercase;
      letter-spacing: 0.4px; color: #475569 !important;
    }
    .table-row:hover { background-color: #f8fafc !important; }
    .clickable { cursor: pointer; }
    .return-number { font-family: 'Cascadia Code', monospace; font-weight: 700; color: #4f46e5; }
    .po-pill { background: #eef2ff; color: #4338ca; padding: 3px 9px; border-radius: 8px; font-size: 12px; font-weight: 600; }
    .supplier-name { color: #0f172a; }
    .date-text { color: #64748b; font-size: 13px; }
    .amount-cell { font-weight: 700; color: #0f172a; }
    .refund-amount { color: #16a34a; font-weight: 700; }
    .na { color: #94a3b8; }

    .status-badge {
      display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px;
      border-radius: 999px; font-size: 12px; font-weight: 600;
    }
    .status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .status-badge.pending { background: #fef3c7; color: #b45309; }
    .status-badge.approved { background: #e0f2fe; color: #0369a1; }
    .status-badge.rejected { background: #fee2e2; color: #b91c1c; }
    .status-badge.cancelled { background: #f1f5f9; color: #475569; }
    .status-badge.completed { background: #dcfce7; color: #15803d; }

    .action-buttons { display: flex; align-items: center; gap: 2px; }
    .act-view { color: #2563eb !important; }
    .act-approve { color: #0284c7 !important; }
    .act-refund { color: #16a34a !important; }

    .empty-state { text-align: center; padding: 56px 24px; }
    .empty-icon {
      width: 68px; height: 68px; margin: 0 auto 12px; border-radius: 50%; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center; color: #94a3b8;
    }
    .empty-icon mat-icon { font-size: 34px; width: 34px; height: 34px; }
    .empty-state h3 { margin: 0 0 6px; font-size: 17px; color: #1e293b; }
    .empty-state p { margin: 0 0 16px; color: #64748b; }

    /* Dark Mode */
    :host-context(.dark-mode) .page-wrapper { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .stat-card,
    :host-context(.dark-mode) .filter-bar,
    :host-context(.dark-mode) .table-card,
    :host-context(.dark-mode) .loading-box {
      background: #1e293b !important; border-color: #334155 !important; color: #e2e8f0 !important;
    }
    :host-context(.dark-mode) .header-left h2,
    :host-context(.dark-mode) .stat-value,
    :host-context(.dark-mode) .supplier-name,
    :host-context(.dark-mode) .amount-cell,
    :host-context(.dark-mode) .table-toolbar strong,
    :host-context(.dark-mode) .empty-state h3 { color: #f8fafc !important; }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .stat-label,
    :host-context(.dark-mode) .date-text,
    :host-context(.dark-mode) .table-toolbar,
    :host-context(.dark-mode) .empty-state p { color: #94a3b8 !important; }
    :host-context(.dark-mode) .modern-table .mat-mdc-header-row { background: #0f172a !important; }
    :host-context(.dark-mode) .modern-table .mat-mdc-header-cell { color: #cbd5e1 !important; }
    :host-context(.dark-mode) .table-row:hover { background-color: rgba(255, 255, 255, 0.04) !important; }
    :host-context(.dark-mode) .pill-btn { background: #0f172a; border-color: #334155; color: #cbd5e1; }
    :host-context(.dark-mode) .pill-btn.active { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }
    :host-context(.dark-mode) .empty-icon { background: #0f172a; }

    @media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 768px) {
      .page-wrapper { padding: 12px; }
      .stats-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PurchaseReturnListComponent implements OnInit {
  allReturns: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['returnNumber', 'purchaseNo', 'supplierName', 'returnDate', 'totalReturnAmount', 'refundAmount', 'status', 'actions'];

  loading = false;
  totalCount = 0;
  searchTerm = '';
  statusFilter = 'all';

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  constructor(
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private exportService: ExportService,
    public router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.purchaseService.getAllReturns().subscribe({
      next: (res: any) => {
        this.loading = false;
        this.allReturns = res?.success ? (res.data || []) : [];
        this.totalCount = this.allReturns.length;
        this.applyFilters();
        if (showToast) this.toast.info('Purchase returns refreshed.');
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load returns.');
      }
    });
  }

  setStatusFilter(status: string): void {
    this.statusFilter = status;
    this.applyFilters();
  }

  applyFilters(): void {
    const kw = this.searchTerm.trim().toLowerCase();
    const filtered = this.allReturns.filter(r => {
      const matchSearch = !kw ||
        (r.returnNumber || '').toLowerCase().includes(kw) ||
        (r.purchaseNo || '').toLowerCase().includes(kw) ||
        (r.supplierName || '').toLowerCase().includes(kw);

      const matchStatus = this.statusFilter === 'all' || String(r.status) === this.statusFilter;
      return matchSearch && matchStatus;
    });

    this.dataSource.data = filtered;
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  get pendingCount(): number { return this.allReturns.filter(r => r.status === 0).length; }
  get approvedCount(): number { return this.allReturns.filter(r => r.status === 1).length; }
  get completedCount(): number { return this.allReturns.filter(r => r.status === 4).length; }
  get totalReturnValue(): number { return this.allReturns.reduce((s, r) => s + (r.totalReturnAmount || 0), 0); }
  get totalRefundedValue(): number { return this.allReturns.reduce((s, r) => s + (r.refundAmount || 0), 0); }

  getStatusLabel(status: number): string {
    const labels: { [key: number]: string } = {
      0: 'Pending',
      1: 'Approved',
      2: 'Rejected',
      3: 'Cancelled',
      4: 'Completed'
    };
    return labels[status] || 'Unknown';
  }

  getStatusClass(status: number): string {
    const classes: { [key: number]: string } = {
      0: 'pending',
      1: 'approved',
      2: 'rejected',
      3: 'cancelled',
      4: 'completed'
    };
    return classes[status] || 'pending';
  }

  newReturn(): void {
    this.router.navigate(['/purchase-return/new']);
  }

  viewReturn(id: number): void {
    this.router.navigate(['/purchase-return', id]);
  }

  async approveReturn(r: any): Promise<void> {
    const ok = await this.confirmService.ask({
      title: `Approve Return ${r.returnNumber}?`,
      message: 'Confirm approval of this supplier purchase return.',
      confirmText: 'Approve',
      cancelText: 'Cancel',
      type: 'info'
    });
    if (!ok) return;

    this.purchaseService.updateReturnStatus(r.purchaseReturnId, 1, 'Approved').subscribe({
      next: res => {
        if (res?.success) {
          this.toast.success('Return approved successfully!');
          this.load();
        } else {
          this.toast.error(res?.message || 'Failed to approve return.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to approve return.')
    });
  }

  async processRefund(r: any): Promise<void> {
    const ok = await this.confirmService.ask({
      title: `Process Refund for ${r.returnNumber}?`,
      message: `Complete supplier refund of ৳${r.totalReturnAmount}?`,
      confirmText: 'Process Refund',
      cancelText: 'Cancel',
      type: 'success'
    });
    if (!ok) return;

    this.purchaseService.processReturnRefund(r.purchaseReturnId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success('Refund processed successfully!');
          this.load();
        } else {
          this.toast.error(res?.message || 'Failed to process refund.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to process refund.')
    });
  }

  async exportPDF(): Promise<void> {
    const data = this.dataSource.filteredData;
    if (!data.length) {
      this.toast.warning('No purchase returns to export.');
      return;
    }
    const columns = [
      { key: 'returnNumber', label: 'Return #' },
      { key: 'purchaseNo', label: 'Purchase #' },
      { key: 'supplierName', label: 'Supplier' },
      { key: 'returnDate', label: 'Return Date' },
      { key: 'totalReturnAmount', label: 'Amount' },
      { key: 'statusText', label: 'Status' }
    ];
    const mapped = data.map(r => ({ ...r, statusText: this.getStatusLabel(r.status) }));
    await this.exportService.exportToPdf(mapped, columns, 'Purchase Returns', 'PurchaseReturns');
  }

  async exportExcel(): Promise<void> {
    const data = this.dataSource.filteredData;
    if (!data.length) {
      this.toast.warning('No purchase returns to export.');
      return;
    }
    const columns = [
      { key: 'returnNumber', label: 'Return #' },
      { key: 'purchaseNo', label: 'Purchase #' },
      { key: 'supplierName', label: 'Supplier' },
      { key: 'returnDate', label: 'Return Date' },
      { key: 'totalReturnAmount', label: 'Amount (Tk)' },
      { key: 'statusText', label: 'Status' }
    ];
    const mapped = data.map(r => ({ ...r, statusText: this.getStatusLabel(r.status) }));
    await this.exportService.exportToExcel(mapped, columns, 'PurchaseReturns');
  }
}
