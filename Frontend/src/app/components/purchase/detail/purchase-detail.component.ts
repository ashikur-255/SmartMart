// src/app/components/purchase/detail/purchase-detail.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { PurchaseService } from '../../../core/services/purchase.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { SupplierPaymentModalComponent } from '../list/supplier-payment-modal.component';

@Component({
  selector: 'app-purchase-detail',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatChipsModule, MatDividerModule,
    MatProgressSpinnerModule, MatTooltipModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatSelectModule
  ],
  template: `
    <div class="page-wrapper">
      <!-- Loading -->
      <div class="loading-container" *ngIf="loading">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading purchase details...</p>
      </div>

      <!-- Content -->
      <ng-container *ngIf="!loading && purchaseData">
        <!-- Header -->
        <div class="page-header">
          <div class="header-left">
            <button mat-icon-button (click)="goBack()" class="back-btn">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <div>
              <h2>{{ purchaseData.purchaseNo }}</h2>
              <p class="subtitle">Purchase Details</p>
            </div>
          </div>
          <div class="header-right">
            <span class="status-badge" [class]="getStatusClass(purchaseData.status)">
              {{ getStatusLabel(purchaseData.status) }}
            </span>
            <button mat-stroked-button color="primary" (click)="createReturn()" *ngIf="purchaseData.status !== 3">
              <mat-icon>assignment_return</mat-icon> Return Items
            </button>
            <button mat-raised-button color="warn" (click)="cancelPurchase()" *ngIf="purchaseData.status !== 3">
              <mat-icon>cancel</mat-icon> Cancel PO
            </button>
          </div>
        </div>

        <!-- Info Grid -->
        <div class="info-grid">
          <div class="info-card">
            <div class="info-label">🏢 Supplier</div>
            <div class="info-value">{{ purchaseData.supplierName }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">📅 Purchase Date</div>
            <div class="info-value">{{ purchaseData.purchaseDate | date:'dd MMM yyyy, hh:mm a' }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">💰 Grand Total</div>
            <div class="info-value amount">৳{{ purchaseData.grandTotal | number:'1.0-2' }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">💵 Paid Amount</div>
            <div class="info-value paid">৳{{ purchaseData.paidAmount | number:'1.0-2' }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">⚠️ Due Amount</div>
            <div class="info-value due" [class.has-due]="purchaseData.dueAmount > 0">
              ৳{{ purchaseData.dueAmount | number:'1.0-2' }}
            </div>
          </div>
          <div class="info-card" *ngIf="purchaseData.notes">
            <div class="info-label">📝 Notes</div>
            <div class="info-value">{{ purchaseData.notes }}</div>
          </div>
        </div>

        <!-- Payment History Section -->
        <div class="section-card">
          <div class="section-header">
            <h3>💰 Payment History</h3>
            <div class="header-actions">
              <span class="history-count">{{ paymentHistory.length }} payments</span>
              <button mat-raised-button color="primary" (click)="viewPaymentHistory()" *ngIf="paymentHistory.length > 0">
                <mat-icon>history</mat-icon> View All
              </button>
            </div>
          </div>

          <!-- Payment List -->
          <div class="payment-list" *ngIf="paymentHistory.length > 0">
            <div class="payment-item" *ngFor="let p of paymentHistory | slice:0:5">
              <div class="payment-info">
                <span class="payment-date">{{ p.paymentDate | date:'dd MMM yyyy, hh:mm a' }}</span>
                <span class="payment-method">
                  <mat-chip [color]="getPaymentMethodColor(p.paymentMethod)" selected size="small">
                    {{ getPaymentMethodLabel(p.paymentMethod) }}
                  </mat-chip>
                </span>
                <span class="payment-ref" *ngIf="p.transactionRef">
                  <mat-icon>receipt</mat-icon>
                  {{ p.transactionRef }}
                </span>
              </div>
              <div class="payment-amount">৳{{ p.amount | number:'1.0-2' }}</div>
            </div>
            
            <div class="payment-total" *ngIf="paymentHistory.length > 5">
              <span>+ {{ paymentHistory.length - 5 }} more payments</span>
              <button mat-button color="primary" (click)="viewPaymentHistory()">
                View All
              </button>
            </div>
          </div>

          <div class="empty-state" *ngIf="paymentHistory.length === 0">
            <mat-icon>payments</mat-icon>
            <p>No payments recorded yet</p>
            <span>Payments will appear here after making a payment</span>
          </div>
        </div>

        <!-- Items Table -->
        <div class="section-card">
          <div class="section-header">
            <h3>📦 Purchase Items</h3>
            <span class="item-count">{{ purchaseData.items?.length || 0 }} items</span>
          </div>
          <mat-table [dataSource]="purchaseData.items || []" class="modern-table">
            
            <ng-container matColumnDef="productName">
              <mat-header-cell *matHeaderCellDef>Product</mat-header-cell>
              <mat-cell *matCellDef="let item">{{ item.productName }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="quantity">
              <mat-header-cell *matHeaderCellDef>Qty</mat-header-cell>
              <mat-cell *matCellDef="let item">{{ item.quantity }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="unitCost">
              <mat-header-cell *matHeaderCellDef>Unit Cost</mat-header-cell>
              <mat-cell *matCellDef="let item">৳{{ item.unitCost | number:'1.0-2' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="lineTotal">
              <mat-header-cell *matHeaderCellDef>Total</mat-header-cell>
              <mat-cell *matCellDef="let item">৳{{ item.lineTotal | number:'1.0-2' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="batchNo">
              <mat-header-cell *matHeaderCellDef>Batch</mat-header-cell>
              <mat-cell *matCellDef="let item">{{ item.batchNo || '—' }}</mat-cell>
            </ng-container>

            <mat-header-row *matHeaderRowDef="itemColumns"></mat-header-row>
            <mat-row *matRowDef="let row; columns: itemColumns"></mat-row>

          </mat-table>
        </div>

        <!-- Actions -->
        <div class="action-section">
          <div class="action-group" *ngIf="purchaseData.dueAmount > 0">
            <h4>⚠️ Due Payment</h4>
            <p class="due-info">Due Amount: <strong>৳{{ purchaseData.dueAmount | number:'1.0-2' }}</strong></p>
            <button mat-raised-button color="primary" (click)="payDue()">
              <mat-icon>payments</mat-icon> Pay Due (৳{{ purchaseData.dueAmount | number:'1.0-2' }})
            </button>
          </div>

          <div class="action-group" *ngIf="purchaseData.dueAmount === 0 && purchaseData.status !== 3">
            <div class="paid-completed">
              <mat-icon color="primary">check_circle</mat-icon>
              <span>✅ This purchase is fully paid</span>
            </div>
          </div>

          <div class="action-group">
            <button mat-stroked-button color="primary" (click)="viewPaymentHistory()">
              <mat-icon>history</mat-icon> View Full Payment History
            </button>
            <button mat-stroked-button color="primary" (click)="goToPurchaseReturn()">
              <mat-icon>assignment_return</mat-icon> View Returns
            </button>
          </div>
        </div>

      </ng-container>

      <!-- Not Found -->
      <div class="not-found" *ngIf="!loading && !purchaseData">
        <mat-icon>shopping_cart</mat-icon>
        <h3>Purchase Not Found</h3>
        <p>The purchase you are looking for does not exist.</p>
        <button mat-raised-button color="primary" (click)="goBack()">
          <mat-icon>arrow_back</mat-icon> Go Back
        </button>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; background: #f0f4f8; min-height: 100vh; }
    
    .loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px 20px; background: white; border-radius: 12px; }
    .loading-container p { margin-top: 16px; color: #94a3b8; }

    .page-header { display: flex; justify-content: space-between; align-items: center; background: white; padding: 16px 24px; border-radius: 12px; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .header-left h2 { margin: 0; font-weight: 600; }
    .subtitle { margin: 0; color: #64748b; font-size: 14px; }
    .header-right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .back-btn { color: #64748b; }

    .status-badge { padding: 6px 16px; border-radius: 20px; font-weight: 600; font-size: 14px; }
    .status-badge.pending { background: #fffbeb; color: #f59e0b; }
    .status-badge.received { background: #ecfdf5; color: #16a34a; }
    .status-badge.cancelled { background: #fef2f2; color: #dc2626; }

    .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 20px; }
    .info-card { background: white; padding: 16px 20px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .info-label { display: block; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.5px; }
    .info-value { display: block; font-size: 18px; font-weight: 600; color: #0f172a; margin-top: 4px; }
    .info-value.amount { color: #2563eb; }
    .info-value.paid { color: #16a34a; }
    .info-value.due { color: #64748b; }
    .info-value.due.has-due { color: #dc2626; }

    .section-card { background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 8px; }
    .section-header h3 { margin: 0; font-weight: 600; }
    .header-actions { display: flex; align-items: center; gap: 12px; }
    .item-count, .history-count { font-size: 14px; color: #64748b; background: #f1f5f9; padding: 2px 12px; border-radius: 12px; }

    .modern-table { width: 100%; }
    ::ng-deep .modern-table th.mat-header-cell { background: #f8fafc !important; font-weight: 600 !important; color: #0f172a !important; }
    ::ng-deep .modern-table td.mat-cell { padding: 12px 16px !important; }

    .amount-cell { font-weight: 600; color: #2563eb; }

    /* Payment List Styles */
    .payment-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .payment-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #f8fafc;
      border-radius: 8px;
      border-left: 3px solid #2563eb;
      transition: all 0.2s;
    }

    .payment-item:hover {
      background: #f1f5f9;
      transform: translateX(4px);
    }

    .payment-info {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .payment-date {
      font-size: 13px;
      color: #64748b;
      font-weight: 500;
    }

    .payment-method {
      display: flex;
      align-items: center;
    }

    .payment-ref {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: #94a3b8;
      background: white;
      padding: 2px 10px;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .payment-ref mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
      color: #94a3b8;
    }

    .payment-amount {
      font-weight: 700;
      color: #0f172a;
      font-size: 16px;
      white-space: nowrap;
    }

    .payment-total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 4px 4px 4px;
      color: #64748b;
      font-size: 13px;
      border-top: 1px solid #e2e8f0;
      margin-top: 4px;
    }

    .payment-total button {
      font-size: 12px;
      font-weight: 600;
    }

    .action-section { display: flex; flex-direction: column; gap: 16px; margin-top: 20px; }
    .action-group { background: white; padding: 16px 20px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .action-group h4 { margin: 0 0 8px; font-weight: 600; }
    .action-group .due-info { margin: 0 0 12px; color: #64748b; }
    .action-group .due-info strong { color: #dc2626; }
    .action-group button { margin-right: 8px; }

    .paid-completed { display: flex; align-items: center; gap: 8px; color: #16a34a; font-weight: 600; }
    .paid-completed mat-icon { font-size: 24px; width: 24px; height: 24px; }

    .empty-state { text-align: center; padding: 30px 20px; color: #94a3b8; }
    .empty-state mat-icon { font-size: 40px; width: 40px; height: 40px; color: #cbd5e1; }
    .empty-state p { margin: 8px 0 4px; }
    .empty-state span { font-size: 13px; }

    .not-found { text-align: center; padding: 60px 20px; background: white; border-radius: 12px; }
    .not-found mat-icon { font-size: 64px; width: 64px; height: 64px; color: #cbd5e1; }
    .not-found h3 { margin: 16px 0 8px; color: #0f172a; }
    .not-found p { color: #94a3b8; }

    @media (max-width: 768px) {
      .page-wrapper { padding: 16px; }
      .page-header { flex-direction: column; align-items: flex-start; }
      .info-grid { grid-template-columns: 1fr; }
      .section-header { flex-direction: column; align-items: flex-start; }
      .action-group button { width: 100%; margin-bottom: 8px; }
      .payment-item { flex-direction: column; align-items: flex-start; gap: 8px; }
      .payment-info { flex-direction: column; align-items: flex-start; }
      .payment-amount { align-self: flex-end; }
    }

    :host-context(.dark-mode) .page-wrapper { background: #0f172a; }
    :host-context(.dark-mode) .loading-container,
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .info-card,
    :host-context(.dark-mode) .section-card,
    :host-context(.dark-mode) .action-group,
    :host-context(.dark-mode) .not-found {
      background: #1e293b !important; border: 1px solid #334155 !important; color: #e2e8f0 !important;
    }
    :host-context(.dark-mode) .header-left h2,
    :host-context(.dark-mode) .info-value,
    :host-context(.dark-mode) .section-header h3,
    :host-context(.dark-mode) .payment-amount,
    :host-context(.dark-mode) .not-found h3 { color: #f8fafc !important; }
    :host-context(.dark-mode) .subtitle,
    :host-context(.dark-mode) .info-label,
    :host-context(.dark-mode) .payment-date { color: #94a3b8 !important; }
    :host-context(.dark-mode) .payment-item { background: #0f172a !important; }
  `]
})
export class PurchaseDetailComponent implements OnInit {
  purchaseData: any = null;
  loading = true;
  paymentHistory: any[] = [];

