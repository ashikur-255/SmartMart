// src/app/components/purchase/list/purchase-list.component.ts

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
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';
import { PurchaseService } from '../../../core/services/purchase.service';
import { SupplierPaymentModalComponent } from './supplier-payment-modal.component';

@Component({
  selector: 'app-purchase-list',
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
    MatProgressSpinnerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTooltipModule
  ],
  template: `
    <div class="page-wrapper">
      <!-- Hero Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>shopping_cart</mat-icon>
          </div>
          <div>
            <div class="title-row">
              <h2>Purchase Orders</h2>
              <span class="count-badge">{{ totalCount }} {{ totalCount === 1 ? 'Order' : 'Orders' }}</span>
            </div>
            <p class="header-subtitle">Track supplier purchases, stock receipts, and due settlements</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-stroked-button class="btn-outline" (click)="router.navigate(['/payment-history'])">
            <mat-icon>history</mat-icon> Payments
          </button>
          <button mat-stroked-button class="btn-outline" (click)="router.navigate(['/purchase-return'])">
            <mat-icon>assignment_return</mat-icon> Returns
          </button>
          <button mat-stroked-button class="btn-pdf" (click)="exportPDF()" matTooltip="Export PDF">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-stroked-button class="btn-excel" (click)="exportExcel()" matTooltip="Export Excel">
            <mat-icon>grid_on</mat-icon> Excel
          </button>
          <button mat-raised-button class="btn-primary" (click)="newPurchase()">
            <mat-icon>add</mat-icon> New Purchase
          </button>
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="stats-grid">
        <div class="stat-card accent-indigo">
          <div class="stat-icon indigo">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Purchases</span>
            <span class="stat-value">৳{{ totalAmount | number:'1.0-0' }}</span>
            <span class="stat-hint">{{ totalCount }} order(s)</span>
          </div>
        </div>

        <div class="stat-card accent-emerald">
          <div class="stat-icon emerald">
            <mat-icon>payments</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Paid</span>
            <span class="stat-value paid">৳{{ totalPaid | number:'1.0-0' }}</span>
            <span class="stat-hint">{{ receivedCount }} received</span>
          </div>
        </div>

        <div class="stat-card accent-rose">
          <div class="stat-icon rose">
            <mat-icon>account_balance_wallet</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Payable Due</span>
            <span class="stat-value due">৳{{ totalDue | number:'1.0-0' }}</span>
            <span class="stat-hint">{{ dueCount }} order(s) with due</span>
          </div>
        </div>

        <div class="stat-card accent-purple">
          <div class="stat-icon purple">
            <mat-icon>local_shipping</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Active Suppliers</span>
            <span class="stat-value">{{ supplierCount }}</span>
            <span class="stat-hint">{{ cancelledCount }} cancelled</span>
          </div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-row">
          <mat-form-field appearance="outline" class="filter-search" subscriptSizing="dynamic">
            <mat-label>Search Purchases</mat-label>
            <input matInput [(ngModel)]="search" (input)="filterData()"
                   placeholder="Search by PO number or supplier name">
            <mat-icon matPrefix>search</mat-icon>
            <button *ngIf="search" matSuffix mat-icon-button type="button" (click)="search = ''; filterData()">
              <mat-icon>close</mat-icon>
            </button>
          </mat-form-field>

          <div class="filter-pills">
            <button type="button" class="pill-btn" [class.active]="statusFilter === 'all'" (click)="setStatusFilter('all')">All</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === 'received'" (click)="setStatusFilter('received')">Received</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === 'pending'" (click)="setStatusFilter('pending')">Pending</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === 'due'" (click)="setStatusFilter('due')">With Due</button>
            <button type="button" class="pill-btn" [class.active]="statusFilter === 'cancelled'" (click)="setStatusFilter('cancelled')">Cancelled</button>
          </div>

          <button mat-stroked-button class="btn-refresh" (click)="load(true)" [disabled]="loading">
            <mat-icon [class.spin]="loading">refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div class="loading-container" *ngIf="loading">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading purchase orders...</p>
      </div>

      <!-- Table Card -->
      <div class="table-card" *ngIf="!loading">
        <div class="table-toolbar" *ngIf="dataSource.filteredData.length > 0">
          <span>Showing <strong>{{ dataSource.filteredData.length }}</strong> of <strong>{{ totalCount }}</strong> purchase orders</span>
        </div>

        <div class="table-wrap">
          <table mat-table [dataSource]="dataSource" matSort class="purchase-table">

            <ng-container matColumnDef="purchaseNo">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Purchase #</th>
              <td mat-cell *matCellDef="let p">
                <button type="button" class="purchase-link" (click)="viewPurchase(p.purchaseId)">
                  {{ p.purchaseNo }}
                </button>
              </td>
            </ng-container>

            <ng-container matColumnDef="supplierName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</th>
              <td mat-cell *matCellDef="let p">
                <div class="supplier-cell">
                  <mat-icon class="cell-icon">storefront</mat-icon>
                  <span class="supplier-name">{{ p.supplierName }}</span>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="purchaseDate">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
              <td mat-cell *matCellDef="let p">
                <span class="date-cell">
                  <mat-icon class="cell-icon">calendar_today</mat-icon>
                  {{ p.purchaseDate | date:'dd MMM yyyy' }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="grandTotal">
              <th mat-header-cell *matHeaderCellDef mat-sort-header class="num-col">Total</th>
              <td mat-cell *matCellDef="let p" class="num-col total-amount">৳{{ p.grandTotal | number:'1.0-0' }}</td>
            </ng-container>

            <ng-container matColumnDef="paidAmount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header class="num-col">Paid</th>
              <td mat-cell *matCellDef="let p" class="num-col">
                <span class="paid-amount">৳{{ getPaidAmount(p) | number:'1.0-0' }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="dueAmount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header class="num-col">Due</th>
              <td mat-cell *matCellDef="let p" class="num-col">
                <span *ngIf="p.status === 3" class="badge-pill badge-muted">—</span>
                <span *ngIf="p.status !== 3" class="badge-pill" [class.badge-due]="p.dueAmount > 0" [class.badge-clear]="!p.dueAmount || p.dueAmount <= 0">
                  {{ p.dueAmount > 0 ? ('৳' + (p.dueAmount | number:'1.0-0')) : 'Paid (৳0)' }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="status">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Status</th>
              <td mat-cell *matCellDef="let p">
                <span class="status-badge" [ngClass]="getStatusClass(p.status)">
                  <span class="status-dot"></span>
                  {{ getStatusLabel(p.status) }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef class="actions-col">Actions</th>
              <td mat-cell *matCellDef="let p" class="actions-col">
                <div class="action-buttons">
                  <button mat-icon-button class="act-view" matTooltip="View Details" (click)="viewPurchase(p.purchaseId)">
                    <mat-icon>visibility</mat-icon>
                  </button>
                  <button mat-icon-button class="act-history" matTooltip="Payment History" (click)="viewPaymentHistory(p.purchaseId)">
                    <mat-icon>history</mat-icon>
                  </button>
                  <button mat-stroked-button class="pay-btn" *ngIf="p.dueAmount > 0 && p.status !== 3" (click)="payDue(p)">
                    <mat-icon>payments</mat-icon> Pay
                  </button>
                  <button mat-icon-button class="act-cancel" matTooltip="Cancel Purchase" *ngIf="p.status !== 3" (click)="cancelPurchase(p)">
                    <mat-icon>cancel</mat-icon>
                  </button>
                </div>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns" class="table-row" [class.cancelled-row]="row.status === 3"></tr>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                <div class="no-data">
                  <div class="empty-icon"><mat-icon>receipt_long</mat-icon></div>
                  <h3>No purchase orders found</h3>
                  <p>Try adjusting your filters or create a new purchase order.</p>
                  <button mat-raised-button class="btn-primary" (click)="newPurchase()">
                    <mat-icon>add</mat-icon> New Purchase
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
      background: linear-gradient(135deg, #4f46e5, #6366f1); color: #ffffff;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 20px rgba(79, 70, 229, 0.25); flex-shrink: 0;
    }
    .header-icon mat-icon { font-size: 28px; width: 28px; height: 28px; }
    .title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .header-left h2 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .count-badge {
      background: #eef2ff; color: #4338ca; border: 1px solid #c7d2fe;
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

    .stats-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;
    }
    .stat-card {
      background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0;
      padding: 18px 20px; display: flex; align-items: center; gap: 16px;
      position: relative; overflow: hidden; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .stat-card::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
    }
    .stat-card.accent-indigo::before { background: linear-gradient(90deg, #4f46e5, #6366f1); }
    .stat-card.accent-emerald::before { background: linear-gradient(90deg, #059669, #10b981); }
    .stat-card.accent-rose::before { background: linear-gradient(90deg, #e11d48, #f43f5e); }
    .stat-card.accent-purple::before { background: linear-gradient(90deg, #7c3aed, #a855f7); }
    .stat-card:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08); }

    .stat-icon {
      width: 50px; height: 50px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .stat-icon.indigo { background: #eef2ff; color: #4f46e5; }
    .stat-icon.emerald { background: #dcfce7; color: #16a34a; }
    .stat-icon.rose { background: #ffe4e6; color: #e11d48; }
    .stat-icon.purple { background: #f3e8ff; color: #7c3aed; }
    .stat-icon mat-icon { font-size: 25px; width: 25px; height: 25px; }

    .stat-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .stat-label { font-size: 12px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; }
    .stat-value { font-size: 23px; font-weight: 800; color: #0f172a; line-height: 1.2; }
    .stat-value.paid { color: #16a34a; }
    .stat-value.due { color: #e11d48; }
    .stat-hint { font-size: 12px; color: #94a3b8; }

    .filter-bar {
      background: #ffffff; border-radius: 14px; border: 1px solid #e2e8f0;
      padding: 16px 20px; margin-bottom: 20px; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }
    .filter-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .filter-search { flex: 1; min-width: 240px; }
    .filter-pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .pill-btn {
      border: 1px solid #cbd5e1; background: #f8fafc; color: #475569;
      border-radius: 999px; padding: 7px 14px; font-size: 12.5px; font-weight: 600; cursor: pointer;
    }
    .pill-btn.active { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }

    .loading-container {
      background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; padding: 56px 24px;
      display: flex; flex-direction: column; align-items: center; gap: 12px; color: #64748b;
    }

    .table-card {
      background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05); overflow: hidden;
    }
    .table-toolbar {
      padding: 12px 20px; border-bottom: 1px solid #f1f5f9; font-size: 13px; color: #64748b;
    }
    .table-toolbar strong { color: #0f172a; }
    .table-wrap { overflow-x: auto; }
    .purchase-table { width: 100%; min-width: 920px; border-collapse: collapse; background: transparent; }
    .purchase-table .mat-mdc-header-row { background: #f8fafc; height: 48px; }
    .purchase-table .mat-mdc-header-cell {
      font-weight: 700 !important; font-size: 12px !important; text-transform: uppercase;
      letter-spacing: 0.4px; color: #475569 !important; padding: 12px 16px !important;
      border-bottom: 1px solid #e2e8f0 !important; white-space: nowrap;
    }
    .purchase-table .mat-mdc-cell {
      padding: 13px 16px !important; font-size: 14px; border-bottom: 1px solid #f1f5f9 !important;
      vertical-align: middle;
    }
    .table-row:hover { background-color: #f8fafc !important; }
    .cancelled-row { opacity: 0.68; }
    .purchase-link {
      background: none; border: none; padding: 0; cursor: pointer;
      font-family: 'Cascadia Code', monospace; font-weight: 700; font-size: 14px; color: #4f46e5;
    }
    .purchase-link:hover { text-decoration: underline; }
    .supplier-cell, .date-cell { display: inline-flex; align-items: center; gap: 7px; }
    .cell-icon { font-size: 16px; width: 16px; height: 16px; color: #94a3b8; flex-shrink: 0; }
    .supplier-name { font-weight: 600; color: #0f172a; }
    .date-cell { color: #64748b; font-size: 13px; white-space: nowrap; }
    .num-col { text-align: right !important; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .purchase-table .mat-mdc-header-cell.num-col ::ng-deep .mat-sort-header-container { justify-content: flex-end; }
    .total-amount { font-weight: 700; color: #0f172a; }
    .paid-amount { font-weight: 600; color: #16a34a; }

    .badge-pill {
      display: inline-flex; align-items: center; padding: 4px 10px;
      border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap;
    }
    .badge-due { background: #ffe4e6; color: #be123c; }
    .badge-clear { background: #dcfce7; color: #15803d; }
    .badge-muted { background: #f1f5f9; color: #64748b; }

    .status-badge {
      display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px;
      border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap;
    }
    .status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
    .status-badge.pending { background: #fef3c7; color: #b45309; }
    .status-badge.received { background: #dcfce7; color: #15803d; }
    .status-badge.cancelled { background: #fee2e2; color: #b91c1c; }

    .actions-col { text-align: right !important; white-space: nowrap; }
    .action-buttons { display: inline-flex; align-items: center; justify-content: flex-end; gap: 4px; }
    .act-view { color: #2563eb !important; }
    .act-history { color: #7c3aed !important; }
    .act-cancel { color: #dc2626 !important; }
    .pay-btn {
      height: 32px; padding: 0 10px !important; border-radius: 8px !important;
      color: #059669 !important; border-color: #a7f3d0 !important; font-size: 12px !important; font-weight: 600 !important;
    }

    .no-data { text-align: center; padding: 56px 24px; }
    .empty-icon {
      width: 68px; height: 68px; margin: 0 auto 12px; border-radius: 50%; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center; color: #94a3b8;
    }
    .empty-icon mat-icon { font-size: 34px; width: 34px; height: 34px; }
    .no-data h3 { margin: 0 0 6px; font-size: 17px; color: #1e293b; }
    .no-data p { margin: 0 0 16px; color: #64748b; }

    /* Dark Mode */
    :host-context(.dark-mode) .page-wrapper { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .stat-card,
    :host-context(.dark-mode) .filter-bar,
    :host-context(.dark-mode) .table-card,
    :host-context(.dark-mode) .loading-container {
      background: #1e293b !important; border-color: #334155 !important; color: #e2e8f0 !important;
    }
    :host-context(.dark-mode) .header-left h2,
    :host-context(.dark-mode) .stat-value,
    :host-context(.dark-mode) .supplier-name,
    :host-context(.dark-mode) .total-amount,
    :host-context(.dark-mode) .table-toolbar strong,
    :host-context(.dark-mode) .no-data h3 { color: #f8fafc !important; }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .stat-label,
    :host-context(.dark-mode) .date-cell,
    :host-context(.dark-mode) .table-toolbar,
    :host-context(.dark-mode) .no-data p { color: #94a3b8 !important; }
    :host-context(.dark-mode) .purchase-table .mat-mdc-header-row { background: #0f172a !important; }
    :host-context(.dark-mode) .purchase-table .mat-mdc-header-cell { color: #cbd5e1 !important; border-bottom-color: #334155 !important; }
    :host-context(.dark-mode) .purchase-table .mat-mdc-cell { border-bottom-color: #334155 !important; color: #e2e8f0; }
    :host-context(.dark-mode) .purchase-link { color: #818cf8; }
    :host-context(.dark-mode) .badge-muted { background: #0f172a; color: #94a3b8; }
    :host-context(.dark-mode) .table-row:hover { background-color: rgba(255, 255, 255, 0.04) !important; }
    :host-context(.dark-mode) .pill-btn { background: #0f172a; border-color: #334155; color: #cbd5e1; }
    :host-context(.dark-mode) .pill-btn.active { background: #4f46e5; border-color: #4f46e5; color: #ffffff; }
    :host-context(.dark-mode) .count-badge { background: rgba(99, 102, 241, 0.18); color: #a5b4fc; border-color: rgba(99, 102, 241, 0.35); }
    :host-context(.dark-mode) .empty-icon { background: #0f172a; }

    @media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 768px) {
      .page-wrapper { padding: 12px; }
      .stats-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class PurchaseListComponent implements OnInit {
  allPurchases: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['purchaseNo', 'supplierName', 'purchaseDate', 'grandTotal', 'paidAmount', 'dueAmount', 'status', 'actions'];

  loading = true;
  search = '';
  statusFilter: 'all' | 'pending' | 'received' | 'due' | 'cancelled' = 'all';

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  constructor(
    private purchaseSvc: PurchaseService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private exportService: ExportService,
    private dialog: MatDialog,
    public router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.purchaseSvc.getAll().subscribe({
      next: r => {
        this.loading = false;
        this.allPurchases = r.success ? (r.data || []) : [];
        this.filterData();
        if (showToast) this.toast.info('Purchase list refreshed.');
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load purchases.');
      }
    });
  }

  setStatusFilter(mode: 'all' | 'pending' | 'received' | 'due' | 'cancelled'): void {
    this.statusFilter = mode;
    this.filterData();
  }

  filterData(): void {
    const kw = this.search.trim().toLowerCase();
    const filtered = this.allPurchases.filter(p => {
      const matchSearch = !kw ||
        (p.purchaseNo || '').toLowerCase().includes(kw) ||
        (p.supplierName || '').toLowerCase().includes(kw);

      let matchStatus = true;
      if (this.statusFilter === 'pending') matchStatus = p.status === 1;
      else if (this.statusFilter === 'received') matchStatus = p.status === 2;
      else if (this.statusFilter === 'cancelled') matchStatus = p.status === 3;
      else if (this.statusFilter === 'due') matchStatus = (p.dueAmount || 0) > 0 && p.status !== 3;

      return matchSearch && matchStatus;
    });

    this.dataSource.data = filtered;
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  get totalCount(): number { return this.allPurchases.length; }
  get totalAmount(): number { return this.allPurchases.filter(p => p.status !== 3).reduce((s, p) => s + (p.grandTotal || 0), 0); }
  get totalPaid(): number { return this.allPurchases.filter(p => p.status !== 3).reduce((s, p) => s + this.getPaidAmount(p), 0); }
  get totalDue(): number { return this.allPurchases.filter(p => p.status !== 3).reduce((s, p) => s + (p.dueAmount || 0), 0); }
  get dueCount(): number { return this.allPurchases.filter(p => p.status !== 3 && (p.dueAmount || 0) > 0).length; }
  get receivedCount(): number { return this.allPurchases.filter(p => p.status === 2).length; }
  get cancelledCount(): number { return this.allPurchases.filter(p => p.status === 3).length; }
  get supplierCount(): number { return new Set(this.allPurchases.map(p => p.supplierName)).size; }

  getPaidAmount(p: any): number {
    return (p.grandTotal || 0) - (p.dueAmount || 0);
  }

  getStatusClass(status: number): string {
    return status === 1 ? 'pending' : status === 2 ? 'received' : 'cancelled';
  }

  getStatusLabel(status: number): string {
    return status === 1 ? 'Pending' : status === 2 ? 'Received' : status === 3 ? 'Cancelled' : 'Unknown';
  }

  newPurchase(): void {
    this.router.navigate(['/purchase/new']);
  }

  viewPurchase(id: number): void {
    this.router.navigate(['/purchase', id]);
  }

  viewPaymentHistory(id: number): void {
    this.router.navigate(['/payment-history', id]);
  }

  payDue(p: any): void {
    const dialogRef = this.dialog.open(SupplierPaymentModalComponent, {
      width: '440px',
      maxWidth: '94vw',
      disableClose: true,
      data: { purchase: p }
    });
    dialogRef.afterClosed().subscribe(saved => {
      if (saved) this.load();
    });
  }

  async cancelPurchase(p: any): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Cancel Purchase ${p.purchaseNo}?`,
      message: 'Remaining batch stock and outstanding supplier due for this purchase will be reverted.',
      confirmText: 'Cancel Purchase',
      cancelText: 'Keep Order',
      type: 'danger'
    });

    if (!confirmed) return;

    this.purchaseSvc.cancelPurchase(p.purchaseId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success(r.message || 'Purchase cancelled successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Failed to cancel purchase.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to cancel purchase.');
      }
    });
  }

  async exportPDF(): Promise<void> {
    const data = this.dataSource.filteredData;
    if (!data.length) {
      this.toast.warning('No purchase orders to export.');
      return;
    }
    const columns = [
      { key: 'purchaseNo', label: 'Purchase #' },
      { key: 'supplierName', label: 'Supplier' },
      { key: 'purchaseDate', label: 'Date' },
      { key: 'grandTotal', label: 'Total' },
      { key: 'dueAmount', label: 'Due' },
      { key: 'statusText', label: 'Status' }
    ];
    const mapped = data.map(p => ({ ...p, statusText: this.getStatusLabel(p.status) }));
    await this.exportService.exportToPdf(mapped, columns, 'Purchase Orders', 'PurchaseList');
  }

  async exportExcel(): Promise<void> {
    const data = this.dataSource.filteredData;
    if (!data.length) {
      this.toast.warning('No purchase orders to export.');
      return;
    }
    const columns = [
      { key: 'purchaseNo', label: 'Purchase #' },
      { key: 'supplierName', label: 'Supplier' },
      { key: 'purchaseDate', label: 'Date' },
      { key: 'grandTotal', label: 'Total (Tk)' },
      { key: 'dueAmount', label: 'Due (Tk)' },
      { key: 'statusText', label: 'Status' }
    ];
    const mapped = data.map(p => ({ ...p, statusText: this.getStatusLabel(p.status) }));
    await this.exportService.exportToExcel(mapped, columns, 'PurchaseList');
  }
}
