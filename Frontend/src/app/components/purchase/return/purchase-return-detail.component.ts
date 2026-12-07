// src/app/components/purchase/purchase-return-detail.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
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
import { PurchaseReturnHistory } from '../../../models/purchase.model';

@Component({
  selector: 'app-purchase-return-detail',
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
        <p>Loading return details...</p>
      </div>

      <!-- Content -->
      <ng-container *ngIf="!loading && returnData">
        <!-- Header -->
        <div class="page-header">
          <div class="header-left">
            <button mat-icon-button (click)="goBack()" class="back-btn">
              <mat-icon>arrow_back</mat-icon>
            </button>
            <div>
              <h2>{{ returnData.returnNumber }}</h2>
              <p class="subtitle">Purchase Return Details</p>
            </div>
          </div>
          <div class="header-right">
            <span class="status-badge" [class]="getStatusClass(returnData.status)">
              {{ getStatusLabel(returnData.status) }}
            </span>
            <button mat-raised-button color="primary" (click)="goToPurchase()" *ngIf="returnData.purchaseId">
              <mat-icon>shopping_cart</mat-icon> View Purchase
            </button>
          </div>
        </div>

        <!-- Info Grid -->
        <div class="info-grid">
          <div class="info-card">
            <div class="info-label">🔖 Return Number</div>
            <div class="info-value">{{ returnData.returnNumber }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">📋 Purchase #</div>
            <div class="info-value">{{ returnData.purchaseNo || 'N/A' }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">📅 Return Date</div>
            <div class="info-value">{{ returnData.returnDate | date:'dd MMM yyyy, hh:mm a' }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">🏢 Supplier</div>
            <div class="info-value">{{ returnData.supplierName }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">📦 Return Type</div>
            <div class="info-value">{{ returnData.returnType === 0 ? 'Full' : 'Partial' }}</div>
          </div>
          <div class="info-card">
            <div class="info-label">💰 Total Return Amount</div>
            <div class="info-value amount">৳{{ returnData.totalReturnAmount | number:'1.0-2' }}</div>
          </div>
          <div class="info-card" *ngIf="returnData.refundAmount">
            <div class="info-label">💵 Refund Amount</div>
            <div class="info-value refund">৳{{ returnData.refundAmount | number:'1.0-2' }}</div>
          </div>
          <div class="info-card" *ngIf="returnData.refundDate">
            <div class="info-label">🔄 Refund Date</div>
            <div class="info-value">{{ returnData.refundDate | date:'dd MMM yyyy, hh:mm a' }}</div>
          </div>
          <div class="info-card" *ngIf="returnData.refundMethod !== undefined">
            <div class="info-label">💳 Refund Method</div>
            <div class="info-value">{{ getRefundMethodLabel(returnData.refundMethod) }}</div>
          </div>
          <div class="info-card" *ngIf="returnData.refundTransactionId">
            <div class="info-label">🔑 Transaction ID</div>
            <div class="info-value">{{ returnData.refundTransactionId }}</div>
          </div>
          <div class="info-card full-width" *ngIf="returnData.reasonNote">
            <div class="info-label">📝 Reason Note</div>
            <div class="info-value">{{ returnData.reasonNote }}</div>
          </div>
          <div class="info-card full-width" *ngIf="returnData.supplierNote">
            <div class="info-label">📝 Supplier Note</div>
            <div class="info-value">{{ returnData.supplierNote }}</div>
          </div>
        </div>

        <!-- Items Table -->
        <div class="section-card">
          <div class="section-header">
            <h3>📦 Return Items</h3>
            <span class="item-count">{{ returnData.details?.length || 0 }} items</span>
          </div>
          <mat-table [dataSource]="returnData.details || []" class="modern-table">
            
            <ng-container matColumnDef="productName">
              <mat-header-cell *matHeaderCellDef>Product</mat-header-cell>
              <mat-cell *matCellDef="let item">{{ item.productName }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="returnQuantity">
              <mat-header-cell *matHeaderCellDef>Qty</mat-header-cell>
              <mat-cell *matCellDef="let item">{{ item.returnQuantity }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="unitCost">
              <mat-header-cell *matHeaderCellDef>Unit Cost</mat-header-cell>
              <mat-cell *matCellDef="let item">৳{{ item.unitCost | number:'1.0-2' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="returnAmount">
              <mat-header-cell *matHeaderCellDef>Amount</mat-header-cell>
              <mat-cell *matCellDef="let item">৳{{ item.returnAmount | number:'1.0-2' }}</mat-cell>
            </ng-container>

            <ng-container matColumnDef="reason">
              <mat-header-cell *matHeaderCellDef>Reason</mat-header-cell>
              <mat-cell *matCellDef="let item">
                <span class="reason-badge">{{ getReturnReasonLabel(item.reason) }}</span>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="condition">
              <mat-header-cell *matHeaderCellDef>Condition</mat-header-cell>
              <mat-cell *matCellDef="let item">
                <span>{{ getConditionLabel(item.condition) }}</span>
              </mat-cell>
            </ng-container>

            <ng-container matColumnDef="isStockReduced">
              <mat-header-cell *matHeaderCellDef>Stock</mat-header-cell>
              <mat-cell *matCellDef="let item">
                <mat-icon *ngIf="item.isStockReduced" color="primary">check_circle</mat-icon>
                <mat-icon *ngIf="!item.isStockReduced" color="warn">remove_circle</mat-icon>
              </mat-cell>
            </ng-container>

            <mat-header-row *matHeaderRowDef="displayedColumns"></mat-header-row>
            <mat-row *matRowDef="let row; columns: displayedColumns"></mat-row>

          </mat-table>
        </div>

        <!-- History - Fixed Version -->
        <div class="section-card" *ngIf="historyItems.length > 0">
          <div class="section-header">
            <h3>📜 History</h3>
            <span class="history-count">{{ historyItems.length }} entries</span>
          </div>
          <div class="timeline">
            <div class="timeline-item" *ngFor="let h of historyItems | slice:0:10">
              <div class="timeline-dot" [class]="getHistoryDotClass(h)"></div>
              <div class="timeline-content">
                <div class="timeline-header">
                  <span class="timeline-status">
                    <span class="status-text">{{ h.newStatusDisplay || getStatusLabel(h.newStatus) }}</span>
                    <mat-icon *ngIf="h.newStatus === 4" color="primary">check_circle</mat-icon>
                    <mat-icon *ngIf="h.newStatus === 0" color="warn">pending</mat-icon>
                    <mat-icon *ngIf="h.newStatus === 2" color="warn">cancel</mat-icon>
                    <mat-icon *ngIf="h.newStatus === 3" color="warn">cancel</mat-icon>
                  </span>
                  <span class="timeline-date">{{ h.createdAt | date:'dd MMM yyyy, hh:mm a' }}</span>
                </div>
                <p class="timeline-note">
                  {{ h.note || getDefaultHistoryNote(h) }}
                </p>
                <div class="timeline-footer">
                  <span class="timeline-user" *ngIf="h.createdBy">👤 {{ h.createdBy }}</span>
                  <span class="timeline-amount" *ngIf="h.amountChanged">
                    💰 ৳{{ h.amountChanged | number:'1.0-2' }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Actions -->
        <div class="action-section">
          <div class="action-group" *ngIf="returnData.status === 0">
            <h4>Update Status</h4>
            <div class="status-actions">
              <button mat-raised-button color="primary" (click)="updateStatus(1)">
                <mat-icon>check</mat-icon> Approve
              </button>
              <button mat-raised-button color="warn" (click)="updateStatus(2)">
                <mat-icon>close</mat-icon> Reject
              </button>
              <button mat-raised-button color="warn" (click)="updateStatus(3)">
                <mat-icon>cancel</mat-icon> Cancel
              </button>
            </div>
          </div>

          <div class="action-group" *ngIf="returnData.status === 1 && !returnData.isRefundProcessed">
            <h4>💰 Process Refund</h4>
            <div class="refund-actions">
              <mat-form-field appearance="outline" class="refund-amount-field">
                <mat-label>Refund Amount</mat-label>
                <input matInput type="number" [(ngModel)]="refundAmount" [max]="returnData.totalReturnAmount" step="0.01">
                <span matPrefix>৳&nbsp;</span>
              </mat-form-field>
              <button mat-raised-button color="primary" (click)="processRefund()" [disabled]="!refundAmount || refundAmount <= 0">
                <mat-icon>payments</mat-icon> Process Refund
              </button>
            </div>
          </div>

          <div class="action-group" *ngIf="returnData.isRefundProcessed">
            <div class="refund-completed">
              <mat-icon color="primary">check_circle</mat-icon>
              <span>Refund already processed on {{ returnData.refundDate | date:'dd MMM yyyy, hh:mm a' }}</span>
            </div>
          </div>

          <div class="action-group" *ngIf="!returnData.isDeleted">
            <button mat-stroked-button color="warn" (click)="deleteReturn()">
              <mat-icon>delete</mat-icon> Delete
            </button>
          </div>

          <div class="action-group" *ngIf="returnData.isDeleted">
            <button mat-stroked-button color="primary" (click)="restoreReturn()">
              <mat-icon>restore</mat-icon> Restore
            </button>
          </div>
        </div>

      </ng-container>

      <!-- Not Found -->
      <div class="not-found" *ngIf="!loading && !returnData">
        <mat-icon>assignment_return</mat-icon>
        <h3>Purchase Return Not Found</h3>
        <p>The return you are looking for does not exist.</p>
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
    .status-badge.approved { background: #eff6ff; color: #2563eb; }
    .status-badge.completed { background: #ecfdf5; color: #16a34a; }
    .status-badge.rejected { background: #fef2f2; color: #dc2626; }
    .status-badge.cancelled { background: #fef2f2; color: #dc2626; }

    .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 20px; }
    .info-card { background: white; padding: 16px 20px; border-radius: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .info-card.full-width { grid-column: 1 / -1; }
    .info-label { display: block; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.5px; }
    .info-value { display: block; font-size: 18px; font-weight: 600; color: #0f172a; margin-top: 4px; }
    .info-value.amount { color: #2563eb; }
    .info-value.refund { color: #16a34a; }

    .section-card { background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .section-header h3 { margin: 0; font-weight: 600; }
    .item-count { font-size: 14px; color: #64748b; }

    .modern-table { width: 100%; }
    ::ng-deep .modern-table th.mat-header-cell { background: #f8fafc !important; font-weight: 600 !important; color: #0f172a !important; }
    ::ng-deep .modern-table td.mat-cell { padding: 12px 16px !important; }

    .reason-badge { background: #f1f5f9; padding: 2px 12px; border-radius: 12px; font-size: 12px; }

    .timeline { position: relative; padding-left: 24px; }
    .timeline::before { content: ''; position: absolute; left: 6px; top: 0; bottom: 0; width: 2px; background: #e2e8f0; }
    .timeline-item { position: relative; padding-bottom: 20px; padding-left: 20px; }
    .timeline-dot { position: absolute; left: -20px; top: 4px; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; }
    .timeline-dot.default { background: #94a3b8; box-shadow: 0 0 0 2px #94a3b8; }
    .timeline-dot.pending { background: #f59e0b; box-shadow: 0 0 0 2px #f59e0b; }
    .timeline-dot.approved { background: #2563eb; box-shadow: 0 0 0 2px #2563eb; }
    .timeline-dot.completed { background: #16a34a; box-shadow: 0 0 0 2px #16a34a; }
    .timeline-dot.rejected { background: #dc2626; box-shadow: 0 0 0 2px #dc2626; }
    .timeline-dot.cancelled { background: #dc2626; box-shadow: 0 0 0 2px #dc2626; }
    .timeline-content { background: #f8fafc; padding: 12px 16px; border-radius: 8px; }
    .timeline-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
    .timeline-status { display: flex; align-items: center; gap: 6px; font-weight: 600; }
    .timeline-status .status-text { color: #0f172a; }
    .timeline-status mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .timeline-date { font-size: 12px; color: #94a3b8; }
    .timeline-note { margin: 4px 0 0; color: #475569; font-size: 14px; }
    .timeline-footer { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 4px; }
    .timeline-user { font-size: 12px; color: #94a3b8; }
    .timeline-amount { font-size: 12px; color: #2563eb; font-weight: 600; }
    .history-count { font-size: 13px; color: #94a3b8; background: #f1f5f9; padding: 2px 12px; border-radius: 12px; }

    .action-section { display: flex; flex-direction: column; gap: 16px; }
    .action-group { background: white; padding: 16px 20px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .action-group h4 { margin: 0 0 12px; font-weight: 600; }
    .status-actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .refund-actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .refund-amount-field { width: 200px; }
    .refund-completed { display: flex; align-items: center; gap: 8px; color: #16a34a; font-weight: 600; }
    .refund-completed mat-icon { font-size: 24px; width: 24px; height: 24px; }

    .not-found { text-align: center; padding: 60px 20px; background: white; border-radius: 12px; }
    .not-found mat-icon { font-size: 64px; width: 64px; height: 64px; color: #cbd5e1; }
    .not-found h3 { margin: 16px 0 8px; color: #0f172a; }
    .not-found p { color: #94a3b8; }

    @media (max-width: 768px) {
      .page-wrapper { padding: 16px; }
      .page-header { flex-direction: column; align-items: flex-start; }
      .info-grid { grid-template-columns: 1fr; }
      .status-actions { flex-direction: column; }
      .status-actions button { width: 100%; }
      .refund-actions { flex-direction: column; align-items: stretch; }
      .refund-amount-field { width: 100%; }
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
    :host-context(.dark-mode) .status-text,
    :host-context(.dark-mode) .not-found h3 { color: #f8fafc !important; }
    :host-context(.dark-mode) .subtitle,
    :host-context(.dark-mode) .info-label,
    :host-context(.dark-mode) .timeline-note,
    :host-context(.dark-mode) .timeline-date { color: #94a3b8 !important; }
    :host-context(.dark-mode) .timeline-content { background: #0f172a !important; }
  `]
})
export class PurchaseReturnDetailComponent implements OnInit {
  returnData: any = null;
  loading = true;
  refundAmount: number = 0;
  historyItems: PurchaseReturnHistory[] = [];

  displayedColumns = ['productName', 'returnQuantity', 'unitCost', 'returnAmount', 'reason', 'condition', 'isStockReduced'];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.params['id']);
    if (id) {
      this.loadReturn(id);
    }
  }

  loadReturn(id: number): void {
    this.loading = true;
    this.purchaseService.getReturnById(id).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.returnData = res.data;
          this.refundAmount = this.returnData.totalReturnAmount || 0;
          this.loadHistory(id);
        } else {
          this.toast.error(res?.message || 'Return not found.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load return details.');
      }
    });
  }

  loadHistory(id: number): void {
    this.purchaseService.getReturnHistory(id).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.historyItems = res.data || [];
        }
      }
    });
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

  getStatusClass(status: number): string {
    const classes: { [key: number]: string } = {
      0: 'pending',
      1: 'approved',
      2: 'rejected',
      3: 'cancelled',
      4: 'completed'
    };
    return classes[status] || '';
  }

  getRefundMethodLabel(method: number): string {
    const labels: { [key: number]: string } = {
      0: 'Cash',
      1: 'Bkash',
      2: 'Nagad',
      3: 'Rocket',
      4: 'Bank Transfer',
      5: 'Store Credit'
    };
    return labels[method] || 'Unknown';
  }

  getReturnReasonLabel(reason: number): string {
    const labels: { [key: number]: string } = {
      0: 'Defective',
      1: 'Damaged',
      2: 'Wrong Item',
      3: 'Quality Issue',
      4: 'Expired',
      5: 'Other'
    };
    return labels[reason] || 'Unknown';
  }

  getConditionLabel(condition: number): string {
    const labels: { [key: number]: string } = {
      0: 'New',
      1: 'Good',
      2: 'Used',
      3: 'Damaged'
    };
    return labels[condition] || 'Unknown';
  }

  // ─── History Helper Methods ──────────────────────────────────

  getHistoryDotClass(h: PurchaseReturnHistory): string {
    const status = h.newStatus;
    const classes: { [key: number]: string } = {
      0: 'pending',
      1: 'approved',
      2: 'rejected',
      3: 'cancelled',
      4: 'completed'
    };
    return classes[status] || 'default';
  }

  getDefaultHistoryNote(h: PurchaseReturnHistory): string {
    const from = this.getStatusLabel(h.previousStatus);
    const to = this.getStatusLabel(h.newStatus);
    return `Status changed from ${from} to ${to}`;
  }

  // ─── Actions ─────────────────────────────────────────────────

  async updateStatus(status: number): Promise<void> {
    const statusLabels: { [key: number]: string } = {
      1: 'approve',
      2: 'reject',
      3: 'cancel'
    };
    const action = statusLabels[status];
    const ok = await this.confirmService.ask({
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} Return?`,
      message: `Are you sure you want to ${action} this purchase return?`,
      confirmText: action.charAt(0).toUpperCase() + action.slice(1),
      cancelText: 'Cancel',
      type: status === 1 ? 'info' : 'warning'
    });
    if (!ok) return;

    this.purchaseService.updateReturnStatus(this.returnData.purchaseReturnId, status).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success(`Return ${action}d successfully!`);
          this.loadReturn(this.returnData.purchaseReturnId);
        } else {
          this.toast.error(res?.message || 'Failed to update status.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to update status.')
    });
  }

  async processRefund(): Promise<void> {
    if (!this.refundAmount || this.refundAmount <= 0) {
      this.toast.warning('Please enter a valid refund amount.');
      return;
    }

    if (this.refundAmount > this.returnData.totalReturnAmount) {
      this.toast.warning(`Refund amount cannot exceed ৳${this.returnData.totalReturnAmount}.`);
      return;
    }

    const ok = await this.confirmService.ask({
      title: 'Process Refund?',
      message: `Confirm supplier refund of ৳${this.refundAmount} for ${this.returnData.returnNumber}?`,
      confirmText: 'Process Refund',
      cancelText: 'Cancel',
      type: 'success'
    });
    if (!ok) return;

    this.purchaseService.processReturnRefund(this.returnData.purchaseReturnId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success('Refund processed successfully!');
          this.loadReturn(this.returnData.purchaseReturnId);
        } else {
          this.toast.error(res?.message || 'Failed to process refund.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to process refund.')
    });
  }

  async deleteReturn(): Promise<void> {
    const ok = await this.confirmService.ask({
      title: 'Delete Purchase Return?',
      message: 'Are you sure you want to delete this return record?',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });
    if (!ok) return;

    this.purchaseService.deleteReturn(this.returnData.purchaseReturnId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success('Return deleted successfully.');
          this.router.navigate(['/purchase-return']);
        } else {
          this.toast.error(res?.message || 'Failed to delete return.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to delete return.')
    });
  }

  async restoreReturn(): Promise<void> {
    const ok = await this.confirmService.ask({
      title: 'Restore Purchase Return?',
      message: 'Restore this deleted purchase return record?',
      confirmText: 'Restore',
      cancelText: 'Cancel',
      type: 'info'
    });
    if (!ok) return;

    this.purchaseService.restoreReturn(this.returnData.purchaseReturnId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success('Return restored successfully.');
          this.loadReturn(this.returnData.purchaseReturnId);
        } else {
          this.toast.error(res?.message || 'Failed to restore return.');
        }
      },
      error: err => this.toast.error(err?.error?.message || err?.message || 'Failed to restore return.')
    });
  }

  goToPurchase(): void {
    if (this.returnData.purchaseId) {
      this.router.navigate(['/purchase', this.returnData.purchaseId]);
    }
  }

  goBack(): void {
    this.router.navigate(['/purchase-return']);
  }
}