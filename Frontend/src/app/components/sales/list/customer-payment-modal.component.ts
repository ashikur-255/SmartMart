import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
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
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDividerModule, MatProgressSpinnerModule
  ],
  template: `
<div class="modal-wrapper">
  <div class="modal-header">
    <h2>💰 Customer Due Payment</h2>
  </div>

  <mat-divider></mat-divider>

  <div class="modal-body">
    <div class="info-row"><span>Invoice No</span><strong>{{ data.sale.invoiceNo }}</strong></div>
    <div class="info-row"><span>Customer</span><strong>{{ data.sale.customerName }}</strong></div>
    <div class="info-row due"><span>Due</span><strong>৳{{ data.sale.dueAmount | number:'1.0-2' }}</strong></div>

    <mat-form-field appearance="outline" class="full-width">
      <mat-label>Payment Amount</mat-label>
      <input matInput type="number" [(ngModel)]="amount" min="0.01" [max]="data.sale.dueAmount" step="0.01">
      <span matPrefix>৳&nbsp;</span>
    </mat-form-field>

    <mat-form-field appearance="outline" class="full-width">
      <mat-label>Payment Method</mat-label>
      <mat-select [(value)]="paymentMethod">
        <mat-option *ngFor="let m of paymentMethods" [value]="m.value">
          {{ m.icon }} {{ m.label }}
        </mat-option>
      </mat-select>
    </mat-form-field>
  </div>

  <div class="modal-footer">
    <button mat-stroked-button (click)="cancel()" [disabled]="saving">
      <mat-icon>close</mat-icon> Cancel
    </button>
    <button mat-raised-button color="primary"
            [disabled]="!canSubmit() || saving"
            (click)="submit()">
      <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
      <mat-icon *ngIf="!saving">check_circle</mat-icon>
      {{ saving ? 'Saving...' : 'Collect' }}
    </button>
  </div>
</div>
  `,
  styles: [`
    .modal-wrapper { min-width: 360px; }
    .modal-header { padding: 16px 20px 12px; }
    .modal-header h2 { font-size: 18px; font-weight: 700; color: #1a237e; margin: 0; }
    .modal-body { padding: 14px 20px; display: flex; flex-direction: column; gap: 10px; }
    .info-row { display: flex; justify-content: space-between; font-size: 14px; color: #555; }
    .info-row.due strong { color: #c62828; font-size: 16px; }
    .full-width { width: 100%; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 12px 20px 16px; border-top: 1px solid #eee; }
    .modal-footer button { min-width: 120px; height: 42px; }
  `]
})
export class CustomerPaymentModalComponent {

  paymentMethods = [
    { value: 1, label: 'Cash',    icon: '💵' },
    { value: 2, label: 'Card',    icon: '💳' },
    { value: 3, label: 'bKash',   icon: '📱' },
    { value: 4, label: 'Nagad',   icon: '📲' },
    { value: 5, label: 'Rocket',  icon: '🚀' }
  ];

  amount = 0;
  paymentMethod = 1;
  saving = false;

  constructor(
    private saleSvc: SaleService,
    private toast: ToastService,
    public dialogRef: MatDialogRef<CustomerPaymentModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { sale: any }
  ) {
    this.amount = data.sale.dueAmount;
  }

  canSubmit(): boolean {
    return this.amount > 0 && this.amount <= this.data.sale.dueAmount;
  }

  submit(): void {
    if (!this.canSubmit()) return;

    this.saving = true;
    this.saleSvc.payCustomerDue({
      customerId: this.data.sale.customerId,
      saleId: this.data.sale.saleId,
      amount: this.amount,
      paymentMethod: this.paymentMethod
    }).subscribe({
      next: (r: any) => {
        this.saving = false;
        if (r.success) {
          this.toast.success('✅ Due payment collected!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(r.message);
        }
      },
      error: (err) => {
  this.saving = false;
  this.toast.error(err?.message || 'সমস্যা হয়েছে।');   // 👈 এখন আসল কারণ দেখাবে
}
    });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}