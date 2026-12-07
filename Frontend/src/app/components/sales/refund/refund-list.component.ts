// src/app/components/sales/refund/refund-list.component.ts

import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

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
import { MatDividerModule } from '@angular/material/divider';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';

import { ToastService } from '../../../core/services/toast.service';
import { SaleReturnService, SaleService } from '../../../core/services/sale-expense.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { RefundMethod } from '../../../models/sale.model';
import { RefundModalComponent } from './refund-modal.component';

interface NewRefundSaleOption {
  saleId: number;
  invoiceNo: string;
  customerName: string;
  saleDate: string;
  grandTotal: number;
}

interface NewRefundLine {
  productId: number;
  productName: string;
  unitPrice: number;
  soldQty: number;
  selected: boolean;
  quantity: number;
}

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
    MatDividerModule,
    MatCheckboxModule
  ],
  template: `
    <div class="refund-list-container">
      <!-- Header -->
      <header class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>currency_exchange</mat-icon>
          </div>
          <div>
            <h1>Refund Management</h1>
            <p class="header-subtitle">Track, audit, export, and process customer refunds seamlessly</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-raised-button class="btn-new" (click)="openNewRefundModal()">
            <mat-icon>add_circle</mat-icon> New Refund
          </button>
          <button mat-raised-button class="btn-pdf" (click)="exportPDF()" [disabled]="isLoading || filteredRefunds.length === 0">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button class="btn-excel" (click)="exportExcel()" [disabled]="isLoading || filteredRefunds.length === 0">
            <mat-icon>grid_on</mat-icon> Excel
          </button>
          <button mat-raised-button class="btn-csv" (click)="exportCSV()" [disabled]="isLoading || filteredRefunds.length === 0">
            <mat-icon>text_snippet</mat-icon> CSV
          </button>
          <button mat-raised-button class="btn-refresh" (click)="load()" [disabled]="isLoading">
            <mat-icon [class.spinning]="isLoading">refresh</mat-icon>
            {{ isLoading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <div class="kpi-grid">
        <div class="kpi-card total">
          <div class="kpi-icon"><mat-icon>receipt_long</mat-icon></div>
          <div class="kpi-info">
            <span class="kpi-value">{{ filteredRefunds.length }}</span>
            <span class="kpi-label">Total Refunds</span>
            <span class="kpi-sub">{{ allRefunds.length }} all-time records</span>
          </div>
        </div>

        <div class="kpi-card amount">
          <div class="kpi-icon"><mat-icon>payments</mat-icon></div>
          <div class="kpi-info">
            <span class="kpi-value">৳{{ totalRefundAmount | number:'1.2-2' }}</span>
            <span class="kpi-label">Total Refunded</span>
            <span class="kpi-sub">Filtered period total</span>
          </div>
        </div>

        <div class="kpi-card avg">
          <div class="kpi-icon"><mat-icon>analytics</mat-icon></div>
          <div class="kpi-info">
            <span class="kpi-value">৳{{ averageRefundAmount | number:'1.2-2' }}</span>
            <span class="kpi-label">Average Refund</span>
            <span class="kpi-sub">Per return transaction</span>
          </div>
        </div>

        <div class="kpi-card split">
          <div class="kpi-icon"><mat-icon>account_balance_wallet</mat-icon></div>
          <div class="kpi-info">
            <span class="kpi-value">{{ cashCount }} / {{ digitalCount }}</span>
            <span class="kpi-label">Cash / Digital &amp; Credit</span>
            <span class="kpi-sub">Method distribution</span>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filter-card">
        <div class="preset-bar">
          <button type="button" class="preset-pill" [class.active]="activePreset === 'today'" (click)="setPreset('today')">Today</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'week'" (click)="setPreset('week')">Last 7 Days</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'month'" (click)="setPreset('month')">This Month</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'all'" (click)="setPreset('all')">All Time</button>
          <span class="spacer"></span>
          <a routerLink="/refund-summary" class="summary-link">
            <mat-icon>bar_chart</mat-icon> View Refund Analytics
          </a>
        </div>

        <div class="filter-row">
          <mat-form-field appearance="outline" class="search-field">
            <mat-label>Search Refunds</mat-label>
            <input matInput [(ngModel)]="searchTerm" (input)="applyLocalFilters()" placeholder="Return #, Invoice #, Customer, Transaction ID..." />
            <mat-icon matSuffix>search</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>Refund Method</mat-label>
            <mat-select [(ngModel)]="selectedMethod" (selectionChange)="applyLocalFilters()">
              <mat-option value="">All Methods</mat-option>
              <mat-option *ngFor="let option of methodOptions" [value]="option.value">
                {{ option.label }}
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>From Date</mat-label>
            <input matInput [matDatepicker]="fromPicker" [(ngModel)]="fromDate" (dateChange)="activePreset = 'custom'" />
            <mat-datepicker-toggle matSuffix [for]="fromPicker"></mat-datepicker-toggle>
            <mat-datepicker #fromPicker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline" class="filter-field">
            <mat-label>To Date</mat-label>
            <input matInput [matDatepicker]="toPicker" [(ngModel)]="toDate" (dateChange)="activePreset = 'custom'" />
            <mat-datepicker-toggle matSuffix [for]="toPicker"></mat-datepicker-toggle>
            <mat-datepicker #toPicker></mat-datepicker>
          </mat-form-field>

          <button mat-raised-button color="primary" class="apply-btn" (click)="load()">
            <mat-icon>filter_list</mat-icon> Apply
          </button>
          <button mat-stroked-button class="clear-btn" (click)="clearFilters()">
            <mat-icon>restart_alt</mat-icon> Reset
          </button>
        </div>
      </div>

      <!-- Table -->
      <div class="table-card">
        <div class="table-toolbar">
          <div class="toolbar-left">
            <h3>Refund Transactions</h3>
            <span class="record-badge">{{ filteredRefunds.length }} records</span>
          </div>
          <span class="toolbar-hint">Click any row to view complete refund receipt</span>
        </div>

        <div class="table-container">
          <mat-table [dataSource]="dataSource" matSort class="modern-table">
            <ng-container matColumnDef="returnNumber">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Return #</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <div class="ref-cell">
                  <span class="return-number">{{ r.returnNumber }}</span>
                  <span class="invoice-sub" *ngIf="r.invoiceNo">{{ r.invoiceNo }}</span>
                </div>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundDate">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Refund Date</mat-header-cell>
              <mat-cell *matCellDef="let r" class="mono-cell">{{ r.refundDate | date:'dd MMM yyyy, hh:mm a' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="customerName">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Customer</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <div class="customer-cell">
                  <span class="avatar">{{ (r.customerName || 'W').charAt(0).toUpperCase() }}</span>
                  <div class="cust-meta">
                    <span class="cust-name">{{ r.customerName || 'Walk-in' }}</span>
                    <span class="cust-phone" *ngIf="r.customerPhone">{{ r.customerPhone }}</span>
                  </div>
                </div>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundAmount">
              <mat-header-cell *matHeaderCellDef mat-sort-header>Amount</mat-header-cell>
              <mat-cell *matCellDef="let r" class="amount-cell">
                ৳{{ r.refundAmount | number:'1.2-2' }}
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundMethod">
              <mat-header-cell *matHeaderCellDef>Method</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <span class="method-pill" [ngClass]="getMethodClass(r.refundMethod)">
                  {{ r.refundMethodName || getMethodLabel(r.refundMethod) }}
                </span>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="refundTransactionId">
              <mat-header-cell *matHeaderCellDef>Transaction ID</mat-header-cell>
              <mat-cell *matCellDef="let r" class="mono-cell">{{ r.refundTransactionId || '—' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="status">
              <mat-header-cell *matHeaderCellDef>Status</mat-header-cell>
              <mat-cell *matCellDef="let r">
                <span class="status-pill completed">
                  <mat-icon>check_circle</mat-icon> {{ r.status || 'Completed' }}
                </span>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="actions">
              <mat-header-cell *matHeaderCellDef>Actions</mat-header-cell>
              <mat-cell *matCellDef="let r" (click)="$event.stopPropagation()">
                <button mat-icon-button color="primary" matTooltip="View Refund Details" (click)="viewRefund(r.saleReturnId)">
                  <mat-icon>visibility</mat-icon>
                </button>
                <button mat-icon-button matTooltip="Update / Re-process Refund" (click)="openEditRefund(r)">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button matTooltip="Go to Sale Returns" (click)="viewReturns()">
                  <mat-icon>assignment_return</mat-icon>
                </button>
              </mat-cell>
            </ng-container>

            <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
            <mat-row *matRowDef="let row; columns: displayedColumns;" class="clickable-row" (click)="viewRefund(row.saleReturnId)"></mat-row>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                <div class="empty-state">
                  <mat-icon>currency_exchange</mat-icon>
                  <h3>{{ isLoading ? 'Loading refunds...' : 'No Refunds Found' }}</h3>
                  <p *ngIf="!isLoading">No refunds match your current filters. Click "New Refund" to process one.</p>
                </div>
              </td>
            </tr>
          </mat-table>

          <div class="loading-overlay" *ngIf="isLoading">
            <mat-spinner diameter="42"></mat-spinner>
          </div>
        </div>

        <mat-paginator
          [pageSizeOptions]="[10, 25, 50]"
          [pageSize]="10"
          [length]="filteredRefunds.length"
          showFirstLastButtons>
        </mat-paginator>
      </div>

      <!-- New Refund Modal -->
      <div class="modal-backdrop" *ngIf="showNewModal" (click)="closeNewModal()">
        <div class="new-refund-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title-row">
              <div class="modal-icon"><mat-icon>currency_exchange</mat-icon></div>
              <div>
                <h3>Process New Refund</h3>
                <p>Select a completed invoice and items to return &amp; refund</p>
              </div>
            </div>
            <button mat-icon-button (click)="closeNewModal()" [disabled]="savingNew">
              <mat-icon>close</mat-icon>
            </button>
          </div>
          <mat-divider></mat-divider>

          <div class="modal-body">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Select Sale Invoice</mat-label>
              <mat-select [(ngModel)]="selectedSaleId" (selectionChange)="onSaleSelected()">
                <mat-option *ngFor="let s of availableSales" [value]="s.saleId">
                  {{ s.invoiceNo }} · {{ s.customerName }} · ৳{{ s.grandTotal | number:'1.2-2' }} ({{ s.saleDate | date:'dd MMM' }})
                </mat-option>
              </mat-select>
            </mat-form-field>

            <div *ngIf="loadingSaleItems" class="mini-loading">
              <mat-spinner diameter="28"></mat-spinner>
              <span>Loading invoice items...</span>
            </div>

            <div *ngIf="!loadingSaleItems && newRefundLines.length > 0" class="lines-box">
              <div class="lines-header">Select Items to Refund</div>
              <div class="line-row" *ngFor="let line of newRefundLines">
                <mat-checkbox [(ngModel)]="line.selected"></mat-checkbox>
                <div class="line-info">
                  <span class="line-name">{{ line.productName }}</span>
                  <span class="line-meta">Sold: {{ line.soldQty }} · Unit: ৳{{ line.unitPrice | number:'1.2-2' }}</span>
                </div>
                <input type="number" class="qty-input" [(ngModel)]="line.quantity" [min]="1" [max]="line.soldQty" [disabled]="!line.selected">
                <span class="line-sub">৳{{ (line.selected ? line.quantity * line.unitPrice : 0) | number:'1.2-2' }}</span>
              </div>
            </div>

            <div class="modal-form-grid" *ngIf="newRefundLines.length > 0">
              <mat-form-field appearance="outline">
                <mat-label>Refund Method</mat-label>
                <mat-select [(ngModel)]="newRefundMethod">
                  <mat-option *ngFor="let option of methodOptions" [value]="option.value">{{ option.label }}</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>Reason / Note</mat-label>
                <input matInput [(ngModel)]="newRefundReason" placeholder="e.g. Damaged item, Customer return">
              </mat-form-field>
            </div>

            <div class="total-banner" *ngIf="newRefundLines.length > 0">
              <span>Total Refund Amount</span>
              <strong>৳{{ computedNewRefundTotal | number:'1.2-2' }}</strong>
            </div>
          </div>

          <mat-divider></mat-divider>
          <div class="modal-footer">
            <button mat-stroked-button (click)="closeNewModal()" [disabled]="savingNew">Cancel</button>
            <button mat-raised-button color="primary" (click)="submitNewRefund()" [disabled]="savingNew || computedNewRefundTotal <= 0">
              <mat-icon>check_circle</mat-icon>
              {{ savingNew ? 'Processing...' : 'Confirm & Refund' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .refund-list-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .page-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 20px; padding: 20px 24px; background: white;
      border-radius: 16px; border: 1px solid #e2e8f0;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04); flex-wrap: wrap; gap: 14px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 18px rgba(79, 70, 229, 0.25);
    }
    .header-icon mat-icon { color: white; font-size: 28px; width: 28px; height: 28px; }
    .header-left h1 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .header-subtitle { margin: 4px 0 0; font-size: 13px; color: #64748b; }

    .header-right { display: flex; gap: 10px; flex-wrap: wrap; }
    .header-right button { border-radius: 10px !important; font-weight: 600 !important; }
    .btn-new { background: linear-gradient(135deg, #059669, #10b981) !important; color: white !important; }
    .btn-pdf { background: #dc2626 !important; color: white !important; }
    .btn-excel { background: #16a34a !important; color: white !important; }
    .btn-csv { background: #2563eb !important; color: white !important; }
    .btn-refresh { background: #1e293b !important; color: white !important; }
    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    .kpi-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px;
    }
    .kpi-card {
      background: white; border-radius: 16px; padding: 18px 20px;
      display: flex; align-items: center; gap: 14px;
      border: 1px solid #e2e8f0; border-left: 4px solid #4f46e5;
    }
    .kpi-card.amount { border-left-color: #ef4444; }
    .kpi-card.avg { border-left-color: #f59e0b; }
    .kpi-card.split { border-left-color: #10b981; }

    .kpi-icon {
      width: 46px; height: 46px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      background: #eef2ff; color: #4f46e5;
    }
    .amount .kpi-icon { background: #fee2e2; color: #dc2626; }
    .avg .kpi-icon { background: #fef3c7; color: #d97706; }
    .split .kpi-icon { background: #d1fae5; color: #059669; }
    .kpi-info { display: flex; flex-direction: column; }
    .kpi-value { font-size: 22px; font-weight: 700; color: #0f172a; font-variant-numeric: tabular-nums; }
    .kpi-label { font-size: 12px; font-weight: 600; color: #64748b; }
    .kpi-sub { font-size: 11px; color: #94a3b8; margin-top: 2px; }

    .filter-card {
      background: white; border-radius: 16px; padding: 16px 20px;
      border: 1px solid #e2e8f0; margin-bottom: 20px;
    }
    .preset-bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
    .preset-pill {
      padding: 6px 14px; border-radius: 999px; border: 1px solid #cbd5e1;
      background: #f8fafc; color: #475569; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .preset-pill.active { background: #4f46e5; border-color: #4f46e5; color: white; }
    .spacer { flex: 1; }
    .summary-link {
      display: inline-flex; align-items: center; gap: 6px; font-size: 13px;
      font-weight: 600; color: #4f46e5; text-decoration: none;
    }
    .summary-link:hover { text-decoration: underline; }

    .filter-row { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .search-field { flex: 2; min-width: 220px; }
    .filter-field { flex: 1; min-width: 150px; }
    ::ng-deep .filter-row .mat-mdc-form-field-subscript-wrapper { display: none; }
    .apply-btn, .clear-btn { height: 48px !important; border-radius: 10px !important; }

    .table-card {
      background: white; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden;
    }
    .table-toolbar {
      padding: 16px 20px; border-bottom: 1px solid #e2e8f0;
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;
    }
    .toolbar-left { display: flex; align-items: center; gap: 10px; }
    .toolbar-left h3 { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
    .record-badge {
      padding: 3px 10px; border-radius: 999px; background: #eef2ff;
      color: #4f46e5; font-size: 11px; font-weight: 700;
    }
    .toolbar-hint { font-size: 12px; color: #94a3b8; }

    .table-container { position: relative; overflow-x: auto; }
    .modern-table { width: 100%; }
    .clickable-row { cursor: pointer; transition: background 0.15s ease; }
    .clickable-row:hover { background: #f8fafc; }

    .ref-cell { display: flex; flex-direction: column; }
    .return-number { font-weight: 700; color: #4f46e5; font-size: 13px; }
    .invoice-sub { font-size: 11px; color: #64748b; }
    .mono-cell { font-variant-numeric: tabular-nums; font-size: 12px; color: #475569; }
    .customer-cell { display: flex; align-items: center; gap: 10px; }
    .avatar {
      width: 28px; height: 28px; border-radius: 50%; background: #e0e7ff; color: #3730a3;
      display: inline-flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700;
    }
    .cust-meta { display: flex; flex-direction: column; }
    .cust-name { font-weight: 600; font-size: 13px; color: #0f172a; }
    .cust-phone { font-size: 11px; color: #64748b; }
    .amount-cell { font-weight: 700; color: #dc2626; font-variant-numeric: tabular-nums; }

    .method-pill {
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: #e2e8f0; color: #334155;
    }
    .method-pill.cash { background: #dcfce7; color: #15803d; }
    .method-pill.digital { background: #ede9fe; color: #6d28d9; }
    .method-pill.credit { background: #fef3c7; color: #b45309; }

    .status-pill {
      display: inline-flex; align-items: center; gap: 4px;
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
    }
    .status-pill.completed { background: #dcfce7; color: #15803d; }
    .status-pill mat-icon { font-size: 14px; width: 14px; height: 14px; }

    .loading-overlay {
      position: absolute; inset: 0; background: rgba(255,255,255,0.75);
      display: flex; align-items: center; justify-content: center; z-index: 10;
    }

    .empty-state { text-align: center; padding: 56px 20px; color: #94a3b8; }
    .empty-state mat-icon { font-size: 56px; width: 56px; height: 56px; color: #cbd5e1; }
    .empty-state h3 { margin: 12px 0 6px; color: #0f172a; font-size: 17px; }
    .empty-state p { margin: 0; font-size: 13px; }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);
      display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px;
      backdrop-filter: blur(2px);
    }
    .new-refund-modal {
      background: white; border-radius: 16px; width: 100%; max-width: 620px;
      box-shadow: 0 24px 64px rgba(15, 23, 42, 0.25); overflow: hidden;
    }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; }
    .modal-title-row { display: flex; align-items: center; gap: 12px; }
    .modal-icon {
      width: 42px; height: 42px; border-radius: 10px;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      display: flex; align-items: center; justify-content: center; color: white;
    }
    .modal-title-row h3 { margin: 0; font-size: 17px; font-weight: 700; color: #0f172a; }
    .modal-title-row p { margin: 2px 0 0; font-size: 12px; color: #64748b; }
    .modal-body { padding: 20px; display: flex; flex-direction: column; gap: 14px; max-height: 70vh; overflow-y: auto; }
    .full-width { width: 100%; }
    .mini-loading { display: flex; align-items: center; gap: 10px; color: #64748b; font-size: 13px; }
    .lines-box { border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
    .lines-header { background: #f8fafc; padding: 10px 14px; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; }
    .line-row { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border-top: 1px solid #f1f5f9; }
    .line-info { flex: 1; display: flex; flex-direction: column; }
    .line-name { font-size: 13px; font-weight: 600; color: #0f172a; }
    .line-meta { font-size: 11px; color: #64748b; }
    .qty-input { width: 64px; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 8px; text-align: center; }
    .line-sub { font-weight: 700; font-size: 13px; min-width: 80px; text-align: right; color: #0f172a; }
    .modal-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .total-banner {
      background: #eef2ff; padding: 12px 16px; border-radius: 10px;
      display: flex; justify-content: space-between; align-items: center; color: #312e81;
    }
    .total-banner strong { font-size: 20px; }
    .modal-footer { padding: 14px 20px; display: flex; justify-content: flex-end; gap: 10px; }

    /* Dark Mode */
    :host-context(.dark-mode) .refund-list-container { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .kpi-card,
    :host-context(.dark-mode) .filter-card,
    :host-context(.dark-mode) .table-card,
    :host-context(.dark-mode) .new-refund-modal { background: #1e293b; border-color: #334155; color: #f8fafc; }
    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .kpi-value,
    :host-context(.dark-mode) .toolbar-left h3,
    :host-context(.dark-mode) .cust-name,
    :host-context(.dark-mode) .modal-title-row h3,
    :host-context(.dark-mode) .line-name,
    :host-context(.dark-mode) .line-sub { color: #f8fafc; }
    :host-context(.dark-mode) .clickable-row:hover { background: #263348; }

    @media (max-width: 960px) { .kpi-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 600px) {
      .refund-list-container { padding: 14px; }
      .kpi-grid, .modal-form-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class RefundListComponent implements OnInit, AfterViewInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  allRefunds: any[] = [];
  filteredRefunds: any[] = [];
  dataSource = new MatTableDataSource<any>([]);
  displayedColumns = ['returnNumber', 'refundDate', 'customerName', 'refundAmount', 'refundMethod', 'refundTransactionId', 'status', 'actions'];

  isLoading = false;
  searchTerm = '';
  selectedMethod: RefundMethod | string = '';
  fromDate: Date | null = null;
  toDate: Date | null = null;
  activePreset: 'today' | 'week' | 'month' | 'all' | 'custom' = 'all';

  // New Refund Modal state
  showNewModal = false;
  availableSales: NewRefundSaleOption[] = [];
  selectedSaleId: number | null = null;
  loadingSaleItems = false;
  newRefundLines: NewRefundLine[] = [];
  newRefundMethod: RefundMethod = RefundMethod.Cash;
  newRefundReason = '';
  savingNew = false;

  methodOptions = [
    { value: RefundMethod.Cash, label: 'Cash Refund' },
    { value: RefundMethod.Bkash, label: 'Exchange / bKash' },
    { value: RefundMethod.Nagad, label: 'Nagad' },
    { value: RefundMethod.Rocket, label: 'Rocket' },
    { value: RefundMethod.BankTransfer, label: 'Bank Transfer' },
    { value: RefundMethod.StoreCredit, label: 'Store Credit' }
  ];

  constructor(
    private saleReturnService: SaleReturnService,
    private saleService: SaleService,
    private exportService: ExportService,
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

  private toLocalDateStr(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  setPreset(preset: 'today' | 'week' | 'month' | 'all'): void {
    this.activePreset = preset;
    const today = new Date();
    if (preset === 'today') {
      this.fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      this.toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    } else if (preset === 'week') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      this.fromDate = start;
      this.toDate = today;
    } else if (preset === 'month') {
      this.fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
      this.toDate = today;
    } else {
      this.fromDate = null;
      this.toDate = null;
    }
    this.load();
  }

  load(): void {
    this.isLoading = true;
    const params: any = {};
    if (this.fromDate) params.fromDate = this.toLocalDateStr(this.fromDate);
    if (this.toDate) params.toDate = this.toLocalDateStr(this.toDate);

    this.saleReturnService.getAllRefunds(params).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res?.success) {
          this.allRefunds = res.data || [];
          this.applyLocalFilters();
        } else {
          this.allRefunds = [];
          this.applyLocalFilters();
          this.toast.error(res?.message || 'Failed to load refunds');
        }
      },
      error: () => {
        this.isLoading = false;
        this.allRefunds = [];
        this.applyLocalFilters();
        this.toast.error('Failed to load refunds');
      }
    });
  }

  applyLocalFilters(): void {
    let rows = [...this.allRefunds];

    if (this.selectedMethod !== '' && this.selectedMethod !== null) {
      const methodVal = Number(this.selectedMethod);
      rows = rows.filter(r => Number(r.refundMethod) === methodVal);
    }

    if (this.searchTerm.trim()) {
      const kw = this.searchTerm.toLowerCase().trim();
      rows = rows.filter(r =>
        (r.returnNumber || '').toLowerCase().includes(kw) ||
        (r.invoiceNo || '').toLowerCase().includes(kw) ||
        (r.customerName || '').toLowerCase().includes(kw) ||
        (r.refundTransactionId || '').toLowerCase().includes(kw)
      );
    }

    this.filteredRefunds = rows;
    this.dataSource.data = rows;
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedMethod = '';
    this.setPreset('all');
  }

  get totalRefundAmount(): number {
    return this.filteredRefunds.reduce((s, r) => s + (r.refundAmount || 0), 0);
  }

  get averageRefundAmount(): number {
    return this.filteredRefunds.length > 0 ? this.totalRefundAmount / this.filteredRefunds.length : 0;
  }

  get cashCount(): number {
    return this.filteredRefunds.filter(r => Number(r.refundMethod) === 1).length;
  }

  get digitalCount(): number {
    return this.filteredRefunds.filter(r => Number(r.refundMethod) !== 1).length;
  }

  getMethodLabel(method: number): string {
    return this.methodOptions.find(m => m.value === method)?.label || 'Cash Refund';
  }

  getMethodClass(method: number): string {
    if (method === 1) return 'cash';
    if (method === 6) return 'credit';
    return 'digital';
  }

  viewRefund(returnId: number): void {
    this.router.navigate(['/refunds', returnId]);
  }

  viewReturns(): void {
    this.router.navigate(['/sale-returns']);
  }

  openEditRefund(r: any): void {
    const ref = this.dialog.open(RefundModalComponent, {
      width: '500px',
      maxWidth: '95vw',
      disableClose: true,
      data: {
        saleReturnId: r.saleReturnId,
        returnNumber: r.returnNumber,
        customerName: r.customerName,
        totalReturnAmount: r.totalReturnAmount || r.refundAmount
      }
    });
    ref.afterClosed().subscribe(updated => {
      if (updated) this.load();
    });
  }

  // ─── New Refund Modal ──────────────────────────────────
  openNewRefundModal(): void {
    this.showNewModal = true;
    this.selectedSaleId = null;
    this.newRefundLines = [];
    this.newRefundReason = '';
    this.saleService.getAll().subscribe({
      next: (res: any) => {
        const sales = res?.data || [];
        this.availableSales = sales
          .filter((s: any) => s.saleStatus === 1 || s.saleStatus === 'Completed' || !s.saleStatus)
          .slice(0, 50);
      },
      error: () => this.toast.error('Could not load sales list.')
    });
  }

  onSaleSelected(): void {
    if (!this.selectedSaleId) return;
    this.loadingSaleItems = true;
    this.saleService.getById(this.selectedSaleId).subscribe({
      next: (res: any) => {
        this.loadingSaleItems = false;
        const items = res?.data?.items || res?.data?.saleDetails || [];
        this.newRefundLines = items.map((i: any) => ({
          productId: i.productId,
          productName: i.productName || `Product #${i.productId}`,
          unitPrice: i.unitPrice || 0,
          soldQty: i.quantity || 1,
          selected: true,
          quantity: i.quantity || 1
        }));
      },
      error: () => {
        this.loadingSaleItems = false;
        this.toast.error('Failed to load sale items.');
      }
    });
  }

  get computedNewRefundTotal(): number {
    return this.newRefundLines
      .filter(l => l.selected && l.quantity > 0)
      .reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  }

  submitNewRefund(): void {
    if (!this.selectedSaleId) return;
    const selectedItems = this.newRefundLines
      .filter(l => l.selected && l.quantity > 0)
      .map(l => ({ productId: l.productId, quantity: Math.min(l.quantity, l.soldQty) }));

    if (selectedItems.length === 0) {
      this.toast.warning('Select at least one item to refund.');
      return;
    }

    this.savingNew = true;
    const payload: any = {
      saleId: this.selectedSaleId,
      refundMethod: Number(this.newRefundMethod) === 1 ? 1 : 2,
      reason: this.newRefundReason || 'Customer Refund',
      items: selectedItems
    };

    this.saleReturnService.create(payload).subscribe({
      next: (res: any) => {
        this.savingNew = false;
        if (res?.success) {
          this.toast.success('Refund processed & stock restored successfully!');
          this.closeNewModal();
          this.load();
        } else {
          this.toast.error(res?.message || 'Failed to process refund.');
        }
      },
      error: (err) => {
        this.savingNew = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to process refund.');
      }
    });
  }

  closeNewModal(): void {
    this.showNewModal = false;
  }

  // ─── Exports ──────────────────────────────────────────
  private getExportColumns(): ExportColumn[] {
    return [
      { key: 'returnNumber', label: 'Return #' },
      { key: 'invoiceNo', label: 'Invoice #' },
      { key: 'refundDate', label: 'Date' },
      { key: 'customerName', label: 'Customer' },
      { key: 'refundAmount', label: 'Amount' },
      { key: 'refundMethodName', label: 'Method' },
      { key: 'refundTransactionId', label: 'Transaction ID' }
    ];
  }

  async exportPDF(): Promise<void> {
    if (this.filteredRefunds.length === 0) return;
    await this.exportService.exportToPdf(this.filteredRefunds, this.getExportColumns(), 'Refund History Report', 'Refund_History');
  }

  async exportExcel(): Promise<void> {
    if (this.filteredRefunds.length === 0) return;
    await this.exportService.exportToExcel(this.filteredRefunds, this.getExportColumns(), 'Refund_History');
  }

  exportCSV(): void {
    if (this.filteredRefunds.length === 0) return;
    this.exportService.exportToCsv(this.filteredRefunds, this.getExportColumns(), 'Refund_History');
  }
}
