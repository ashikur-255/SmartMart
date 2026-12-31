// src/app/components/sales/list/customer-payment-modal.component.ts

import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { SaleService } from '../../../core/services/sale-expense.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-customer-payment-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  template: `
    <div class="modal-container">
      <div class="modal-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>payments</mat-icon>
          </div>
          <div>
            <h2>Collect Customer Due</h2>
            <p>{{ data.customerName }} <span *ngIf="data.invoiceNo">• #{{ data.invoiceNo }}</span></p>
          </div>
        </div>
        <button mat-icon-button (click)="close()" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-divider></mat-divider>

      <div class="modal-body">
        <div class="due-banner">
          <span class="due-label">Outstanding Due</span>
          <span class="due-value">৳{{ (data.dueAmount || 0) | number:'1.2-2' }}</span>
        </div>

        <div class="quick-amounts">
          <button type="button" mat-stroked-button class="preset-btn" (click)="setAmount(data.dueAmount)">
            Full Due (৳{{ (data.dueAmount || 0) | number:'1.0-0' }})
          </button>
          <button type="button" mat-stroked-button class="preset-btn" (click)="setAmount(Math.round((data.dueAmount || 0) / 2))">
            Half (৳{{ Math.round((data.dueAmount || 0) / 2) | number:'1.0-0' }})
          </button>
        </div>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
          <mat-label>Payment Amount (৳)</mat-label>
          <input matInput type="number" [(ngModel)]="amount" min="1" [max]="data.dueAmount">
        </mat-form-field>

        <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
          <mat-label>Payment Method</mat-label>
          <mat-select [(ngModel)]="paymentMethod">
            <mat-option *ngFor="let m of paymentMethods" [value]="m.value">
              {{ m.label }}
            </mat-option>
          </mat-select>
        </mat-form-field>
      </div>

      <mat-divider></mat-divider>

      <div class="modal-actions">
        <button mat-stroked-button class="btn-cancel" (click)="close()" [disabled]="submitting">Cancel</button>
        <button mat-flat-button class="btn-submit" (click)="submitPayment()" [disabled]="submitting">
          <mat-spinner *ngIf="submitting" diameter="18"></mat-spinner>
          <mat-icon *ngIf="!submitting">check_circle</mat-icon>
          <span>{{ submitting ? 'Processing...' : 'Record Payment' }}</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .modal-container {
      padding: 20px 24px;
      width: min(94vw, 460px);
      max-width: 100%;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 14px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .header-icon {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .header-left h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }
    .header-left p {
      margin: 2px 0 0;
      font-size: 13px;
      color: #64748b;
    }
    .modal-body {
      padding: 18px 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .due-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 10px;
    }
    .due-label {
      font-size: 13px;
      font-weight: 600;
      color: #991b1b;
    }
    .due-value {
      font-size: 18px;
      font-weight: 700;
      color: #dc2626;
    }
    .quick-amounts {
      display: flex;
      gap: 8px;
    }
    .preset-btn {
      flex: 1;
      border-radius: 8px !important;
      font-size: 12px !important;
      font-weight: 600 !important;
    }
    .full-width {
      width: 100%;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding-top: 14px;
    }
    .btn-cancel {
      border-radius: 8px !important;
      border-color: #cbd5e1 !important;
      color: #475569 !important;
    }
    .btn-submit {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important;
      color: #ffffff !important;
      border-radius: 8px !important;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    :host-context(.dark-mode) .modal-container {
      background: #1e293b;
      color: #f1f5f9;
    }
    :host-context(.dark-mode) .header-left h2 {
      color: #f8fafc;
    }
    :host-context(.dark-mode) .header-left p {
      color: #94a3b8;
    }
    :host-context(.dark-mode) .due-banner {
      background: rgba(239, 68, 68, 0.14);
      border-color: rgba(239, 68, 68, 0.35);
    }
    :host-context(.dark-mode) .due-label,
    :host-context(.dark-mode) .due-value {
      color: #fca5a5;
    }
    :host-context(.dark-mode) .btn-cancel,
    :host-context(.dark-mode) .preset-btn {
      border-color: #475569 !important;
      color: #e2e8f0 !important;
    }
    @media (max-width: 520px) {
      .modal-container { min-width: unset; max-width: 100%; }
    }
  `]
})
export class CustomerPaymentModalComponent {
  Math = Math;
  amount: number;
  paymentMethod = 1;
  submitting = false;

  paymentMethods = [
    { value: 1, label: 'Cash' },
    { value: 2, label: 'Card' },
    { value: 3, label: 'bKash' },
    { value: 4, label: 'Nagad' },
    { value: 5, label: 'Rocket' }
  ];

  constructor(
    public dialogRef: MatDialogRef<CustomerPaymentModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private saleService: SaleService,
    private toast: ToastService
  ) {
    this.amount = data?.dueAmount || 0;
  }

  setAmount(val: number): void {
    this.amount = Math.max(0, Math.min(val || 0, this.data?.dueAmount || 0));
  }

  submitPayment(): void {
    if (!this.amount || this.amount <= 0) {
      this.toast.warning('Please enter a valid payment amount.');
      return;
    }

    if (this.amount > (this.data?.dueAmount || 0)) {
      this.toast.warning(`Amount cannot exceed the due balance (৳${this.data.dueAmount}).`);
      return;
    }

    this.submitting = true;
    this.saleService.payCustomerDue({
      customerId: this.data.customerId,
      saleId: this.data.saleId,
      amount: this.amount,
      paymentMethod: this.paymentMethod
    }).subscribe({
      next: (res: any) => {
        this.submitting = false;
        if (res?.success) {
          this.toast.success(res.message || `Payment of ৳${this.amount} recorded successfully.`);
          this.dialogRef.close(true);
        } else {
          this.toast.error(res?.message || 'Failed to record payment.');
        }
      },
      error: (err) => {
        this.submitting = false;
        this.toast.error(err?.error?.message || 'Failed to record payment.');
      }
    });
  }

  close(): void {
    this.dialogRef.close();
  }
}