  paymentColumns = ['paymentDate', 'amount', 'paymentMethod', 'transactionRef', 'note'];
  itemColumns = ['productName', 'quantity', 'unitCost', 'lineTotal', 'batchNo'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.loadPurchase(id);
    }
  }

  loadPurchase(id: number): void {
    this.loading = true;
    console.log('🔄 Loading purchase:', id);
    
    this.purchaseService.getById(id).subscribe({
      next: (res: any) => {
        this.loading = false;
        console.log('📦 Purchase Response:', res);
        
        if (res?.success) {
          this.purchaseData = res.data;
          this.paymentHistory = this.purchaseData.payments || [];
          console.log('💰 Payment History:', this.paymentHistory);
          console.log('📊 Total Payments:', this.paymentHistory.length);
        } else {
          this.toast.error(res?.message || 'Purchase not found');
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('❌ Error:', err);
        this.toast.error('Failed to load purchase details');
      }
    });
  }

  getStatusLabel(status: number): string {
    const labels: { [key: number]: string } = {
      0: 'Draft',
      1: 'Pending',
      2: 'Received',
      3: 'Cancelled'
    };
    return labels[status] || 'Unknown';
  }

  getStatusClass(status: number): string {
    const classes: { [key: number]: string } = {
      0: 'pending',
      1: 'pending',
      2: 'received',
      3: 'cancelled'
    };
    return classes[status] || '';
  }

  getPaymentMethodLabel(method: number): string {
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

  getPaymentMethodColor(method: number): string {
    const colors: { [key: number]: string } = {
      0: 'primary',
      1: 'accent',
      2: 'accent',
      3: 'accent',
      4: 'primary',
      5: 'warn'
    };
    return colors[method] || 'default';
  }

  payDue(): void {
    const dialogRef = this.dialog.open(SupplierPaymentModalComponent, {
      width: '420px',
      disableClose: true,
      panelClass: 'payment-dialog',
      data: { purchase: this.purchaseData }
    });

    dialogRef.afterClosed().subscribe((saved) => {
      if (saved) {
        console.log('🔄 Payment saved, reloading...');
        this.loadPurchase(this.purchaseData.purchaseId);
      }
    });
  }

  viewPaymentHistory(): void {
    this.router.navigate(['/payment-history', this.purchaseData.purchaseId]);
  }

  goToPurchaseReturn(): void {
    this.router.navigate(['/purchase-return']);
  }

  createReturn(): void {
    this.router.navigate(['/purchase-return/new'], {
      queryParams: { purchaseId: this.purchaseData.purchaseId }
    });
  }

  async cancelPurchase(): Promise<void> {
    const ok = await this.confirmService.ask({
      title: `Cancel Purchase ${this.purchaseData.purchaseNo}?`,
      message: 'Remaining stock and supplier due for this purchase will be reverted.',
      confirmText: 'Cancel Purchase',
      cancelText: 'Keep Order',
      type: 'danger'
    });
    if (!ok) return;

    this.purchaseService.cancelPurchase(this.purchaseData.purchaseId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success('Purchase cancelled successfully.');
          this.loadPurchase(this.purchaseData.purchaseId);
        } else {
          this.toast.error(res?.message || 'Failed to cancel purchase.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to cancel purchase.')
    });
  }

  goBack(): void {
    this.router.navigate(['/purchase']);
  }
}