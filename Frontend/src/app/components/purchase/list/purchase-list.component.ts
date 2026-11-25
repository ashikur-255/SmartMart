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
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ToastService } from '../../../core/services/toast.service';
import { PurchaseService } from '../../../core/services/purchase.service';
import { SupplierPaymentModalComponent } from './supplier-payment-modal.component';

@Component({
  selector: 'app-purchase-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatProgressSpinnerModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatChipsModule, MatTooltipModule
  ],
  template: `
    <div class="page-wrapper">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>shopping_cart</mat-icon>
          </div>
          <div>
            <h2>Purchase List</h2>
            <p class="header-subtitle">Manage all purchase orders</p>
          </div>
        </div>
        <div class="header-right">
          <span class="count-badge">{{ totalCount }} purchases</span>
          <button mat-raised-button class="btn-primary" (click)="newPurchase()">
            <mat-icon>add</mat-icon> New Purchase
          </button>
          <button mat-stroked-button class="btn-refresh" (click)="load()" [disabled]="loading">
            <mat-icon>refresh</mat-icon>
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon purchases">
            <mat-icon>shopping_cart</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Purchases</span>
            <span class="stat-value">{{ totalPurchases }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon paid">
            <mat-icon>payments</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Paid</span>
            <span class="stat-value paid">৳{{ totalPaid | number:'1.0-0' }}</span>
          </div>
        </div>
        <div class="stat-card" *ngIf="totalDue > 0">
          <div class="stat-icon due">
            <mat-icon>warning</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Total Due</span>
            <span class="stat-value due">৳{{ totalDue | number:'1.0-0' }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon pending">
            <mat-icon>pending</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Pending</span>
            <span class="stat-value pending">{{ pendingCount }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon received">
            <mat-icon>check_circle</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Received</span>
            <span class="stat-value received">{{ receivedCount }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon suppliers">
            <mat-icon>business</mat-icon>
          </div>
          <div class="stat-info">
            <span class="stat-label">Suppliers</span>
            <span class="stat-value suppliers">{{ supplierCount }}</span>
          </div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-row">
          <mat-form-field appearance="outline" class="filter-search">
            <mat-label>🔍 Search purchases</mat-label>
            <input matInput [(ngModel)]="search" (input)="filterData()" placeholder="Purchase # or supplier name...">
            <mat-icon matSuffix *ngIf="search" (click)="search=''; filterData()" class="clear-icon">close</mat-icon>
            <mat-icon matSuffix *ngIf="!search">search</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-status">
            <mat-label>📊 Status</mat-label>
            <mat-select [(value)]="statusFilter" (selectionChange)="filterData()">
              <mat-option value="all">📋 All Status</mat-option>
              <mat-option value="pending">⏳ Pending</mat-option>
              <mat-option value="received">✅ Received</mat-option>
              <mat-option value="cancelled">❌ Cancelled</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-stroked-button class="reset-btn" (click)="clearFilters()">
            <mat-icon>clear</mat-icon> Clear
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div class="loading-container" *ngIf="loading">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading purchases...</p>
      </div>

      <!-- Table -->
      <div class="table-container" *ngIf="!loading">
        <table mat-table [dataSource]="dataSource" matSort class="purchase-table">

          <ng-container matColumnDef="purchaseNo">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Purchase #</th>
            <td mat-cell *matCellDef="let p" (click)="viewPurchase(p.purchaseId)" class="clickable">
              <span class="purchase-id">#{{ p.purchaseNo }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="supplierName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</th>
            <td mat-cell *matCellDef="let p">
              <span class="supplier-name">{{ p.supplierName }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="purchaseDate">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
            <td mat-cell *matCellDef="let p">
              <span class="date-cell">{{ p.purchaseDate | date:'dd/MM/yyyy' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="grandTotal">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Total</th>
            <td mat-cell *matCellDef="let p" class="total-amount">৳{{ p.grandTotal | number:'1.0-0' }}</td>
          </ng-container>

          <ng-container matColumnDef="paidAmount">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Paid</th>
            <td mat-cell *matCellDef="let p">
              <span class="paid-amount">৳{{ getPaidAmount(p) | number:'1.0-0' }}</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="dueAmount">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Due</th>
            <td mat-cell *matCellDef="let p">
              <span class="due-amount" [class.has-due]="p.dueAmount > 0">
                ৳{{ p.dueAmount | number:'1.0-0' }}
              </span>
              <span class="due-badge" *ngIf="p.dueAmount > 0">Due</span>
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let p">
              <span class="status-badge" [class]="getStatusClass(p.status)">
                <span class="status-dot"></span>
                {{ getStatusLabel(p.status) }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef>Actions</th>
            <td mat-cell *matCellDef="let p">
              <div class="action-buttons">
                <button mat-icon-button matTooltip="View Details" (click)="viewPurchase(p.purchaseId)">
                  <mat-icon>visibility</mat-icon>
                </button>
                <button mat-icon-button matTooltip="Payment History" (click)="viewPaymentHistory(p.purchaseId)">
                  <mat-icon>history</mat-icon>
                </button>
                <button mat-stroked-button class="pay-btn" *ngIf="p.dueAmount > 0 && p.status !== 3" (click)="payDue(p)">
                  <mat-icon>payments</mat-icon> Pay
                </button>
                <span class="paid-label" *ngIf="p.dueAmount === 0 && p.status !== 3">
                  <mat-icon>check_circle</mat-icon> Paid
                </span>
                <span class="cancelled-label" *ngIf="p.status === 3">
                  <mat-icon>cancel</mat-icon> Cancelled
                </span>
              </div>
            </td>
          </ng-container>

          <mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></mat-header-row>
          <mat-row *matRowDef="let row; columns: displayedColumns"
                  [class.row-pending]="row.status === 1"
                  [class.row-received]="row.status === 2"
                  [class.row-cancelled]="row.status === 3">
          </mat-row>

          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell" [attr.colspan]="displayedColumns.length">
              <div class="no-data">
                <mat-icon>receipt_long</mat-icon>
                <h3>No purchases found</h3>
                <p>Try adjusting your filters or create a new purchase.</p>
                <button mat-raised-button color="primary" (click)="newPurchase()">
                  <mat-icon>add</mat-icon> New Purchase
                </button>
              </div>
            </td>
          </tr>

        </table>

        <mat-paginator 
          [pageSizeOptions]="[5, 10, 25, 50]"
          [pageSize]="10"
          [length]="totalCount"
          showFirstLastButtons>
        </mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; background: #f0f4f8; min-height: 100vh; }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 24px;
      border-radius: 16px;
      margin-bottom: 24px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
      flex-wrap: wrap;
      gap: 16px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header-icon {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #0d47a1, #1565c0);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-icon mat-icon {
      color: white;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-left h2 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
    }

    .header-subtitle {
      margin: 2px 0 0 0;
      font-size: 13px;
      color: #64748b;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .count-badge {
      background: #f1f5f9;
      color: #0f172a;
      padding: 6px 16px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 600;
    }

    .btn-primary {
      background: #0d47a1 !important;
      color: white !important;
      border-radius: 10px;
      padding: 0 20px;
      height: 44px;
      font-weight: 500;
    }

    .btn-primary:hover {
      background: #072a5e !important;
    }

    .btn-primary mat-icon {
      margin-right: 6px;
    }

    .btn-refresh {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
      height: 44px;
      width: 44px;
      padding: 0 !important;
      min-width: 44px;
      border-radius: 10px !important;
    }

    .btn-refresh:hover {
      background: #f1f5f9 !important;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      margin-bottom: 24px;
    }

    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 18px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      border: 1px solid #e2e8f0;
      transition: all 0.3s;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.08);
    }

    .stat-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .stat-icon mat-icon {
      font-size: 22px;
      width: 22px;
      height: 22px;
      color: white;
    }

    .stat-icon.purchases { background: #0d47a1; }
    .stat-icon.paid { background: #2e7d32; }
    .stat-icon.due { background: #dc2626; }
    .stat-icon.pending { background: #d97706; }
    .stat-icon.received { background: #16a34a; }
    .stat-icon.suppliers { background: #7c3aed; }

    .stat-info {
      display: flex;
      flex-direction: column;
    }

    .stat-label {
      font-size: 11px;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .stat-value {
      font-size: 20px;
      font-weight: 700;
      color: #0f172a;
    }

    .stat-value.paid { color: #2e7d32; }
    .stat-value.due { color: #dc2626; }
    .stat-value.pending { color: #d97706; }
    .stat-value.received { color: #16a34a; }
    .stat-value.suppliers { color: #7c3aed; }

    .filter-bar {
      background: white;
      border-radius: 12px;
      padding: 16px 20px;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .filter-row {
      display: flex;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }

    .filter-search {
      flex: 2;
      min-width: 200px;
    }

    .filter-status {
      flex: 0.8;
      min-width: 140px;
    }

    .reset-btn {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
      height: 48px;
      padding: 0 20px;
    }

    .reset-btn:hover {
      background: #f1f5f9 !important;
    }

    .clear-icon {
      cursor: pointer;
      color: #94a3b8;
    }

    .clear-icon:hover {
      color: #64748b;
    }

    .loading-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      background: white;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .loading-container p {
      margin-top: 16px;
      color: #94a3b8;
    }

    .table-container {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      border: 1px solid #e2e8f0;
    }

    .purchase-table {
      width: 100%;
    }

    ::ng-deep .purchase-table th.mat-header-cell {
      background: #f8fafc !important;
      color: #0f172a !important;
      font-weight: 600 !important;
      font-size: 11px !important;
      padding: 14px 16px !important;
      border-bottom: 2px solid #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    ::ng-deep .purchase-table td.mat-cell {
      padding: 12px 16px !important;
      font-size: 13px;
      color: #1a2332;
      border-bottom: 1px solid #f1f5f9;
    }

    ::ng-deep .purchase-table .mat-mdc-row:hover td {
      background: #f8fafc;
    }

    .clickable {
      cursor: pointer;
    }

    .row-pending td { border-left: 3px solid #d97706; }
    .row-received td { border-left: 3px solid #16a34a; }
    .row-cancelled td { border-left: 3px solid #dc2626; opacity: 0.7; }

    .purchase-id {
      font-weight: 600;
      color: #0d47a1;
    }

    .supplier-name {
      font-weight: 500;
    }

    .date-cell {
      color: #64748b;
      font-size: 12px;
    }

    .total-amount {
      font-weight: 600;
      color: #0d47a1;
    }

    .paid-amount {
      color: #2e7d32;
      font-weight: 500;
    }

    .due-amount {
      color: #94a3b8;
      font-weight: 500;
    }

    .due-amount.has-due {
      color: #dc2626;
      font-weight: 600;
    }

    .due-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      background: #fef2f2;
      color: #dc2626;
      padding: 1px 8px;
      border-radius: 10px;
      margin-left: 6px;
      letter-spacing: 0.3px;
    }

    .status-badge {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .status-badge.pending {
      background: #fffbeb;
      color: #d97706;
    }

    .status-badge.received {
      background: #ecfdf5;
      color: #16a34a;
    }

    .status-badge.cancelled {
      background: #fef2f2;
      color: #dc2626;
    }

    .status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      display: inline-block;
    }

    .status-badge.pending .status-dot { background: #d97706; }
    .status-badge.received .status-dot { background: #16a34a; }
    .status-badge.cancelled .status-dot { background: #dc2626; }

    .action-buttons {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }

    .pay-btn {
      border-radius: 20px !important;
      font-size: 12px !important;
      padding: 0 16px !important;
      height: 32px !important;
      background: #eff6ff !important;
      border-color: #2563eb !important;
      color: #2563eb !important;
      font-weight: 600 !important;
    }

    .pay-btn:hover {
      background: #2563eb !important;
      color: white !important;
    }

    .pay-btn mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      margin-right: 2px;
    }

    .paid-label {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      color: #16a34a;
    }

    .paid-label mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .cancelled-label {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: 600;
      color: #94a3b8;
    }

    .cancelled-label mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }

    .no-data {
      text-align: center;
      padding: 48px 20px;
    }

    .no-data mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: #cbd5e1;
    }

    .no-data h3 {
      margin: 12px 0 8px;
      color: #0f172a;
    }

    .no-data p {
      color: #94a3b8;
      margin: 0 0 16px;
    }

    @media (max-width: 768px) {
      .page-wrapper { padding: 16px; }
      .page-header { flex-direction: column; align-items: stretch; padding: 16px; }
      .header-left { flex-direction: column; align-items: flex-start; }
      .header-right { flex-wrap: wrap; }
      .filter-row { flex-direction: column; }
      .filter-search, .filter-status { width: 100%; flex: unset; }
      .reset-btn { width: 100%; }
      .stats-grid { grid-template-columns: 1fr 1fr; gap: 12px; }
      .stat-card { padding: 14px 16px; }
      .stat-value { font-size: 17px; }
      ::ng-deep .purchase-table { min-width: 700px; }
    }

    @media (max-width: 480px) {
      .stats-grid { grid-template-columns: 1fr; }
      ::ng-deep .purchase-table th.mat-header-cell { font-size: 9px !important; padding: 8px 10px !important; }
      ::ng-deep .purchase-table td.mat-cell { padding: 8px 10px !important; font-size: 11px; }
    }
  `]
})
export class PurchaseListComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['purchaseNo', 'supplierName', 'purchaseDate', 'grandTotal', 'paidAmount', 'dueAmount', 'status', 'actions'];

  allPurchases: any[] = [];
  loading = true;
  totalCount = 0;

  search = '';
  statusFilter = 'all';

  constructor(
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private dialog: MatDialog,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  load(): void {
    this.loading = true;
    this.purchaseService.getAll().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.allPurchases = res.data || [];
          this.totalCount = this.allPurchases.length;
          this.filterData();
        } else {
          this.toast.error('Failed to load purchases');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load purchases');
      }
    });
  }

  filterData(): void {
    let result = [...this.allPurchases];

    if (this.search.trim()) {
      const term = this.search.toLowerCase();
      result = result.filter(p =>
        p.purchaseNo?.toLowerCase().includes(term) ||
        p.supplierName?.toLowerCase().includes(term)
      );
    }

    if (this.statusFilter !== 'all') {
      const statusMap: { [key: string]: number } = {
        pending: 1,
        received: 2,
        cancelled: 3
      };
      const statusValue = statusMap[this.statusFilter];
      if (statusValue !== undefined) {
        result = result.filter(p => p.status === statusValue);
      }
    }

    this.dataSource.data = result;
    this.totalCount = result.length;
  }

  clearFilters(): void {
    this.search = '';
    this.statusFilter = 'all';
    this.filterData();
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

  payDue(purchase: any): void {
    const dialogRef = this.dialog.open(SupplierPaymentModalComponent, {
      width: '420px',
      disableClose: true,
      panelClass: 'payment-dialog',
      data: { purchase: purchase }
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (saved) {
        this.load();
      }
    });
  }

  getPaidAmount(purchase: any): number {
    return (purchase.grandTotal || 0) - (purchase.dueAmount || 0);
  }

  getStatusLabel(status: number): string {
    const labels: { [key: number]: string } = {
      0: 'Draft',
      1: 'Pending',
      2: 'Received',
      3: 'Cancelled'
    };
    return labels[status] || 'Unknown';
  }

  getStatusClass(status: number): string {
    const classes: { [key: number]: string } = {
      0: 'pending',
      1: 'pending',
      2: 'received',
      3: 'cancelled'
    };
    return classes[status] || '';
  }

  get totalPurchases(): number {
    return this.allPurchases.length;
  }

  get totalPaid(): number {
    return this.allPurchases.reduce((sum, p) => {
      const paid = (p.grandTotal || 0) - (p.dueAmount || 0);
      return sum + paid;
    }, 0);
  }

  get totalDue(): number {
    return this.allPurchases.reduce((sum, p) => sum + (p.dueAmount || 0), 0);
  }

  get pendingCount(): number {
    return this.allPurchases.filter(p => p.status === 1).length;
  }

  get receivedCount(): number {
    return this.allPurchases.filter(p => p.status === 2).length;
  }

  get supplierCount(): number {
    return new Set(this.allPurchases.map(p => p.supplierId)).size;
  }
}