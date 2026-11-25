// src/app/components/sales/refund/refund-summary.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { ToastService } from '../../../core/services/toast.service';
import { SaleReturnService } from '../../../core/services/sale-expense.service';
import { RefundSummaryDto, RefundMethod } from '../../../models/sale.model';

@Component({
  selector: 'app-refund-summary',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatButtonModule
  ],
  template: `
    <div class="refund-summary-container">
      <div class="page-header">
        <h1><mat-icon>payments</mat-icon> Refund Summary</h1>
        <button mat-stroked-button (click)="load()" [disabled]="loading">
          <mat-icon>refresh</mat-icon> Refresh
        </button>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid" *ngIf="summary">
        <div class="stat-card total">
          <div class="stat-icon"><mat-icon>receipt_long</mat-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ summary.totalRefunds }}</div>
            <div class="stat-label">Total Refunds</div>
          </div>
        </div>
        <div class="stat-card amount">
          <div class="stat-icon"><mat-icon>payments</mat-icon></div>
          <div class="stat-info">
            <div class="stat-value">৳{{ summary.totalRefundAmount | number:'1.0-0' }}</div>
            <div class="stat-label">Total Refund Amount</div>
          </div>
        </div>
        <div class="stat-card cash">
          <div class="stat-icon"><mat-icon>money</mat-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ summary.cashRefunds }}</div>
            <div class="stat-label">Cash Refunds</div>
          </div>
        </div>
        <div class="stat-card online">
          <div class="stat-icon"><mat-icon>smartphone</mat-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ summary.onlineRefunds }}</div>
            <div class="stat-label">Online Refunds</div>
          </div>
        </div>
        <div class="stat-card credit">
          <div class="stat-icon"><mat-icon>card_giftcard</mat-icon></div>
          <div class="stat-info">
            <div class="stat-value">{{ summary.storeCredits }}</div>
            <div class="stat-label">Store Credits</div>
          </div>
        </div>
      </div>

      <!-- Refund Methods Table -->
      <mat-card class="table-card" *ngIf="summary && summary.refundMethods && summary.refundMethods.length > 0">
        <div class="card-header">
          <h3><mat-icon>list</mat-icon> Refund Methods Breakdown</h3>
        </div>
        <div class="table-container">
          <table mat-table [dataSource]="summary.refundMethods" class="refund-table">
            <ng-container matColumnDef="method">
              <th mat-header-cell *matHeaderCellDef>Method</th>
              <td mat-cell *matCellDef="let m">
                <mat-chip [color]="getMethodColor(m.method)" selected size="small">
                  {{ m.methodDisplay }}
                </mat-chip>
              </td>
            </ng-container>

            <ng-container matColumnDef="count">
              <th mat-header-cell *matHeaderCellDef>Count</th>
              <td mat-cell *matCellDef="let m">{{ m.count }}</td>
            </ng-container>

            <ng-container matColumnDef="totalAmount">
              <th mat-header-cell *matHeaderCellDef>Total Amount</th>
              <td mat-cell *matCellDef="let m" class="amount-cell">
                ৳{{ m.totalAmount | number:'1.0-2' }}
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="['method', 'count', 'totalAmount']"></tr>
            <tr mat-row *matRowDef="let row; columns: ['method', 'count', 'totalAmount'];"></tr>
          </table>
        </div>
      </mat-card>

      <!-- Loading -->
      <div class="loading-overlay" *ngIf="loading">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <!-- Empty State -->
      <div class="empty-state" *ngIf="!loading && !summary">
        <mat-icon>payments</mat-icon>
        <h3>No Refunds Yet</h3>
        <p>No refunds have been processed yet.</p>
      </div>
    </div>
  `,
  styles: [`
    .refund-summary-container { 
      padding: 20px; 
      background: #f1f5f9; 
      min-height: 100vh; 
      position: relative;
    }
    
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      padding: 16px 24px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }
    .page-header h1 {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      color: #1a237e;
    }
    .page-header h1 mat-icon { 
      color: #1976d2; 
      font-size: 28px; 
      width: 28px; 
      height: 28px; 
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    .stat-card {
      background: white;
      border-radius: 12px;
      padding: 16px 20px;
      display: flex;
      align-items: center;
      gap: 16px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.04);
      border-left: 4px solid;
    }
    .stat-card.total { border-left-color: #1976d2; }
    .stat-card.amount { border-left-color: #22c55e; }
    .stat-card.cash { border-left-color: #f59e0b; }
    .stat-card.online { border-left-color: #8b5cf6; }
    .stat-card.credit { border-left-color: #ec4899; }

    .stat-icon {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .stat-card.total .stat-icon { background: rgba(25,118,210,0.1); color: #1976d2; }
    .stat-card.amount .stat-icon { background: rgba(34,197,94,0.1); color: #22c55e; }
    .stat-card.cash .stat-icon { background: rgba(245,158,11,0.1); color: #f59e0b; }
    .stat-card.online .stat-icon { background: rgba(139,92,246,0.1); color: #8b5cf6; }
    .stat-card.credit .stat-icon { background: rgba(236,72,153,0.1); color: #ec4899; }

    .stat-info { flex: 1; }
    .stat-value { font-size: 20px; font-weight: 700; color: #1a237e; }
    .stat-label { font-size: 13px; color: #94a3b8; }

    .table-card { 
      border-radius: 12px; 
      overflow: hidden; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.04);
      background: white;
    }
    .card-header { 
      padding: 16px 20px; 
      border-bottom: 1px solid #e2e8f0; 
    }
    .card-header h3 { 
      display: flex; 
      align-items: center; 
      gap: 8px; 
      margin: 0; 
      font-size: 16px; 
      font-weight: 600; 
      color: #1a237e; 
    }
    .table-container { 
      padding: 16px 20px; 
      overflow-x: auto; 
    }
    .refund-table { 
      width: 100%; 
    }
    .amount-cell { 
      font-weight: 600; 
      color: #0f172a; 
    }

    .loading-overlay {
      position: absolute;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(255,255,255,0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
      border-radius: 12px;
    }

    .empty-state {
      text-align: center;
      padding: 60px 20px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }
    .empty-state mat-icon { 
      font-size: 64px; 
      width: 64px; 
      height: 64px; 
      color: #cbd5e1; 
    }
    .empty-state h3 { 
      margin: 16px 0 8px; 
      color: #0f172a; 
      font-size: 18px; 
    }
    .empty-state p { 
      margin: 0; 
      font-size: 14px; 
      color: #94a3b8; 
    }

    @media (max-width: 768px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .page-header { flex-direction: column; gap: 12px; align-items: stretch; }
      .page-header h1 { font-size: 18px; }
    }
    @media (max-width: 480px) {
      .stats-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class RefundSummaryComponent implements OnInit {
  summary: RefundSummaryDto | null = null;
  loading = false;
  displayedColumns = ['method', 'count', 'totalAmount'];

  constructor(
    private saleReturnService: SaleReturnService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.saleReturnService.getRefundSummary().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.summary = res.data;
        } else {
          this.toast.error(res?.message || 'Failed to load refund summary');
        }
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message || 'Failed to load refund summary');
      }
    });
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
}