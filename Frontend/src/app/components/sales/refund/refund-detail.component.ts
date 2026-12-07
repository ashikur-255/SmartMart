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
import { ExportService, ExportColumn } from '../../../core/services/export.service';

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
    <div class="refund-detail-container" *ngIf="!loading && refund">
      <div class="page-header">
        <div class="header-left">
          <button mat-icon-button class="back-btn" (click)="goBack()" matTooltip="Back to Refunds">
            <mat-icon>arrow_back</mat-icon>
          </button>
          <div class="header-icon"><mat-icon>receipt_long</mat-icon></div>
          <div>
            <div class="title-row">
              <h1>Refund Receipt</h1>
              <span class="refund-number">{{ refund.returnNumber }}</span>
              <span class="status-pill"><mat-icon>check_circle</mat-icon> {{ refund.status || 'Completed' }}</span>
            </div>
            <p class="subtitle">Invoice: {{ refund.invoiceNo }} · Processed on {{ refund.refundDate | date:'dd MMM yyyy, hh:mm a' }}</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button class="btn-pdf" (click)="exportPDF()">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button color="primary" (click)="printRefund()">
            <mat-icon>print</mat-icon> Print Receipt
          </button>
        </div>
      </div>

      <div class="detail-grid">
        <!-- Refund Info -->
        <mat-card class="info-card">
          <div class="card-header">
            <h3><mat-icon>payments</mat-icon> Refund Information</h3>
          </div>
          <mat-divider></mat-divider>
          <div class="card-body">
            <div class="info-row">
              <span class="label">Return Number</span>
              <span class="value">{{ refund.returnNumber }}</span>
            </div>
            <div class="info-row">
              <span class="label">Original Invoice</span>
              <span class="value">{{ refund.invoiceNo }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Date</span>
              <span class="value">{{ refund.refundDate | date:'medium' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Amount</span>
              <span class="value amount">৳{{ refund.refundAmount | number:'1.2-2' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Refund Method</span>
              <span class="value"><span class="method-pill">{{ refund.refundMethodName || 'Cash Refund' }}</span></span>
            </div>
            <div class="info-row">
              <span class="label">Transaction ID</span>
              <span class="value mono">{{ refund.refundTransactionId || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Reason / Note</span>
              <span class="value">{{ refund.refundNote || 'No note provided' }}</span>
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
              <span class="value">{{ refund.customerName || 'Walk-in' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Phone</span>
              <span class="value">{{ refund.customerPhone || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Email</span>
              <span class="value">{{ refund.customerEmail || 'N/A' }}</span>
            </div>
            <div class="info-row">
              <span class="label">Customer ID</span>
              <span class="value">{{ refund.customerId ? '#' + refund.customerId : 'Walk-in' }}</span>
            </div>
          </div>
        </mat-card>

        <!-- Returned Items -->
        <mat-card class="items-card">
          <div class="card-header">
            <h3><mat-icon>inventory_2</mat-icon> Returned &amp; Restocked Items</h3>
            <span class="item-count">{{ refund.items?.length || 0 }} items</span>
          </div>
          <mat-divider></mat-divider>
          <div class="card-body">
            <div class="item-row" *ngFor="let item of refund.items; let i = index">
              <div class="item-rank">{{ i + 1 }}</div>
              <div class="item-info">
                <div class="item-name">{{ item.productName }}</div>
                <div class="item-detail">{{ item.quantity }} × ৳{{ item.unitPrice | number:'1.2-2' }}</div>
              </div>
              <span class="restock-pill" *ngIf="item.isRestocked">
                <mat-icon>check</mat-icon> Restocked
              </span>
              <div class="item-amount">৳{{ (item.returnAmount || (item.quantity * item.unitPrice)) | number:'1.2-2' }}</div>
            </div>
            <div class="items-total-row">
              <span>Total Refunded</span>
              <strong>৳{{ refund.refundAmount | number:'1.2-2' }}</strong>
            </div>
          </div>
        </mat-card>
      </div>

      <div class="actions-bar">
        <button mat-stroked-button (click)="goBack()">
          <mat-icon>arrow_back</mat-icon> Back to Refunds
        </button>
        <button mat-stroked-button (click)="viewReturns()">
          <mat-icon>assignment_return</mat-icon> Sale Returns
        </button>
        <button mat-raised-button color="primary" (click)="printRefund()">
          <mat-icon>print</mat-icon> Print
        </button>
      </div>
    </div>

    <div class="loading-container" *ngIf="loading">
      <mat-spinner diameter="46"></mat-spinner>
      <p>Loading refund receipt...</p>
    </div>

    <div class="empty-container" *ngIf="!loading && !refund">
      <mat-icon>error_outline</mat-icon>
      <h3>Refund Not Found</h3>
      <button mat-raised-button color="primary" (click)="goBack()">Back to Refunds</button>
    </div>
  `,
  styles: [`
    .refund-detail-container {
      padding: 24px; background: #f1f5f9; min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .page-header {
      display: flex; justify-content: space-between; align-items: center; gap: 16px;
      margin-bottom: 20px; padding: 18px 24px; background: white;
      border-radius: 16px; border: 1px solid #e2e8f0; flex-wrap: wrap;
    }
    .header-left { display: flex; align-items: center; gap: 14px; }
    .header-icon {
      width: 48px; height: 48px; border-radius: 12px;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      display: flex; align-items: center; justify-content: center; color: white;
    }
    .title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .title-row h1 { margin: 0; font-size: 20px; font-weight: 700; color: #0f172a; }
    .refund-number { font-weight: 700; color: #4f46e5; font-size: 15px; }
    .status-pill {
      display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px;
      border-radius: 999px; background: #dcfce7; color: #15803d; font-size: 11px; font-weight: 700;
    }
    .status-pill mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .subtitle { margin: 4px 0 0; font-size: 12px; color: #64748b; }
    .header-actions { display: flex; gap: 10px; }
    .btn-pdf { background: #dc2626 !important; color: white !important; }

    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
    .items-card { grid-column: 1 / -1; border-radius: 16px !important; border: 1px solid #e2e8f0 !important; }
    .info-card { border-radius: 16px !important; border: 1px solid #e2e8f0 !important; }

    .card-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; }
    .card-header h3 { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
    .card-header h3 mat-icon { color: #4f46e5; }
    .item-count { font-size: 12px; font-weight: 600; color: #4f46e5; background: #eef2ff; padding: 3px 10px; border-radius: 999px; }

    .card-body { padding: 16px 20px; }
    .info-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
    .info-row:last-child { border-bottom: none; }
    .info-row .label { color: #64748b; font-size: 13px; }
    .info-row .value { font-weight: 600; color: #0f172a; font-size: 13px; }
    .info-row .amount { font-weight: 800; font-size: 16px; color: #dc2626; }
    .mono { font-family: monospace; }
    .method-pill { padding: 4px 10px; border-radius: 999px; background: #eef2ff; color: #3730a3; font-size: 11px; font-weight: 700; }

    .item-row { display: flex; align-items: center; gap: 14px; padding: 12px 0; border-bottom: 1px solid #f1f5f9; }
    .item-rank {
      width: 28px; height: 28px; border-radius: 50%; background: #eef2ff; color: #4f46e5;
      display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px;
    }
    .item-info { flex: 1; }
    .item-name { font-weight: 600; color: #0f172a; }
    .item-detail { font-size: 12px; color: #64748b; }
    .restock-pill {
      display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px;
      border-radius: 999px; background: #dcfce7; color: #15803d; font-size: 11px; font-weight: 700;
    }
    .restock-pill mat-icon { font-size: 14px; width: 14px; height: 14px; }
    .item-amount { font-weight: 700; color: #0f172a; font-variant-numeric: tabular-nums; }
    .items-total-row {
      display: flex; justify-content: space-between; align-items: center;
      padding-top: 14px; margin-top: 6px; font-size: 15px; color: #0f172a;
    }
    .items-total-row strong { font-size: 18px; color: #dc2626; }

    .actions-bar {
      display: flex; gap: 12px; justify-content: flex-end;
      padding: 16px 24px; background: white; border-radius: 16px; border: 1px solid #e2e8f0;
    }

    .loading-container, .empty-container {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 400px; color: #64748b; gap: 12px;
    }

    :host-context(.dark-mode) .refund-detail-container { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .info-card,
    :host-context(.dark-mode) .items-card,
    :host-context(.dark-mode) .actions-bar { background: #1e293b !important; border-color: #334155 !important; color: #f8fafc; }
    :host-context(.dark-mode) .title-row h1,
    :host-context(.dark-mode) .card-header h3,
    :host-context(.dark-mode) .info-row .value,
    :host-context(.dark-mode) .item-name,
    :host-context(.dark-mode) .item-amount,
    :host-context(.dark-mode) .items-total-row { color: #f8fafc; }

    @media print {
      .header-actions, .actions-bar, .back-btn { display: none !important; }
      .refund-detail-container { background: white !important; padding: 0; }
    }
    @media (max-width: 768px) {
      .detail-grid { grid-template-columns: 1fr; }
      .items-card { grid-column: 1; }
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
    private exportService: ExportService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.refundId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadRefund();
  }

  loadRefund(): void {
    this.loading = true;
    this.saleReturnService.getRefundById(this.refundId).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success && res.data) {
          this.refund = res.data;
        } else {
          this.toast.error(res?.message || 'Failed to load refund details');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load refund details');
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/refunds']);
  }

  viewReturns(): void {
    this.router.navigate(['/sale-returns']);
  }

  printRefund(): void {
    window.print();
  }

  async exportPDF(): Promise<void> {
    if (!this.refund?.items?.length) return;
    const cols: ExportColumn[] = [
      { key: 'productName', label: 'Product' },
      { key: 'quantity', label: 'Qty' },
      { key: 'unitPrice', label: 'Unit Price' },
      { key: 'returnAmount', label: 'Total' }
    ];
    await this.exportService.exportToPdf(
      this.refund.items,
      cols,
      `Refund Receipt - ${this.refund.returnNumber}`,
      `Refund_${this.refund.returnNumber}`
    );
  }
}
