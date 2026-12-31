// src/app/components/sales/return/refund-modal.component.ts

import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';  // ✅ Add this import
import { ToastService } from '../../../core/services/toast.service';
import { RefundMethod, ProcessRefundDto } from '../../../models/sale.model';
import { SaleReturnService } from '../../../core/services/sale-expense.service';

@Component({
  selector: 'app-refund-modal',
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
    MatProgressSpinnerModule,
    MatDividerModule,  // ✅ Add to imports
  ],
  template: `
    <div class="refund-modal">
      <div class="modal-header">
        <h2><mat-icon>payments</mat-icon> Process Refund</h2>
        <button mat-icon-button (click)="close()" [disabled]="processing">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-dialog-content>
        <div class="return-info">
          <div class="info-row">
            <span class="label">Return #:</span>
            <span class="value">{{ data.returnNumber }}</span>
          </div>
          <div class="info-row">
            <span class="label">Customer:</span>
            <span class="value">{{ data.customerName }}</span>
          </div>
          <div class="info-row">
            <span class="label">Return Amount:</span>
            <span class="value amount">৳{{ data.totalReturnAmount | number:'1.0-2' }}</span>
          </div>
        </div>

        <mat-divider></mat-divider>  <!-- ✅ Now works -->

        <div class="form-container">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Refund Amount</mat-label>
            <input matInput type="number" [(ngModel)]="refundAmount" 
                   [max]="data.totalReturnAmount" min="0.01" step="0.01"
                   placeholder="Enter refund amount">
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Refund Method</mat-label>
            <mat-select [(ngModel)]="refundMethod">
              <mat-option *ngFor="let option of refundOptions" [value]="option.value">
                {{ option.label }}
              </mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Transaction ID (Optional)</mat-label>
            <input matInput [(ngModel)]="transactionId" placeholder="Enter transaction reference">
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Refund Note (Optional)</mat-label>
            <textarea matInput rows="2" [(ngModel)]="refundNote" placeholder="Enter any additional notes"></textarea>
          </mat-form-field>
        </div>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-stroked-button (click)="close()" [disabled]="processing">Cancel</button>
        <button mat-raised-button color="primary" (click)="processRefund()" [disabled]="!canProcess() || processing">
          <mat-spinner *ngIf="processing" diameter="20"></mat-spinner>
          <mat-icon *ngIf="!processing">payments</mat-icon>
          {{ processing ? 'Processing...' : 'Process Refund' }}
        </button>
      </mat-dialog-actions>
    </div>
  `,
  styles: [`
    .refund-modal { width: min(94vw, 440px); max-width: 100%; }
    .modal-header { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; }
    .modal-header h2 { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 20px; }
    .return-info { padding: 16px 20px; }
    .info-row { display: flex; justify-content: space-between; padding: 6px 0; }
    .info-row .label { color: #94a3b8; }
    .info-row .value { font-weight: 500; }
    .info-row .amount { font-weight: 700; color: #1a237e; }
    .form-container { padding: 16px 20px; }
    .full-width { width: 100%; margin-bottom: 12px; }
    .mat-mdc-dialog-actions { padding: 16px 20px; gap: 10px; }
    :host-context(.dark-mode) .refund-modal { background: #1e293b; color: #f1f5f9; }
    :host-context(.dark-mode) .modal-header h2,
    :host-context(.dark-mode) .info-row .value { color: #f8fafc; }
    :host-context(.dark-mode) .info-row .amount { color: #93c5fd; }
  `]
})
export class RefundModalComponent {
  refundAmount: number = 0;
  refundMethod: RefundMethod = RefundMethod.Cash;
  transactionId: string = '';
  refundNote: string = '';
  processing = false;
  RefundMethod = RefundMethod;

  refundOptions = [
    { value: RefundMethod.Cash, label: 'Cash Refund' },
    { value: RefundMethod.Bkash, label: 'Exchange / bKash' },
    { value: RefundMethod.Nagad, label: 'Nagad' },
    { value: RefundMethod.Rocket, label: 'Rocket' },
    { value: RefundMethod.BankTransfer, label: 'Bank Transfer' },
    { value: RefundMethod.StoreCredit, label: 'Store Credit' }
  ];

  constructor(
    public dialogRef: MatDialogRef<RefundModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any,
    private saleReturnService: SaleReturnService,
    private toast: ToastService
  ) {
    this.refundAmount = data.totalReturnAmount;
  }

  canProcess(): boolean {
    return this.refundAmount > 0 && this.refundAmount <= this.data.totalReturnAmount;
  }

  processRefund(): void {
    if (!this.canProcess()) {
      this.toast.warning('Please enter a valid refund amount');
      return;
    }

    this.processing = true;
    const dto: ProcessRefundDto = {
      saleReturnId: this.data.saleReturnId,
      refundAmount: this.refundAmount,
      refundMethod: this.refundMethod,
      refundTransactionId: this.transactionId || `REF-${Date.now()}`,
      refundNote: this.refundNote || 'Refund processed',
      updateCustomerDue: true
    };

    this.saleReturnService.processRefund(dto).subscribe({
      next: (res: any) => {
        this.processing = false;
        if (res?.success) {
          this.toast.success(res.data?.message || 'Refund processed successfully!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(res?.message || 'Failed to process refund');
        }
      },
      error: (err) => {
        this.processing = false;
        this.toast.error(err?.error?.message || 'Failed to process refund');
      }
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }
}