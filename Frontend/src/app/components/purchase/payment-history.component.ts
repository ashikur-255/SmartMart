// src/app/components/purchase/payment-history.component.ts

import { Component, OnInit, Input, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { PurchaseService } from '../../core/services/purchase.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-payment-history',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatChipsModule, MatDividerModule,
    MatProgressSpinnerModule, MatTooltipModule,
    MatFormFieldModule, MatInputModule, MatSelectModule
  ],
  template: `
    <div class="page-wrapper">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>payments</mat-icon>
          </div>
          <div>
            <h2>Payment History</h2>
            <p class="header-subtitle" *ngIf="!purchaseId">All supplier payments</p>
            <p class="header-subtitle" *ngIf="purchaseId">Payment history for purchase #{{ purchaseId }}</p>
          </div>
        </div>
        <div class="header-right">
          <span class="count-badge">{{ totalCount }} payments</span>
          <button mat-stroked-button (click)="goBack()">
            <mat-icon>arrow_back</mat-icon> Back
          </button>
          <button mat-raised-button class="btn-primary" (click)="loadPayments()" [disabled]="loading">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Payments</span>
            <span class="stat-value">{{ totalCount }}</span>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-info">
            <span class="stat-label">Total Amount</span>
            <span class="stat-value paid">৳{{ totalAmount | number:'1.0-2' }}</span>
          </div>
        </div>
        <div class="stat-card" *ngIf="purchaseId">
          <div class="stat-info">
            <span class="stat-label">Purchase #</span>
            <span class="stat-value">{{ purchaseId }}</span>
          </div>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-row">
          <mat-form-field appearance="outline" class="filter-search" subscriptSizing="dynamic">
            <mat-label>Search</mat-label>
            <input matInput [(ngModel)]="searchTerm" (input)="applyCombinedFilter()" placeholder="Search by PO #, supplier, ref, or note">
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-status" subscriptSizing="dynamic">
            <mat-label>Payment Method</mat-label>
            <mat-select [(value)]="methodFilter" (selectionChange)="applyCombinedFilter()">
              <mat-option value="all">All Methods</mat-option>
              <mat-option value="1">Cash</mat-option>
              <mat-option value="2">Card</mat-option>
              <mat-option value="3">bKash</mat-option>
              <mat-option value="4">Nagad</mat-option>
              <mat-option value="5">Rocket</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-stroked-button class="reset-btn" (click)="clearFilters()">
            <mat-icon>clear</mat-icon> Clear
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div class="loading-state" *ngIf="loading">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading payment history...</p>
      </div>

      <!-- Table -->
      <div class="table-wrap" *ngIf="!loading">
        
        <!-- Show count -->
        <div class="table-header-info" *ngIf="dataSource.data.length > 0">
          <span>✅ Showing {{ dataSource.data.length }} payment(s)</span>
        </div>

        <!-- ✅ Fixed: Add mat-table with proper column definitions -->
        <table mat-table [dataSource]="dataSource" matSort class="modern-table">

          <!-- Purchase No Column -->
          <ng-container matColumnDef="purchaseNo">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Purchase #</th>
            <td mat-cell *matCellDef="let p">
              <span class="purchase-id">{{ p.purchaseNo || 'N/A' }}</span>
            </td>
          </ng-container>

          <!-- Supplier Name Column -->
          <ng-container matColumnDef="supplierName">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</th>
            <td mat-cell *matCellDef="let p">{{ p.supplierName || 'N/A' }}</td>
          </ng-container>

          <!-- Payment Date Column -->
          <ng-container matColumnDef="paymentDate">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Date</th>
            <td mat-cell *matCellDef="let p">
              <span class="date-cell">
                <mat-icon>calendar_today</mat-icon>
                {{ p.paymentDate | date:'dd MMM yyyy, hh:mm a' }}
              </span>
            </td>
          </ng-container>

          <!-- Amount Column -->
          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef mat-sort-header>Amount</th>
            <td mat-cell *matCellDef="let p" class="total-amount">৳{{ p.amount | number:'1.0-2' }}</td>
          </ng-container>

          <!-- Payment Method Column -->
          <ng-container matColumnDef="paymentMethod">
            <th mat-header-cell *matHeaderCellDef>Method</th>
            <td mat-cell *matCellDef="let p">
              <mat-chip [color]="getMethodColor(p.paymentMethod)" selected size="small">
                {{ getMethodLabel(p.paymentMethod) }}
              </mat-chip>
            </td>
          </ng-container>

          <!-- Transaction Ref Column -->
          <ng-container matColumnDef="transactionRef">
            <th mat-header-cell *matHeaderCellDef>Transaction</th>
            <td mat-cell *matCellDef="let p">{{ p.transactionRef || '—' }}</td>
          </ng-container>

          <!-- Note Column -->
          <ng-container matColumnDef="note">
            <th mat-header-cell *matHeaderCellDef>Note</th>
            <td mat-cell *matCellDef="let p">{{ p.note || '—' }}</td>
          </ng-container>

          <!-- ✅ Fixed: Header and Row definitions -->
          <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
          <mat-row *matRowDef="let row; columns: displayedColumns" class="table-row"></mat-row>

          <!-- No Data Row -->
          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell" [attr.colspan]="displayedColumns.length">
              <div class="empty-state">
                <div class="empty-icon">
                  <mat-icon>payments</mat-icon>
                </div>
                <p>No payments found</p>
                <span>No payment history available</span>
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
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      border: 1px solid #e2e8f0;
      transition: all 0.3s;
    }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.08);
    }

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

    .stat-value.paid {
      color: #2e7d32;
    }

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
      border-radius: 10px !important;
    }

    .reset-btn:hover {
      background: #f1f5f9 !important;
    }

    .table-wrap {
      background: white;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      border: 1px solid #e2e8f0;
    }

    .table-header-info {
      padding: 12px 16px;
      background: #f0fdf4;
      border-bottom: 1px solid #dcfce7;
      color: #16a34a;
      font-weight: 500;
      font-size: 14px;
    }

    .modern-table {
      width: 100%;
    }

    ::ng-deep .modern-table th.mat-header-cell {
      background: #f8fafc !important;
      color: #0f172a !important;
      font-weight: 600 !important;
      font-size: 11px !important;
      padding: 14px 16px !important;
      border-bottom: 2px solid #e2e8f0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    ::ng-deep .modern-table td.mat-cell {
      padding: 12px 16px !important;
      font-size: 13px;
      color: #1a2332;
      border-bottom: 1px solid #f1f5f9;
    }

    ::ng-deep .table-row:hover td {
      background: #f8fafc;
    }

    .purchase-id {
      font-weight: 600;
      color: #0d47a1;
    }

    .date-cell {
      display: flex;
      align-items: center;
      gap: 4px;
      color: #64748b;
      font-size: 12px;
    }

    .date-cell mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: #94a3b8;
    }

    .total-amount {
      font-weight: 600;
      color: #0d47a1;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      background: white;
      border-radius: 12px;
      color: #94a3b8;
    }

    .loading-state p {
      margin-top: 16px;
    }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      color: #94a3b8;
    }

    .empty-icon mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
      color: #cbd5e1;
    }

    .empty-state p {
      font-size: 16px;
      color: #64748b;
      margin: 12px 0 4px 0;
    }

    .empty-state span {
      font-size: 13px;
      color: #94a3b8;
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
      ::ng-deep .modern-table { min-width: 700px; }
    }

    @media (max-width: 480px) {
      .stats-grid { grid-template-columns: 1fr; }
      ::ng-deep .modern-table th.mat-header-cell { font-size: 9px !important; padding: 8px 10px !important; }
      ::ng-deep .modern-table td.mat-cell { padding: 8px 10px !important; font-size: 11px; }
    }

    :host-context(.dark-mode) .page-wrapper { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .stat-card,
    :host-context(.dark-mode) .filter-bar,
    :host-context(.dark-mode) .table-wrap,
    :host-context(.dark-mode) .loading-state {
      background: #1e293b !important; border-color: #334155 !important; color: #e2e8f0 !important;
    }
    :host-context(.dark-mode) .header-left h2,
    :host-context(.dark-mode) .stat-value { color: #f8fafc !important; }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .stat-label { color: #94a3b8 !important; }
  `]
})
export class PaymentHistoryComponent implements OnInit, AfterViewInit {
  @Input() purchaseId?: number;
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  allPayments: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['purchaseNo', 'supplierName', 'paymentDate', 'amount', 'paymentMethod', 'transactionRef', 'note'];

