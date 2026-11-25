// sale-detail-modal.component.ts
import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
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
      <!-- Header -->
      <div class="modal-header">
        <div class="header-left">
          <div class="invoice-icon">
            <mat-icon>receipt</mat-icon>
          </div>
          <div>
            <h2>Invoice #{{ saleData?.invoiceNo || data.invoiceNo }}</h2>
            <p class="header-date">
              {{ (saleData?.saleDate || data.saleDate) | date:'dd/MM/yyyy, hh:mm a' }}
            </p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-icon-button class="btn-pdf" (click)="downloadPDF()" matTooltip="Download PDF">
            <mat-icon>picture_as_pdf</mat-icon>
          </button>
          <button mat-icon-button class="btn-close" (click)="close()" matTooltip="Close">
            <mat-icon>close</mat-icon>
          </button>
        </div>
      </div>

      <mat-divider></mat-divider>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading sale details...</p>
      </div>

      <!-- Content -->
      <ng-container *ngIf="!loading && saleData">
        <div class="modal-body">
          <!-- Customer Info -->
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">Customer</span>
              <span class="info-value">{{ saleData.customerName || 'Walk-in Customer' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Status</span>
              <span class="status-badge" [class.completed]="saleData.saleStatus === 1" [class.pending]="saleData.saleStatus === 0">
                {{ saleData.saleStatus === 1 ? '✅ Completed' : '⏳ Pending' }}
              </span>
            </div>
          </div>

          <!-- Products Table -->
          <div class="products-section">
            <div class="section-header">
              <span class="section-title">🛍️ Products</span>
              <span class="section-count">{{ saleData.items?.length || 0 }} items</span>
            </div>

            <div *ngIf="saleData.items && saleData.items.length > 0" class="product-list">
              <div class="product-header">
                <span class="col-name">Product</span>
                <span class="col-qty">Qty</span>
                <span class="col-price">Unit Price</span>
                <span class="col-total">Total</span>
              </div>
              <div class="product-item" *ngFor="let item of saleData.items">
                <span class="col-name">{{ item.productName }}</span>
                <span class="col-qty">{{ item.quantity }}</span>
                <span class="col-price">৳{{ item.unitPrice | number:'1.0-2' }}</span>
                <span class="col-total">৳{{ item.lineTotal | number:'1.0-2' }}</span>
              </div>
            </div>

            <div *ngIf="!saleData.items || saleData.items.length === 0" class="no-products">
              <mat-icon>inbox</mat-icon>
              <p>No product details available</p>
            </div>
          </div>

          <!-- Summary -->
          <div class="summary-section">
            <div class="summary-row">
              <span class="summary-label">Subtotal</span>
              <span class="summary-value">৳{{ (saleData.subTotal || saleData.grandTotal) | number:'1.0-2' }}</span>
            </div>
            <div class="summary-row" *ngIf="saleData.discountAmount > 0">
              <span class="summary-label">Discount</span>
              <span class="summary-value discount">- ৳{{ saleData.discountAmount | number:'1.0-2' }}</span>
            </div>
            <div class="summary-divider"></div>
            <div class="summary-row grand">
              <span class="summary-label">Grand Total</span>
              <span class="summary-value grand-amount">৳{{ saleData.grandTotal | number:'1.0-2' }}</span>
            </div>
            <div class="summary-row">
              <span class="summary-label">Paid</span>
              <span class="summary-value paid">৳{{ saleData.paidAmount | number:'1.0-2' }}</span>
            </div>
            <div class="summary-row" *ngIf="saleData.dueAmount > 0">
              <span class="summary-label due-label">Due</span>
              <span class="summary-value due-amount">৳{{ saleData.dueAmount | number:'1.0-2' }}</span>
            </div>
          </div>
        </div>
      </ng-container>

      <!-- Actions -->
      <mat-divider></mat-divider>
      <div class="modal-actions">
        <button mat-stroked-button class="btn-close-modal" (click)="close()">
          Close
        </button>
        <button mat-raised-button class="btn-download" (click)="downloadPDF()" [disabled]="loading">
          <mat-icon>picture_as_pdf</mat-icon> Download PDF
        </button>
      </div>
    </div>
  `,
  styles: [`
    .modal-container {
      padding: 24px;
      min-width: 480px;
      max-width: 540px;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 16px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .invoice-icon {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #1a237e, #283593);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .invoice-icon mat-icon {
      color: white;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }
    .header-left h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }
    .header-date {
      margin: 2px 0 0 0;
      font-size: 12px;
      color: #94a3b8;
    }
    .header-actions {
      display: flex;
      gap: 4px;
    }
    .btn-pdf { color: #1a237e; }
    .btn-pdf:hover { background: #e8eaf6; }
    .btn-close { color: #94a3b8; }
    .btn-close:hover { color: #e53935; background: #fef2f2; }
    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 40px 0;
      color: #94a3b8;
    }
    .loading-state p { margin-top: 12px; }
    .modal-body { padding: 16px 0; }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 20px;
      padding: 12px 16px;
      background: #f8fafc;
      border-radius: 8px;
    }
    .info-item { display: flex; flex-direction: column; }
    .info-label {
      font-size: 11px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .info-value {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
      margin-top: 2px;
    }
    .products-section { margin-bottom: 20px; }
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .section-title {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
    }
    .section-count {
      font-size: 12px;
      color: #94a3b8;
      background: #f1f5f9;
      padding: 2px 12px;
      border-radius: 12px;
    }
    .product-header {
      display: grid;
      grid-template-columns: 2fr 0.6fr 1fr 1fr;
      padding: 8px 0;
      font-size: 11px;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-bottom: 2px solid #e2e8f0;
    }
    .product-item {
      display: grid;
      grid-template-columns: 2fr 0.6fr 1fr 1fr;
      padding: 8px 0;
      font-size: 13px;
      color: #0f172a;
      border-bottom: 1px solid #f1f5f9;
      transition: background 0.2s;
    }
    .product-item:hover { background: #f8fafc; }
    .col-qty { text-align: center; }
    .col-price { text-align: right; }
    .col-total { text-align: right; font-weight: 600; color: #1a237e; }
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
    .no-products p { margin: 4px 0 0 0; }
    .summary-section {
      background: #f8fafc;
      border-radius: 8px;
      padding: 12px 16px;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
    }
    .summary-label {
      font-size: 13px;
      color: #64748b;
    }
    .summary-value {
      font-size: 13px;
      color: #0f172a;
      font-weight: 500;
    }
    .summary-value.discount { color: #e53935; }
    .summary-divider {
      border-top: 1px dashed #e2e8f0;
      margin: 6px 0;
    }
    .summary-row.grand { padding: 8px 0 4px 0; }
    .summary-row.grand .summary-label {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
    }
    .summary-value.grand-amount {
      font-size: 18px;
      font-weight: 700;
      color: #1a237e;
    }
    .summary-value.paid { color: #2e7d32; font-weight: 600; }
    .due-label { color: #e53935 !important; font-weight: 600; }
    .summary-value.due-amount { color: #e53935; font-weight: 700; }
    .status-badge {
      padding: 2px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      display: inline-block;
      width: fit-content;
    }
    .status-badge.completed { background: #ecfdf5; color: #2e7d32; }
    .status-badge.pending { background: #fffbeb; color: #d97706; }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      padding-top: 16px;
    }
    .btn-close-modal {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
    }
    .btn-close-modal:hover { background: #f1f5f9 !important; }
    .btn-download {
      background: #1a237e !important;
      color: white !important;
      border-radius: 8px;
      padding: 0 20px;
      height: 40px;
      font-weight: 500;
    }
    .btn-download:hover { background: #0d1445 !important; }
    .btn-download mat-icon { margin-right: 6px; }
    .btn-download:disabled { opacity: 0.6; }
    @media (max-width: 600px) {
      .modal-container { padding: 16px; min-width: unset; max-width: 100%; }
      .modal-header { flex-direction: column; align-items: flex-start; gap: 12px; }
      .header-actions { align-self: flex-end; }
      .info-grid { grid-template-columns: 1fr; }
      .product-header, .product-item {
        grid-template-columns: 1.5fr 0.5fr 0.8fr 0.8fr;
        font-size: 12px;
      }
      .modal-actions { flex-direction: column-reverse; }
      .modal-actions button { width: 100%; justify-content: center; }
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

  close(): void {
    this.dialogRef.close();
  }

  // ─── Download PDF (No Font Error) ──────────────────────
  async downloadPDF(): Promise<void> {
    try {
      const data = this.saleData || this.data;

      // Prepare table rows
      const items = data.items || [];
      const tableBody = items.length > 0
        ? items.map((item: any) => [
            item.productName || '—',
            (item.quantity || 0).toString(),
            `৳ ${(item.unitPrice || 0).toFixed(2)}`,
            `৳ ${(item.lineTotal || 0).toFixed(2)}`
          ])
        : [['No items found', '', '', '']];

      // Build HTML content
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>Invoice ${data.invoiceNo || 'Sale'}</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 30px; max-width: 700px; margin: 0 auto; color: #1a1a2e; }
            .header { text-align: center; border-bottom: 2px solid #1a237e; padding-bottom: 15px; margin-bottom: 20px; }
            .header h1 { font-size: 24px; color: #1a237e; margin: 0; }
            .header p { color: #64748b; margin: 4px 0 0 0; font-size: 13px; }
            .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; }
            .info-grid .label { color: #94a3b8; font-size: 11px; text-transform: uppercase; }
            .info-grid .value { font-weight: 600; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; margin: 16px 0; }
            th { background: #1a237e; color: white; padding: 10px 12px; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
            td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
            tr:nth-child(even) td { background: #f8fafc; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
            .summary { margin-top: 16px; border-top: 2px solid #e2e8f0; padding-top: 12px; }
            .summary-row { display: flex; justify-content: space-between; padding: 4px 0; }
            .grand-total { font-size: 18px; font-weight: 700; color: #1a237e; padding-top: 8px; border-top: 2px solid #1a237e; margin-top: 4px; }
            .paid { color: #2e7d32; font-weight: 600; }
            .due { color: #e53935; font-weight: 700; }
            .footer { text-align: center; margin-top: 30px; padding-top: 15px; border-top: 1px solid #e2e8f0; color: #94a3b8; font-size: 12px; }
            .status-badge { display: inline-block; padding: 2px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
            .status-completed { background: #ecfdf5; color: #2e7d32; }
            .status-pending { background: #fffbeb; color: #d97706; }
            @media print {
              body { padding: 15px; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🛒 SmartMart POS</h1>
            <p>Invoice Details</p>
          </div>

          <div class="info-grid">
            <div><div class="label">Invoice No</div><div class="value">${data.invoiceNo || 'N/A'}</div></div>
            <div><div class="label">Date</div><div class="value">${data.saleDate ? new Date(data.saleDate).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A'}</div></div>
            <div><div class="label">Customer</div><div class="value">${data.customerName || 'Walk-in'}</div></div>
            <div><div class="label">Status</div><div class="value"><span class="status-badge ${data.saleStatus === 1 ? 'status-completed' : 'status-pending'}">${data.saleStatus === 1 ? 'Completed' : 'Pending'}</span></div></div>
          </div>

          <table>
            <thead>
              <tr><th>Product</th><th class="text-center">Qty</th><th class="text-right">Unit Price</th><th class="text-right">Total</th></tr>
            </thead>
            <tbody>
              ${tableBody.map((row: string[]) => `
                <tr>
                  <td>${row[0]}</td>
                  <td class="text-center">${row[1]}</td>
                  <td class="text-right">${row[2]}</td>
                  <td class="text-right">${row[3]}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="summary">
            <div class="summary-row"><span>Subtotal</span><span>৳ ${(data.subTotal || data.grandTotal || 0).toFixed(2)}</span></div>
            ${data.discountAmount > 0 ? `<div class="summary-row"><span>Discount</span><span>- ৳ ${(data.discountAmount || 0).toFixed(2)}</span></div>` : ''}
            <div class="summary-row grand-total"><span>Grand Total</span><span>৳ ${(data.grandTotal || 0).toFixed(2)}</span></div>
            <div class="summary-row"><span>Paid</span><span class="paid">৳ ${(data.paidAmount || 0).toFixed(2)}</span></div>
            ${(data.dueAmount || 0) > 0 ? `<div class="summary-row"><span>Due</span><span class="due">৳ ${(data.dueAmount || 0).toFixed(2)}</span></div>` : ''}
          </div>

          <div class="footer">
            Thank you for your business!<br>
            <small>Generated on: ${new Date().toLocaleString()}</small>
          </div>

          <script>
            window.onload = function() {
              window.print();
            }
          <\/script>
        </body>
        </html>
      `;

      // Open print window
      const win = window.open('', '_blank', 'width=800,height=900');
      if (!win) {
        this.toast.warning('Please allow popups for printing.');
        return;
      }
      win.document.write(htmlContent);
      win.document.close();

    } catch (error) {
      console.error('PDF download error:', error);
      this.toast.error('Failed to generate PDF. Please try again.');
    }
  }
}