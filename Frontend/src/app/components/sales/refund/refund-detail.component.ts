// src/app/components/sales/refund/refund-detail.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastService } from '../../../core/services/toast.service';
import { SaleReturnService } from '../../../core/services/sale-expense.service';
import { RefundMethod } from '../../../models/sale.model';

@Component({
  selector: 'app-refund-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="refund-detail-container" *ngIf="!loading; else loadingTemplate">
      <div class="page-header">
        <button mat-icon-button (click)="goBack()" matTooltip="Back">
          <mat-icon>arrow_back</mat-icon>
        </button>
        <h1>Refund Details</h1>
        <span class="refund-number">{{ refund?.returnNumber }}</span>
        <span class="spacer"></span>
        <button mat-raised-button color="primary" (click)="printRefund()">
          <mat-icon>print</mat-icon> Print
        </button>
      </div>

      <div class="detail-grid">
        <!-- Refund Info -->
        <mat-card class="info-card">
          <div class="card-header">
            <h3><mat-icon>info</mat-icon> Refund Information</h3>
          </div>
          <mat-divider></mat-divider>
          <div class="card-body">
            <div class="info-row">
              <span class="label">Return Number</span>
              <span class="value">{{ refund?.returnNumber }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Date</span>
              <span class="value">{{ refund?.refundDate | date:'medium' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Amount</span>
              <span class="value amount">৳{{ refund?.refundAmount | number:'1.0-2' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Method</span>
              <span class="value">
                <mat-chip [color]="getMethodColor(refund?.refundMethod)" selected>
                  {{ getMethodLabel(refund?.refundMethod) }}
                </mat-chip>
              </span>
            </div>
            <div class="info-row">
              <span class="label">Transaction ID</span>
              <span class="value">{{ refund?.refundTransactionId || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Note</span>
              <span class="value">{{ refund?.refundNote || 'No note' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Status</span>
              <span class="value">
                <mat-chip color="primary" selected>
                  <mat-icon>check_circle</mat-icon> Completed
                </mat-chip>
              </span>
            </div>
          </div>
        </mat-card>

        <!-- Customer Info -->
        <mat-card class="info-card">
          <div class="card-header">
            <h3><mat-icon>person</mat-icon> Customer Information</h3>
          </div>
          <mat-divider></mat-divider>
          <div class="card-body">
            <div class="info-row">
              <span class="label">Customer Name</span>
              <span class="value">{{ refund?.customerName || 'Walk-in' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Phone</span>
              <span class="value">{{ refund?.customerPhone || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Email</span>
              <span class="value">{{ refund?.customerEmail || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Customer ID</span>
              <span class="value">{{ refund?.customerId || 'N/A' }}</span>
            </div>
          </div>
        </mat-card>

        <!-- Return Items -->
        <mat-card class="items-card">
          <div class="card-header">
            <h3><mat-icon>inventory_2</mat-icon> Returned Items</h3>
            <span class="item-count">{{ refund?.items?.length || 0 }} items</span>
          </div>
          <mat-divider></mat-divider>
          <div class="card-body">
            <div class="item-row" *ngFor="let item of refund?.items; let i = index">
              <div class="item-rank">{{ i + 1 }}</div>
              <div class="item-info">
                <div class="item-name">{{ item.productName || 'Unknown Product' }}</div>
                <div class="item-detail">
                  {{ item.quantity }} × ৳{{ item.unitPrice | number:'1.0-2' }}
                </div>
              </div>
              <div class="item-amount">৳{{ item.returnAmount || (item.quantity * item.unitPrice) | number:'1.0-2' }}</div>
              <div class="item-status">
                <mat-chip *ngIf="item.isRestocked" color="primary" selected size="small">
                  <mat-icon>check</mat-icon> Restocked
                </mat-chip>
              </div>
            </div>
          </div>
        </mat-card>
      </div>

      <!-- Actions -->
      <div class="actions-bar">
        <button mat-stroked-button (click)="goBack()">
          <mat-icon>arrow_back</mat-icon> Back
        </button>
        <button mat-stroked-button (click)="printRefund()">
          <mat-icon>print</mat-icon> Print
        </button>
        <button mat-raised-button color="primary" (click)="viewReturn()">
          <mat-icon>receipt_long</mat-icon> View Return
        </button>
      </div>
    </div>

    <ng-template #loadingTemplate>
      <div class="loading-container">
        <mat-spinner diameter="50"></mat-spinner>
        <p>Loading refund details...</p>
      </div>
    </ng-template>
  `,
  styles: [`
    .refund-detail-container { padding: 20px; background: #f1f5f9; min-height: 100vh; }
    
    .page-header {
      display: flex; align-items: center; gap: 16px;
      margin-bottom: 24px; padding: 16px 24px; background: white;
      border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }
    .page-header h1 { margin: 0; font-size: 22px; font-weight: 600; color: #1a237e; }
    .page-header .refund-number { font-weight: 500; color: #1976d2; }
    .spacer { flex: 1; }

    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
    .items-card { grid-column: 1 / -1; }

    .info-card { border-radius: 12px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .card-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; }
    .card-header h3 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 16px; font-weight: 600; color: #1a237e; }
    .card-header h3 mat-icon { color: #1976d2; }
    .item-count { font-size: 14px; color: #94a3b8; }

    .card-body { padding: 16px 20px; }
    .info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; }
    .info-row:last-child { border-bottom: none; }
    .info-row .label { color: #94a3b8; font-weight: 500; }
    .info-row .value { font-weight: 500; }
    .info-row .amount { font-weight: 700; color: #1a237e; }

    .item-row {
      display: flex; align-items: center; gap: 16px;
      padding: 12px 0; border-bottom: 1px solid #f1f5f9;
    }
    .item-row:last-child { border-bottom: none; }
    .item-rank {
      width: 28px; height: 28px; border-radius: 50%; background: #f1f5f9;
      display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; color: #475569;
    }
    .item-info { flex: 1; }
    .item-name { font-weight: 500; color: #0f172a; }
    .item-detail { font-size: 13px; color: #94a3b8; }
    .item-amount { font-weight: 600; color: #0f172a; }

    .actions-bar {
      display: flex; gap: 12px; justify-content: flex-end;
      padding: 16px 24px; background: white; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);
    }

    .loading-container {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 400px; color: #94a3b8;
    }
    .loading-container p { margin-top: 16px; }

    @media (max-width: 768px) {
      .detail-grid { grid-template-columns: 1fr; }
      .items-card { grid-column: 1; }
      .page-header { flex-wrap: wrap; }
      .actions-bar { flex-wrap: wrap; }
      .actions-bar button { width: 100%; }
    }
  `]
})
export class RefundDetailComponent implements OnInit {
  refund: any = null;
  loading = true;
  refundId = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private saleReturnService: SaleReturnService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.refundId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadRefund();
  }

  loadRefund(): void {
    this.loading = true;
    this.saleReturnService.getById(this.refundId).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.refund = res.data;
        } else {
          this.toast.error('Failed to load refund details');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load refund details');
      }
    });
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

  goBack(): void {
    this.router.navigate(['/refunds']);
  }

  viewReturn(): void {
    if (this.refund?.saleReturnId) {
      this.router.navigate(['/sale-return', this.refund.saleReturnId]);
    }
  }

  printRefund(): void {
    window.print();
  }
}