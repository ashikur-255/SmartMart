// src/app/components/sales/list/sale-detail-modal.component.ts

import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SaleService } from '../../../core/services/sale-expense.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-sale-detail-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="modal-container">
      <div class="modal-header">
        <div class="title-area">
          <div class="header-icon">
            <mat-icon>receipt_long</mat-icon>
          </div>
          <div>
            <h2>Invoice #{{ saleData?.invoiceNo || data.invoiceNo }}</h2>
            <span class="status-badge" [ngClass]="getStatusClass(saleData?.saleStatus ?? data.saleStatus)">
              {{ getStatusLabel(saleData?.saleStatus ?? data.saleStatus) }}
            </span>
          </div>
        </div>
        <div class="header-actions">
          <button mat-icon-button class="close-btn" (click)="close()" aria-label="Close">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      </div>

      <mat-divider></mat-divider>

      <div *ngIf="loading" class="modal-loading">
        <mat-spinner diameter="36"></mat-spinner>
        <p>Loading invoice details...</p>
      </div>

      <div *ngIf="!loading && saleData" class="modal-body">
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">Sale Date</span>
            <span class="info-value">{{ saleData.saleDate | date:'dd MMM yyyy, hh:mm a' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Customer</span>
            <span class="info-value">{{ saleData.customerName || 'Walk-in Customer' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Cashier</span>
            <span class="info-value">{{ saleData.createdByName || saleData.userName || 'System' }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Payment Status</span>
            <span class="info-value" [class.paid]="(saleData.dueAmount || 0) <= 0" [class.due]="(saleData.dueAmount || 0) > 0">
              {{ (saleData.dueAmount || 0) > 0 ? 'Partial / Due' : 'Fully Paid' }}
            </span>
          </div>
        </div>

        <div class="products-section">
          <div class="section-header">
            <span class="section-title">Line Items</span>
            <span class="section-count">{{ (saleData.items || []).length }} item(s)</span>
          </div>

          <div *ngIf="(saleData.items || []).length > 0; else noItems">
            <div class="product-header">
              <span>Product</span>
              <span class="col-qty">Qty</span>
              <span class="col-price">Unit Price</span>
              <span class="col-total">Total</span>
            </div>
            <div *ngFor="let item of saleData.items" class="product-item">
              <span class="product-name">{{ item.productName || 'Product #' + item.productId }}</span>
              <span class="col-qty">{{ item.quantity }}</span>
              <span class="col-price">৳{{ (item.unitPrice || 0) | number:'1.2-2' }}</span>
              <span class="col-total">৳{{ (item.lineTotal || (item.quantity * item.unitPrice)) | number:'1.2-2' }}</span>
            </div>
          </div>

          <ng-template #noItems>
            <div class="no-products">
              <mat-icon>inventory_2</mat-icon>
              <p>No line items found for this invoice.</p>
            </div>
          </ng-template>
        </div>

        <div class="summary-section">
          <div class="summary-row">
            <span class="summary-label">Subtotal</span>
            <span class="summary-value">৳{{ (saleData.subTotal ?? saleData.grandTotal ?? 0) | number:'1.2-2' }}</span>
          </div>
          <div class="summary-row" *ngIf="(saleData.discountAmount || 0) > 0">
            <span class="summary-label">Discount</span>
            <span class="summary-value discount">- ৳{{ saleData.discountAmount | number:'1.2-2' }}</span>
          </div>
          <div class="summary-row" *ngIf="(saleData.taxAmount || 0) > 0">
            <span class="summary-label">Tax</span>
            <span class="summary-value">৳{{ saleData.taxAmount | number:'1.2-2' }}</span>
          </div>
          <div class="summary-divider"></div>
          <div class="summary-row grand">
            <span class="summary-label">Grand Total</span>
            <span class="summary-value grand-amount">৳{{ (saleData.grandTotal || 0) | number:'1.2-2' }}</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">Paid Amount</span>
            <span class="summary-value paid">৳{{ (saleData.paidAmount || 0) | number:'1.2-2' }}</span>
          </div>
          <div class="summary-row" *ngIf="(saleData.dueAmount || 0) > 0">
            <span class="summary-label due-label">Due Balance</span>
            <span class="summary-value due-amount">৳{{ saleData.dueAmount | number:'1.2-2' }}</span>
          </div>
        </div>
      </div>

      <mat-divider></mat-divider>

      <div class="modal-actions">
        <button mat-stroked-button class="btn-close-modal" (click)="close()">Close</button>
        <button mat-flat-button class="btn-download" (click)="downloadPDF()" [disabled]="loading">
          <mat-icon>print</mat-icon>
          Print / Save PDF
        </button>
      </div>
    </div>
  `,
  styles: [`
    .modal-container {
      padding: 20px 24px;
      width: min(94vw, 640px);
      max-width: 100%;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 14px;
    }
    .title-area {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .header-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .title-area h2 {
      margin: 0 0 4px;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }
    .close-btn {
      color: #64748b;
    }
    .modal-loading {
      padding: 48px 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      color: #64748b;
    }
    .modal-body {
      padding: 16px 0;
      max-height: 70vh;
      overflow-y: auto;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 18px;
    }
    .info-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .info-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
      font-weight: 600;
    }
    .info-value {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
    }
    .info-value.paid { color: #059669; }
    .info-value.due { color: #dc2626; }
    .products-section {
      margin-bottom: 18px;
    }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .section-title {
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
    }
    .section-count {
      font-size: 12px;
      color: #475569;
      background: #f1f5f9;
      padding: 2px 10px;
      border-radius: 999px;
      font-weight: 600;
    }
    .product-header {
      display: grid;
      grid-template-columns: 2fr 0.6fr 1fr 1fr;
      padding: 8px 4px;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 2px solid #e2e8f0;
    }
    .product-item {
      display: grid;
      grid-template-columns: 2fr 0.6fr 1fr 1fr;
      padding: 9px 4px;
      font-size: 13px;
      color: #1e293b;
      border-bottom: 1px solid #f1f5f9;
    }
    .product-item:hover { background: #f8fafc; }
    .col-qty { text-align: center; }
    .col-price { text-align: right; }
    .col-total { text-align: right; font-weight: 600; color: #2563eb; }
    .no-products {
      text-align: center;
      padding: 20px 0;
      color: #94a3b8;
    }
    .no-products mat-icon {
      font-size: 36px;
      width: 36px;
      height: 36px;
      color: #cbd5e1;
    }
    .summary-section {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px 16px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
    }
    .summary-label { font-size: 13px; color: #64748b; }
    .summary-value { font-size: 13px; color: #0f172a; font-weight: 600; }
    .summary-value.discount { color: #dc2626; }
    .summary-divider { border-top: 1px dashed #cbd5e1; margin: 6px 0; }
    .summary-row.grand { padding: 8px 0 4px; }
    .summary-row.grand .summary-label { font-size: 15px; font-weight: 700; color: #0f172a; }
    .summary-value.grand-amount { font-size: 18px; font-weight: 700; color: #2563eb; }
    .summary-value.paid { color: #059669; }
    .due-label { color: #dc2626 !important; font-weight: 600; }
    .summary-value.due-amount { color: #dc2626; font-weight: 700; }
    .status-badge {
      padding: 2px 10px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 600;
      display: inline-block;
    }
    .status-badge.completed { background: #ecfdf5; color: #059669; }
    .status-badge.hold, .status-badge.pending { background: #fffbeb; color: #d97706; }
    .status-badge.cancelled { background: #fef2f2; color: #dc2626; }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding-top: 14px;
    }
    .btn-close-modal {
      border-color: #cbd5e1 !important;
      color: #475569 !important;
      border-radius: 8px !important;
    }
    .btn-download {
      background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%) !important;
      color: #ffffff !important;
      border-radius: 8px !important;
      padding: 0 18px !important;
      font-weight: 600;
    }
    .btn-download mat-icon { margin-right: 6px; }
    :host-context(.dark-mode) .modal-container {
      background: #1e293b;
      color: #f1f5f9;
    }
    :host-context(.dark-mode) .title-area h2,
    :host-context(.dark-mode) .info-value,
    :host-context(.dark-mode) .section-title,
    :host-context(.dark-mode) .summary-value,
    :host-context(.dark-mode) .summary-row.grand .summary-label {
      color: #f8fafc;
    }
    :host-context(.dark-mode) .info-grid,
    :host-context(.dark-mode) .summary-section {
      background: #0f172a;
      border-color: #334155;
    }
    :host-context(.dark-mode) .product-item {
      color: #e2e8f0;
      border-bottom-color: #334155;
    }
    :host-context(.dark-mode) .product-item:hover {
      background: rgba(148, 163, 184, 0.08);
    }
    :host-context(.dark-mode) .section-count {
      background: #334155;
      color: #cbd5e1;
    }
    :host-context(.dark-mode) .btn-close-modal {
      border-color: #475569 !important;
      color: #cbd5e1 !important;
    }
    @media (max-width: 600px) {
      .modal-container { padding: 16px; min-width: unset; max-width: 100%; }
      .info-grid { grid-template-columns: 1fr; }
      .product-header, .product-item { grid-template-columns: 1.5fr 0.5fr 0.8fr 0.8fr; font-size: 12px; }
    }
  `]
})
export class SaleDetailModalComponent implements OnInit {
  saleData: any = null;
  loading = true;

  constructor(
    public dialogRef: MatDialogRef<SaleDetailModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private saleService: SaleService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    const saleId = this.data?.saleId || this.data?.id;
    if (saleId) {
      this.loadSaleDetails(saleId);
    } else {
      this.saleData = this.data;
      this.loading = false;
    }
  }

  loadSaleDetails(id: number): void {
    this.loading = true;
    this.saleService.getById(id).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success && res?.data) {
          this.saleData = {
            ...res.data,
            paidAmount: res.data.paidAmount ?? (res.data.grandTotal - res.data.dueAmount),
            items: res.data.items || res.data.saleDetails || []
          };
        } else {
          this.saleData = this.data;
          this.toast.warning('Full details not available, showing summary.');
        }
      },
      error: () => {
        this.loading = false;
        this.saleData = this.data;
        this.toast.warning('Could not load full details, showing summary.');
      }
    });
  }

  getStatusLabel(status: number): string {
    switch (status) {
      case 1: return 'Completed';
      case 2: return 'On Hold';
      case 3: return 'Cancelled';
      default: return 'Pending';
    }
  }

  getStatusClass(status: number): string {
    switch (status) {
      case 1: return 'completed';
      case 2: return 'hold';
      case 3: return 'cancelled';
      default: return 'pending';
    }
  }

  close(): void {
    this.dialogRef.close();
  }

  async downloadPDF(): Promise<void> {
    try {
      const data = this.saleData || this.data;
      const items = data.items || [];
      const statusLabel = this.getStatusLabel(data.saleStatus);
      const statusClass = this.getStatusClass(data.saleStatus);
      const tableBody = items.length > 0
        ? items.map((item: any) => [
            item.productName || 'Product',
            (item.quantity || 0).toString(),
            `BDT ${(item.unitPrice || 0).toFixed(2)}`,
            `BDT ${(item.lineTotal || (item.quantity * item.unitPrice) || 0).toFixed(2)}`
          ])
        : [['No items found', '', '', '']];

      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Invoice ${data.invoiceNo || 'Sale'}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 30px; max-width: 720px; margin: 0 auto; color: #0f172a; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 20px; }
            .header h1 { font-size: 24px; color: #1e3a8a; margin: 0; }
            .header p { color: #64748b; margin: 4px 0 0; font-size: 13px; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; border: 1px solid #e2e8f0; }
            .info-grid .label { color: #64748b; font-size: 11px; text-transform: uppercase; }
            .info-grid .value { font-weight: 600; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin: 16px 0; }
            th { background: #1e3a8a; color: #ffffff; padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; }
            td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .summary { margin-top: 16px; border-top: 2px solid #e2e8f0; padding-top: 12px; }
            .summary-row { display: flex; justify-content: space-between; padding: 4px 0; }
            .grand-total { font-size: 18px; font-weight: 700; color: #1e3a8a; padding-top: 8px; border-top: 2px solid #1e3a8a; margin-top: 4px; }
            .paid { color: #059669; font-weight: 600; }
            .due { color: #dc2626; font-weight: 700; }
            .footer { text-align: center; margin-top: 28px; padding-top: 14px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
            .status-badge { display: inline-block; padding: 2px 10px; border-radius: 16px; font-size: 12px; font-weight: 600; }
            .status-completed { background: #ecfdf5; color: #059669; }
            .status-cancelled { background: #fef2f2; color: #dc2626; }
            .status-pending, .status-hold { background: #fffbeb; color: #d97706; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>SmartMart POS</h1>
            <p>Sales Invoice</p>
          </div>
          <div class="info-grid">
            <div><div class="label">Invoice No</div><div class="value">#${data.invoiceNo || 'N/A'}</div></div>
            <div><div class="label">Date</div><div class="value">${data.saleDate ? new Date(data.saleDate).toLocaleString('en-GB') : 'N/A'}</div></div>
            <div><div class="label">Customer</div><div class="value">${data.customerName || 'Walk-in Customer'}</div></div>
            <div><div class="label">Status</div><div class="value"><span class="status-badge status-${statusClass}">${statusLabel}</span></div></div>
          </div>
          <table>
            <thead>
              <tr><th>Product</th><th class="text-center">Qty</th><th class="text-right">Unit Price</th><th class="text-right">Total</th></tr>
            </thead>
            <tbody>
              ${tableBody.map((row: string[]) => `<tr><td>${row[0]}</td><td class="text-center">${row[1]}</td><td class="text-right">${row[2]}</td><td class="text-right">${row[3]}</td></tr>`).join('')}
            </tbody>
          </table>
          <div class="summary">
            <div class="summary-row"><span>Subtotal</span><span>BDT ${(data.subTotal || data.grandTotal || 0).toFixed(2)}</span></div>
            ${(data.discountAmount || 0) > 0 ? `<div class="summary-row"><span>Discount</span><span>- BDT ${(data.discountAmount || 0).toFixed(2)}</span></div>` : ''}
            <div class="summary-row grand-total"><span>Grand Total</span><span>BDT ${(data.grandTotal || 0).toFixed(2)}</span></div>
            <div class="summary-row"><span>Paid</span><span class="paid">BDT ${(data.paidAmount || 0).toFixed(2)}</span></div>
            ${(data.dueAmount || 0) > 0 ? `<div class="summary-row"><span>Due</span><span class="due">BDT ${(data.dueAmount || 0).toFixed(2)}</span></div>` : ''}
          </div>
          <div class="footer">
            Thank you for shopping with SmartMart POS.<br>
            <small>Generated on ${new Date().toLocaleString()}</small>
          </div>
          <script>window.onload = function() { window.print(); };<\/script>
        </body>
        </html>
      `;

      const win = window.open('', '_blank', 'width=800,height=900');
      if (!win) {
        this.toast.warning('Please allow popups for printing.');
        return;
      }
      win.document.write(htmlContent);
      win.document.close();
    } catch {
      this.toast.error('Failed to generate invoice print preview.');
    }
  }
}