  loading = false;
  totalCount = 0;
  totalAmount = 0;
  searchTerm = '';
  methodFilter = 'all';

  constructor(
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const paramId = this.route.snapshot.params['purchaseId'];
    if (paramId && !this.purchaseId) {
      this.purchaseId = Number(paramId);
    }
    this.loadPayments();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadPayments(): void {
    this.loading = true;
    this.purchaseService.getPaymentHistory(this.purchaseId).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.allPayments = res.data || [];
          this.totalCount = this.allPayments.length;
          this.totalAmount = this.allPayments.reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
          this.applyCombinedFilter();
        } else {
          this.toast.error(res?.message || 'Failed to load payment history.');
        }
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load payment history.');
      }
    });
  }

  applyCombinedFilter(): void {
    const kw = this.searchTerm.trim().toLowerCase();
    const filtered = this.allPayments.filter(p => {
      const matchSearch = !kw ||
        (p.purchaseNo || '').toLowerCase().includes(kw) ||
        (p.supplierName || '').toLowerCase().includes(kw) ||
        (p.transactionRef || '').toLowerCase().includes(kw) ||
        (p.note || '').toLowerCase().includes(kw);

      const matchMethod = this.methodFilter === 'all' || String(p.paymentMethod) === this.methodFilter;
      return matchSearch && matchMethod;
    });

    this.dataSource.data = filtered;
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.methodFilter = 'all';
    this.applyCombinedFilter();
  }

  getMethodLabel(method: number): string {
    const labels: { [key: number]: string } = {
      0: 'Cash',
      1: 'Cash',
      2: 'Card',
      3: 'bKash',
      4: 'Nagad',
      5: 'Rocket',
      6: 'Credit'
    };
    return labels[method] || 'Cash';
  }

  getMethodColor(method: number): string {
    const colors: { [key: number]: string } = {
      0: 'primary',
      1: 'accent',
      2: 'accent',
      3: 'accent',
      4: 'primary'
    };
    return colors[method] || 'default';
  }

  goBack(): void {
    if (this.purchaseId) {
      this.router.navigate(['/purchase', this.purchaseId]);
    } else {
      this.router.navigate(['/purchase']);
    }
  }
}