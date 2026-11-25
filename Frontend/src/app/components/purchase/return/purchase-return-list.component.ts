// src/app/components/purchase/purchase-return-list.component.ts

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
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { PurchaseService } from '../../../core/services/purchase.service';
import { ToastService } from '../../../core/services/toast.service';


@Component({
  selector: 'app-purchase-return-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatPaginatorModule, MatSortModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatChipsModule, MatProgressSpinnerModule, MatTooltipModule,
    MatDialogModule
  ],
  template: `
    <div class="page-wrapper">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h2><mat-icon>assignment_return</mat-icon> Purchase Returns</h2>
          <span class="count-badge">{{ totalCount }} returns</span>
        </div>
        <div class="header-right">
          <button mat-raised-button color="primary" (click)="newReturn()">
            <mat-icon>add</mat-icon> New Return
          </button>
          <button mat-stroked-button (click)="load()" [disabled]="loading">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-label">Total Returns</span>
          <span class="stat-value">{{ totalCount }}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Pending</span>
          <span class="stat-value pending">{{ pendingCount }}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Approved</span>
          <span class="stat-value approved">{{ approvedCount }}</span>
        </div>
        <div class="stat-card">
          <span class="stat-label">Completed</span>
          <span class="stat-value completed">{{ completedCount }}</span>
        </div>
      </div>

      <!-- Filter -->
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Search</mat-label>
          <input matInput (keyup)="applyFilter($event)" placeholder="Return # or supplier">
        </mat-form-field>
        <mat-form-field appearance="outline" class="status-filter">
          <mat-label>Status</mat-label>
          <mat-select [(value)]="statusFilter" (selectionChange)="filterByStatus()">
            <mat-option value="all">All</mat-option>
            <mat-option value="0">Pending</mat-option>
            <mat-option value="1">Approved</mat-option>
            <mat-option value="2">Rejected</mat-option>
            <mat-option value="3">Cancelled</mat-option>
            <mat-option value="4">Completed</mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <!-- Table -->
      <div class="table-wrap">
        <mat-table [dataSource]="dataSource" matSort>
          
          <ng-container matColumnDef="returnNumber">
            <mat-header-cell *matHeaderCellDef mat-sort-header>Return #</mat-header-cell>
            <mat-cell *matCellDef="let r" class="clickable" (click)="viewReturn(r.purchaseReturnId)">
              <span class="return-number">{{ r.returnNumber }}</span>
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="purchaseNo">
            <mat-header-cell *matHeaderCellDef mat-sort-header>Purchase #</mat-header-cell>
            <mat-cell *matCellDef="let r">{{ r.purchaseNo }}</mat-cell>
          </ng-container>

          <ng-container matColumnDef="supplierName">
            <mat-header-cell *matHeaderCellDef mat-sort-header>Supplier</mat-header-cell>
            <mat-cell *matCellDef="let r">{{ r.supplierName }}</mat-cell>
          </ng-container>

          <ng-container matColumnDef="returnDate">
            <mat-header-cell *matHeaderCellDef mat-sort-header>Return Date</mat-header-cell>
            <mat-cell *matCellDef="let r">{{ r.returnDate | date:'dd/MM/yyyy' }}</mat-cell>
          </ng-container>

          <ng-container matColumnDef="totalReturnAmount">
            <mat-header-cell *matHeaderCellDef mat-sort-header>Amount</mat-header-cell>
            <mat-cell *matCellDef="let r" class="amount-cell">
              ৳{{ r.totalReturnAmount | number:'1.0-2' }}
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="refundAmount">
            <mat-header-cell *matHeaderCellDef mat-sort-header>Refund</mat-header-cell>
            <mat-cell *matCellDef="let r">
              <span *ngIf="r.refundAmount" class="refund-amount">
                ৳{{ r.refundAmount | number:'1.0-2' }}
              </span>
              <span *ngIf="!r.refundAmount" class="na">—</span>
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="status">
            <mat-header-cell *matHeaderCellDef>Status</mat-header-cell>
            <mat-cell *matCellDef="let r">
              <mat-chip [color]="getStatusColor(r.status)" selected size="small">
                {{ getStatusLabel(r.status) }}
              </mat-chip>
            </mat-cell>
          </ng-container>

          <ng-container matColumnDef="actions">
            <mat-header-cell *matHeaderCellDef>Actions</mat-header-cell>
            <mat-cell *matCellDef="let r">
              <button mat-icon-button matTooltip="View" (click)="viewReturn(r.purchaseReturnId)">
                <mat-icon>visibility</mat-icon>
              </button>
              <button mat-icon-button matTooltip="Process Refund" 
                      *ngIf="r.status === 1 && !r.refundAmount"
                      (click)="processRefund(r.purchaseReturnId)">
                <mat-icon color="primary">payments</mat-icon>
              </button>
            </mat-cell>
          </ng-container>

          <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
          <mat-row *matRowDef="let row; columns: displayedColumns"></mat-row>

          <tr class="mat-row" *matNoDataRow>
            <td class="mat-cell" [attr.colspan]="displayedColumns.length">
              <div class="empty-state">
                <mat-icon>assignment_return</mat-icon>
                <h3>No Returns Found</h3>
                <p>No purchase returns have been created yet.</p>
              </div>
            </td>
          </tr>

        </mat-table>

        <mat-paginator [pageSizeOptions]="[5, 10, 25, 50]" [pageSize]="10" [length]="totalCount">
        </mat-paginator>

        <div class="loading-overlay" *ngIf="loading">
          <mat-spinner diameter="40"></mat-spinner>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; background: #f0f4f8; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; background: white; padding: 16px 24px; border-radius: 12px; margin-bottom: 20px; }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-left h2 { display: flex; align-items: center; gap: 10px; margin: 0; }
    .count-badge { background: #e8edf2; padding: 4px 14px; border-radius: 20px; font-size: 14px; }
    .header-right { display: flex; gap: 12px; }

    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; margin-bottom: 20px; }
    .stat-card { background: white; padding: 16px 20px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .stat-label { display: block; font-size: 12px; color: #94a3b8; text-transform: uppercase; }
    .stat-value { display: block; font-size: 22px; font-weight: 700; color: #0f172a; }
    .stat-value.pending { color: #f59e0b; }
    .stat-value.approved { color: #2563eb; }
    .stat-value.completed { color: #16a34a; }

    .filter-bar { display: flex; gap: 16px; background: white; padding: 16px; border-radius: 10px; margin-bottom: 20px; }
    .search-field { flex: 2; }
    .status-filter { flex: 1; }

    .table-wrap { background: white; border-radius: 12px; overflow: hidden; position: relative; }
    .clickable { cursor: pointer; }
    .return-number { font-weight: 600; color: #2563eb; }
    .amount-cell { font-weight: 600; }
    .refund-amount { color: #16a34a; font-weight: 600; }
    .na { color: #94a3b8; }

    .loading-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; z-index: 10; }

    .empty-state { text-align: center; padding: 60px 20px; color: #94a3b8; }
    .empty-state mat-icon { font-size: 64px; width: 64px; height: 64px; color: #cbd5e1; }
    .empty-state h3 { margin: 16px 0 8px; color: #0f172a; }

    @media (max-width: 768px) {
      .page-header { flex-direction: column; gap: 12px; }
      .filter-bar { flex-direction: column; }
      .search-field, .status-filter { width: 100%; }
      .stats-grid { grid-template-columns: 1fr 1fr; }
    }
  `]
})
export class PurchaseReturnListComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['returnNumber', 'purchaseNo', 'supplierName', 'returnDate', 'totalReturnAmount', 'refundAmount', 'status', 'actions'];

  loading = false;
  totalCount = 0;
  statusFilter = 'all';

  constructor(
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private router: Router,
    private dialog: MatDialog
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
    this.purchaseService.getAllReturns().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          const data = res.data || [];
          this.dataSource.data = data;
          this.totalCount = data.length;
          this.filterByStatus();
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load returns');
      }
    });
  }

  get pendingCount(): number {
    return this.dataSource.data.filter(r => r.status === 0).length;
  }

  get approvedCount(): number {
    return this.dataSource.data.filter(r => r.status === 1).length;
  }

  get completedCount(): number {
    return this.dataSource.data.filter(r => r.status === 4).length;
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  filterByStatus(): void {
    if (this.statusFilter === 'all') {
      this.dataSource.filter = '';
    } else {
      this.dataSource.filter = `status:${this.statusFilter}`;
    }
  }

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

  getStatusColor(status: number): string {
    const colors: { [key: number]: string } = {
      0: 'warn',
      1: 'primary',
      2: 'warn',
      3: 'warn',
      4: 'primary'
    };
    return colors[status] || 'default';
  }

  newReturn(): void {
    this.router.navigate(['/purchase-return/new']);
  }

  viewReturn(id: number): void {
    this.router.navigate(['/purchase-return', id]);
  }

  processRefund(id: number): void {
    if (!confirm('Process refund for this return?')) return;
    
    this.purchaseService.processReturnRefund(id).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success('Refund processed successfully!');
          this.load();
        } else {
          this.toast.error(res?.message || 'Failed to process refund');
        }
      },
      error: () => this.toast.error('Failed to process refund')
    });
  }
}