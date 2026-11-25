// src/app/components/sales/refund/refund-list.component.ts

import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';

import { ToastService } from '../../../core/services/toast.service';
import { SaleReturnService } from '../../../core/services/sale-expense.service';
import { RefundMethod } from '../../../models/sale.model';

@Component({
  selector: 'app-refund-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatButtonModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
  ],
  template: `
    <div class="refund-list-container">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <h1><mat-icon>payments</mat-icon> Refund History</h1>
          <span class="count">{{ totalCount }} refunds</span>
        </div>
        <div class="header-right">
          <button mat-raised-button color="primary" (click)="load()" [disabled]="isLoading">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
        <div class="filter-row">
          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Search</mat-label>
            <input matInput (keyup)="applyFilter($event)" placeholder="Search by return # or customer" />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>
          
          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Refund Method</mat-label>
            <mat-select [(ngModel)]="selectedMethod" (selectionChange)="applyMethodFilter()">
              <mat-option value="">All Methods</mat-option>
              <mat-option *ngFor="let option of methodOptions" [value]="option.value">
                {{ option.label }}
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>From Date</mat-label>
            <input matInput [matDatepicker]="fromPicker" [(ngModel)]="fromDate" />
            <mat-datepicker-toggle matSuffix [for]="fromPicker"></mat-datepicker-toggle>
            <mat-datepicker #fromPicker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>To Date</mat-label>
            <input matInput [matDatepicker]="toPicker" [(ngModel)]="toDate" />
            <mat-datepicker-toggle matSuffix [for]="toPicker"></mat-datepicker-toggle>
            <mat-datepicker #toPicker></mat-datepicker>
          </mat-form-field>

          <button mat-stroked-button (click)="applyDateFilter()">
            <mat-icon>filter_list</mat-icon> Apply
          </button>
          <button mat-stroked-button (click)="clearFilters()">
            <mat-icon>clear</mat-icon> Clear
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="table-card">
        <div class="table-container">
          <mat-table [dataSource]="dataSource" matSort>
            
            <ng-container matColumnDef="returnNumber">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Return #</mat-header-cell>
              <mat-cell *matCellDef="let r" (click)="viewRefund(r.saleReturnId)" class="clickable">
                <span class="return-number">{{ r.returnNumber }}</span>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundDate">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Refund Date</mat-header-cell>
              <mat-cell *matCellDef="let r">{{ r.refundDate | date:'dd MMM yyyy, hh:mm a' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="customerName">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Customer</mat-header-cell>
              <mat-cell *matCellDef="let r">{{ r.customerName || 'Walk-in' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundAmount">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Amount</mat-header-cell>
              <mat-cell *matCellDef="let r" class="amount-cell">
                ৳{{ r.refundAmount | number:'1.0-2' }}
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundMethod">
              <mat-header-cell *matHeaderCellDef>Method</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <mat-chip [color]="getMethodColor(r.refundMethod)" selected size="small">
                  {{ getMethodLabel(r.refundMethod) }}
                </mat-chip>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundTransactionId">
              <mat-header-cell *matHeaderCellDef>Transaction ID</mat-header-cell>
              <mat-cell *matCellDef="let r">{{ r.refundTransactionId || '—' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="status">
              <mat-header-cell *matHeaderCellDef>Status</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <mat-chip color="primary" selected size="small">
                  <mat-icon>check_circle</mat-icon> Completed
                </mat-chip>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="actions">
              <mat-header-cell *matHeaderCellDef>Actions</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <button mat-icon-button matTooltip="View Details" (click)="viewRefund(r.saleReturnId)">
                  <mat-icon>visibility</mat-icon>
                </button>
                <button mat-icon-button matTooltip="View Return" (click)="viewReturn(r.saleReturnId)">
                  <mat-icon>receipt_long</mat-icon>
                </button>
              </mat-cell>
            </ng-container>

            <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
            <mat-row *matRowDef="let row; columns: displayedColumns;"></mat-row>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                <div class="empty-state">
                  <mat-icon>payments</mat-icon>
                  <h3>No Refunds Found</h3>
                  <p *ngIf="isLoading">Loading refunds...</p>
                  <p *ngIf="!isLoading">No refunds have been processed yet.</p>
                </div>
              </td>
            </tr>

          </mat-table>

          <div class="loading-overlay" *ngIf="isLoading">
            <mat-spinner diameter="40"></mat-spinner>
          </div>
        </div>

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
    .refund-list-container { padding: 20px; background: #f1f5f9; min-height: 100vh; }
    
    .page-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 20px; padding: 16px 24px; background: white;
      border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-left h1 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 22px; font-weight: 600; color: #1a237e; }
    .header-left h1 mat-icon { color: #1976d2; font-size: 28px; width: 28px; height: 28px; }
    .count { background: #e3f2fd; color: #1976d2; padding: 4px 14px; border-radius: 20px; font-size: 14px; font-weight: 500; }

    .filter-bar { margin-bottom: 20px; }
    .filter-row {
      display: flex; gap: 16px; align-items: center; flex-wrap: wrap;
      background: white; padding: 12px 16px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }
    .search-field { flex: 2; min-width: 200px; }
    .filter-field { flex: 1; min-width: 150px; }

    .table-card { background: white; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); overflow: hidden; }
    .table-container { position: relative; overflow-x: auto; padding: 0 16px; }
    .clickable { cursor: pointer; }
    .return-number { font-weight: 500; color: #1976d2; }
    .amount-cell { font-weight: 600; color: #0f172a; }

    .loading-overlay {
      position: absolute; top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(255,255,255,0.7); display: flex; align-items: center; justify-content: center; z-index: 10;
    }

    .empty-state {
      text-align: center; padding: 60px 20px; color: #94a3b8;
    }
    .empty-state mat-icon { font-size: 64px; width: 64px; height: 64px; color: #cbd5e1; }
    .empty-state h3 { margin: 16px 0 8px; color: #0f172a; font-size: 18px; }
    .empty-state p { margin: 0; font-size: 14px; }

    @media (max-width: 768px) {
      .filter-row { flex-direction: column; }
      .search-field { flex: 1; width: 100%; }
      .filter-field { width: 100%; }
    }
  `]
})
export class RefundListComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['returnNumber', 'refundDate', 'customerName', 'refundAmount', 'refundMethod', 'refundTransactionId', 'status', 'actions'];

  isLoading = false;
  totalCount = 0;

  selectedMethod: RefundMethod | string = '';
  fromDate: Date | null = null;
  toDate: Date | null = null;

  methodOptions = [
    { value: RefundMethod.Cash, label: 'Cash Refund' },
    { value: RefundMethod.Bkash, label: 'bKash' },
    { value: RefundMethod.Nagad, label: 'Nagad' },
    { value: RefundMethod.Rocket, label: 'Rocket' },
    { value: RefundMethod.BankTransfer, label: 'Bank Transfer' },
    { value: RefundMethod.StoreCredit, label: 'Store Credit' }
  ];

  RefundMethod = RefundMethod;

  constructor(
    private saleReturnService: SaleReturnService,
    private toast: ToastService,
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
    this.isLoading = true;
    console.log('🔄 Loading refunds...');
    
    this.saleReturnService.getAllRefunds().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        console.log('📦 Refund API Response:', res);
        
        if (res?.success) {
          const data = res.data || [];
          console.log('💰 Refund Data:', data);
          console.log('📊 Total Refunds:', data.length);
          
          this.dataSource.data = data;
          this.totalCount = data.length;
          
          if (data.length === 0) {
            this.toast.info('No refunds found');
          } else {
            this.toast.success(`${data.length} refunds loaded successfully`);
          }
        } else {
          console.error('❌ API Error:', res);
          this.toast.error('Failed to load refunds');
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('❌ HTTP Error:', err);
        this.toast.error('Failed to load refunds');
        
        // Fallback: SaleReturn থেকে দেখান
        this.loadFromSaleReturn();
      }
    });
  }

  private loadFromSaleReturn(): void {
    console.log('🔄 Loading from SaleReturn as fallback...');
    this.saleReturnService.getAll().subscribe({
      next: (res: any) => {
        if (res?.success) {
          const allData = res.data || [];
          const refundedData = allData.filter((r: any) => 
            r.isRefundProcessed === true || 
            (r.refundAmount !== null && r.refundAmount > 0)
          );
          console.log('💰 Refunded from SaleReturn:', refundedData);
          this.dataSource.data = refundedData;
          this.totalCount = refundedData.length;
        }
      }
    });
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  applyMethodFilter(): void {
    if (this.selectedMethod) {
      this.dataSource.filter = this.selectedMethod.toString();
    } else {
      this.dataSource.filter = '';
    }
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  applyDateFilter(): void {
    this.load();
  }

  clearFilters(): void {
    this.selectedMethod = '';
    this.fromDate = null;
    this.toDate = null;
    this.dataSource.filter = '';
    this.load();
  }

  getMethodLabel(method: RefundMethod): string {
    const labels: { [key: number]: string } = {
      [RefundMethod.Cash]: 'Cash Refund',
      [RefundMethod.Bkash]: 'bKash',
      [RefundMethod.Nagad]: 'Nagad',
      [RefundMethod.Rocket]: 'Rocket',
      [RefundMethod.BankTransfer]: 'Bank Transfer',
      [RefundMethod.StoreCredit]: 'Store Credit'
    };
    return labels[method] || 'Unknown';
  }

  getMethodColor(method: RefundMethod): string {
    const colors: { [key: number]: string } = {
      [RefundMethod.Cash]: 'primary',
      [RefundMethod.Bkash]: 'accent',
      [RefundMethod.Nagad]: 'accent',
      [RefundMethod.Rocket]: 'accent',
      [RefundMethod.BankTransfer]: 'primary',
      [RefundMethod.StoreCredit]: 'warn'
    };
    return colors[method] || 'default';
  }

  viewRefund(returnId: number): void {
    this.router.navigate(['/refunds', returnId]);
  }

  viewReturn(returnId: number): void {
    this.router.navigate(['/sale-return', returnId]);
  }
}