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
            <div class="title-row">
              <h2>Payment History</h2>
              <span class="count-badge">{{ totalCount }} {{ totalCount === 1 ? 'payment' : 'payments' }}</span>
            </div>
            <p class="header-subtitle" *ngIf="!purchaseId">All supplier payment records &amp; settlements</p>
            <p class="header-subtitle" *ngIf="purchaseId">Payment ledger for Purchase #{{ purchaseId }}</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-stroked-button class="btn-outline" (click)="goBack()">
            <mat-icon>arrow_back</mat-icon> Back
          </button>
          <button mat-raised-button class="btn-primary" (click)="loadPayments()" [disabled]="loading">
            <mat-icon [class.spin]="loading">refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card accent-indigo">
          <div class="stat-icon indigo"><mat-icon>receipt_long</mat-icon></div>
          <div class="stat-info">
            <span class="stat-label">Total Payments</span>
            <span class="stat-value">{{ dataSource.filteredData.length }}</span>
          </div>
        </div>
        <div class="stat-card accent-emerald">
          <div class="stat-icon emerald"><mat-icon>payments</mat-icon></div>
          <div class="stat-info">
            <span class="stat-label">Total Paid Amount</span>
            <span class="stat-value paid">৳{{ filteredTotalAmount | number:'1.0-2' }}</span>
          </div>
        </div>
        <div class="stat-card accent-blue" *ngIf="purchaseId">
          <div class="stat-icon blue"><mat-icon>tag</mat-icon></div>
          <div class="stat-info">
            <span class="stat-label">Purchase ID</span>
            <span class="stat-value">#{{ purchaseId }}</span>
          </div>
        </div>
        <div class="stat-card accent-purple" *ngIf="!purchaseId">
          <div class="stat-icon purple"><mat-icon>storefront</mat-icon></div>
          <div class="stat-info">
            <span class="stat-label">Suppliers Paid</span>
            <span class="stat-value">{{ uniqueSupplierCount }}</span>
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
        <div class="table-header-info" *ngIf="dataSource.filteredData.length > 0">
          <mat-icon>check_circle</mat-icon>
          <span>Showing <strong>{{ dataSource.filteredData.length }}</strong> payment record(s)</span>
        </div>

        <div class="table-scroll">
          <table mat-table [dataSource]="dataSource" matSort class="modern-table">

            <!-- Purchase No Column -->
            <ng-container matColumnDef="purchaseNo">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Purchase #</th>
              <td mat-cell *matCellDef="let p">
                <button type="button" class="purchase-link" (click)="viewPurchase(p)">
                  {{ p.purchaseNo || ('PUR-' + (p.purchaseId || 'N/A')) }}
                </button>
              </td>
            </ng-container>

            <!-- Supplier Name Column -->
            <ng-container matColumnDef="supplierName">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</th>
              <td mat-cell *matCellDef="let p">
                <div class="supplier-cell">
                  <mat-icon class="cell-icon">storefront</mat-icon>
                  <span>{{ p.supplierName || 'N/A' }}</span>
                </div>
              </td>
            </ng-container>

            <!-- Payment Date Column -->
            <ng-container matColumnDef="paymentDate">
              <th mat-header-cell *matHeaderCellDef mat-sort-header>Date &amp; Time</th>
              <td mat-cell *matCellDef="let p">
                <span class="date-cell">
                  <mat-icon class="cell-icon">calendar_today</mat-icon>
                  {{ p.paymentDate | date:'dd MMM yyyy, hh:mm a' }}
                </span>
              </td>
            </ng-container>

            <!-- Amount Column -->
            <ng-container matColumnDef="amount">
              <th mat-header-cell *matHeaderCellDef mat-sort-header class="num-col">Amount</th>
              <td mat-cell *matCellDef="let p" class="num-col total-amount">৳{{ p.amount | number:'1.0-2' }}</td>
            </ng-container>

            <!-- Payment Method Column -->
            <ng-container matColumnDef="paymentMethod">
              <th mat-header-cell *matHeaderCellDef>Method</th>
              <td mat-cell *matCellDef="let p">
                <span class="method-pill" [ngClass]="'method-' + (p.paymentMethod || 1)">
                  {{ getMethodLabel(p.paymentMethod) }}
                </span>
              </td>
            </ng-container>

            <!-- Transaction Ref Column -->
            <ng-container matColumnDef="transactionRef">
              <th mat-header-cell *matHeaderCellDef>Transaction Ref</th>
              <td mat-cell *matCellDef="let p">
                <span class="ref-text">{{ p.transactionRef || '—' }}</span>
              </td>
            </ng-container>

            <!-- Note Column -->
            <ng-container matColumnDef="note">
              <th mat-header-cell *matHeaderCellDef>Note</th>
              <td mat-cell *matCellDef="let p">
                <span class="note-text">{{ p.note || '—' }}</span>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns; sticky: true"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns" class="table-row"></tr>

            <!-- No Data Row -->
            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                <div class="empty-state">
                  <div class="empty-icon">
                    <mat-icon>payments</mat-icon>
                  </div>
                  <p>No payments found</p>
                  <span>Try clearing search filters or check another purchase order</span>
                </div>
              </td>
            </tr>

          </table>
        </div>

        <mat-paginator
          [pageSizeOptions]="[5, 10, 25, 50]"
          [pageSize]="10"
          showFirstLastButtons>
        </mat-paginator>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; max-width: 1440px; margin: 0 auto; background: #f1f5f9; min-height: calc(100vh - 64px); }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 24px;
      border-radius: 16px;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
      flex-wrap: wrap;
      gap: 16px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .header-icon {
      width: 52px;
      height: 52px;
      background: linear-gradient(135deg, #4f46e5, #6366f1);
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 20px rgba(79, 70, 229, 0.25);
      flex-shrink: 0;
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
      margin: 4px 0 0;
      font-size: 13.5px;
      color: #64748b;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .count-badge {
      background: #eef2ff;
      color: #4338ca;
      border: 1px solid #c7d2fe;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
    }

    .btn-outline {
      height: 40px;
      border-radius: 10px !important;
      font-weight: 600 !important;
    }

    .btn-primary {
      background: linear-gradient(135deg, #4f46e5, #6366f1) !important;
      color: white !important;
      border-radius: 10px !important;
      padding: 0 20px !important;
      height: 40px;
      font-weight: 600 !important;
      box-shadow: 0 6px 16px rgba(79, 70, 229, 0.25) !important;
    }

    .btn-primary ::ng-deep .mdc-button__label,
    .btn-primary mat-icon {
      color: #ffffff !important;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
    .spin { animation: spin 1s linear infinite; }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 20px;
    }

    .stat-card {
      background: white;
      border-radius: 14px;
      padding: 18px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      position: relative;
      overflow: hidden;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      border: 1px solid #e2e8f0;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .stat-card::before {
      content: '';
      position: absolute;
      top: 0; left: 0; right: 0; height: 3px;
    }
    .stat-card.accent-indigo::before { background: linear-gradient(90deg, #4f46e5, #6366f1); }
    .stat-card.accent-emerald::before { background: linear-gradient(90deg, #059669, #10b981); }
    .stat-card.accent-blue::before { background: linear-gradient(90deg, #2563eb, #3b82f6); }
    .stat-card.accent-purple::before { background: linear-gradient(90deg, #7c3aed, #a855f7); }

    .stat-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
    }

    .stat-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .stat-icon.indigo { background: #eef2ff; color: #4f46e5; }
    .stat-icon.emerald { background: #dcfce7; color: #16a34a; }
    .stat-icon.blue { background: #eff6ff; color: #2563eb; }
    .stat-icon.purple { background: #f3e8ff; color: #7c3aed; }

    .stat-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .stat-label {
      font-size: 11.5px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .stat-value {
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
    }

    .stat-value.paid {
      color: #16a34a;
    }

    .filter-bar {
      background: white;
      border-radius: 14px;
      padding: 16px 20px;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }

    .filter-row {
      display: flex;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
    }

    .filter-search {
      flex: 2;
      min-width: 220px;
    }

    .filter-status {
      flex: 0.8;
      min-width: 160px;
    }

    .reset-btn {
      border-color: #cbd5e1 !important;
      color: #475569 !important;
      height: 44px;
      padding: 0 18px;
      border-radius: 10px !important;
      font-weight: 600 !important;
    }

    .reset-btn:hover {
      background: #f8fafc !important;
    }

    .table-wrap {
      background: white;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
      border: 1px solid #e2e8f0;
    }

    .table-header-info {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 20px;
      background: #f0fdf4;
      border-bottom: 1px solid #dcfce7;
      color: #15803d;
      font-weight: 500;
      font-size: 13.5px;
    }

    .table-header-info mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .table-scroll {
      overflow-x: auto;
    }

    .modern-table {
      width: 100%;
      min-width: 820px;
      border-collapse: collapse;
      background: transparent;
    }

    .modern-table .mat-mdc-header-row {
      background: #f8fafc;
      height: 48px;
    }

    .modern-table .mat-mdc-header-cell {
      color: #475569 !important;
      font-weight: 700 !important;
      font-size: 12px !important;
      padding: 12px 16px !important;
      border-bottom: 1px solid #e2e8f0 !important;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      white-space: nowrap;
    }

    .modern-table .mat-mdc-cell {
      padding: 14px 16px !important;
      font-size: 14px;
      color: #1e293b;
      border-bottom: 1px solid #f1f5f9 !important;
      vertical-align: middle;
    }

    .table-row:hover td {
      background: #f8fafc;
    }

    .purchase-link {
      background: none;
      border: none;
      padding: 0;
      cursor: pointer;
      font-family: 'Cascadia Code', monospace;
      font-weight: 700;
      font-size: 14px;
      color: #4f46e5;
    }

    .purchase-link:hover {
      text-decoration: underline;
    }

    .supplier-cell,
    .date-cell {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .cell-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: #94a3b8;
      flex-shrink: 0;
    }

    .supplier-cell {
      font-weight: 600;
      color: #0f172a;
    }

    .date-cell {
      color: #64748b;
      font-size: 13px;
      white-space: nowrap;
    }

    .num-col {
      text-align: right !important;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }

    .modern-table .mat-mdc-header-cell.num-col ::ng-deep .mat-sort-header-container {
      justify-content: flex-end;
    }

    .total-amount {
      font-weight: 700;
      color: #16a34a !important;
    }

    .method-pill {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      background: #eff6ff;
      color: #2563eb;
      white-space: nowrap;
    }

    .method-pill.method-0,
    .method-pill.method-1 { background: #ecfdf5; color: #059669; }
    .method-pill.method-2 { background: #eff6ff; color: #2563eb; }
    .method-pill.method-3 { background: #fdf2f8; color: #db2777; }
    .method-pill.method-4 { background: #fff7ed; color: #ea580c; }
    .method-pill.method-5 { background: #f5f3ff; color: #7c3aed; }

    .ref-text,
    .note-text {
      color: #475569;
      font-size: 13.5px;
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
    :host-context(.dark-mode) .stat-value,
    :host-context(.dark-mode) .supplier-cell { color: #f8fafc !important; }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .stat-label,
    :host-context(.dark-mode) .date-cell,
    :host-context(.dark-mode) .ref-text,
    :host-context(.dark-mode) .note-text { color: #94a3b8 !important; }
    :host-context(.dark-mode) .modern-table .mat-mdc-header-row { background: #0f172a !important; }
    :host-context(.dark-mode) .modern-table .mat-mdc-header-cell { color: #cbd5e1 !important; border-bottom-color: #334155 !important; }
    :host-context(.dark-mode) .modern-table .mat-mdc-cell { color: #e2e8f0 !important; border-bottom-color: #334155 !important; }
    :host-context(.dark-mode) .table-row:hover td { background: rgba(255, 255, 255, 0.04) !important; }
    :host-context(.dark-mode) .purchase-link { color: #818cf8; }
    :host-context(.dark-mode) .count-badge { background: rgba(99, 102, 241, 0.18); color: #a5b4fc; border-color: rgba(99, 102, 241, 0.35); }
    :host-context(.dark-mode) .table-header-info { background: rgba(16, 185, 129, 0.12); border-bottom-color: rgba(16, 185, 129, 0.25); color: #34d399; }
    :host-context(.dark-mode) .btn-outline,
    :host-context(.dark-mode) .reset-btn { border-color: #475569 !important; color: #e2e8f0 !important; }
  `]
})
export class PaymentHistoryComponent implements OnInit {
  @Input() purchaseId?: number;
  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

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

  get filteredTotalAmount(): number {
    return this.dataSource.filteredData.reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
  }

  get uniqueSupplierCount(): number {
    return new Set(this.dataSource.filteredData.map((p: any) => p.supplierName).filter(Boolean)).size;
  }

  viewPurchase(p: any): void {
    const id = p?.purchaseId || this.purchaseId;
    if (id) {
      this.router.navigate(['/purchase', id]);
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