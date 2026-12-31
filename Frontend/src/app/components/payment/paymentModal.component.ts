// payment-modal.component.ts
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

interface PaymentLine {
  paymentMethod: number;
  amount: number;
  transactionRef?: string;
  label: string;
}

@Component({
  selector: 'app-payment-modal',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDividerModule
  ],
  template: `
    <div class="modal-container">

      <!-- ─── Header ──────────────────────────────────────────── -->
      <div class="modal-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>payments</mat-icon>
          </div>
          <div>
            <h2>Payment</h2>
            <p class="header-subtitle">Complete your payment</p>
          </div>
        </div>
        <div class="header-right">
          <span class="total-label">Total Due</span>
          <span class="total-amount">৳{{ data.grandTotal | number:'1.0-2' }}</span>
        </div>
        <button mat-icon-button class="btn-close" (click)="cancel()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- ─── Body ────────────────────────────────────────────── -->
      <div class="modal-body">

        <!-- Quick Payment Buttons -->
        <div class="quick-pay-section">
          <span class="quick-pay-label">Quick Method</span>
          <div class="quick-pay-btns">
            <button *ngFor="let m of paymentMethods"
                    mat-stroked-button
                    [class.selected]="isMethodSelected(m.value)"
                    (click)="selectMethod(m.value)">
              {{ m.icon }} {{ m.label }}
            </button>
          </div>
        </div>

        <mat-divider class="section-divider"></mat-divider>

        <!-- Payment Lines -->
        <div class="payment-lines">
          <div *ngFor="let line of payments; let i = index" class="payment-line">

            <mat-form-field appearance="outline" class="method-field">
              <mat-label>Method</mat-label>
              <mat-select [(value)]="line.paymentMethod" (valueChange)="updateLabel(line)">
                <mat-option *ngFor="let m of paymentMethods" [value]="m.value">
                  {{ m.icon }} {{ m.label }}
                </mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="amount-field">
              <mat-label>Amount</mat-label>
              <input matInput type="number" [(ngModel)]="line.amount"
                     (ngModelChange)="onAmountChange()" min="0" step="0.01">
              <span matPrefix>৳&nbsp;</span>
            </mat-form-field>

            <mat-form-field appearance="outline" class="ref-field"
                            *ngIf="line.paymentMethod !== 1">
              <mat-label>Transaction ID</mat-label>
              <input matInput [(ngModel)]="line.transactionRef" placeholder="Optional">
            </mat-form-field>

            <button mat-icon-button class="btn-remove-line"
                    *ngIf="payments.length > 1"
                    (click)="removeLine(i)"
                    matTooltip="Remove payment line">
              <mat-icon>remove_circle</mat-icon>
            </button>

          </div>
        </div>

        <!-- Add Split Payment -->
        <button mat-button class="add-split-btn" (click)="addLine()">
          <mat-icon>add</mat-icon> Add Split Payment
        </button>

        <mat-divider class="section-divider"></mat-divider>

        <!-- Payment Summary -->
        <div class="payment-summary">
          <div class="ps-row">
            <span>Grand Total</span>
            <span>৳{{ data.grandTotal | number:'1.0-2' }}</span>
          </div>
          <div class="ps-row">
            <span>Paid</span>
            <span class="paid-amount">৳{{ totalPaid | number:'1.0-2' }}</span>
          </div>
          <div class="ps-row" *ngIf="change > 0">
            <span>Change</span>
            <span class="change-amount">৳{{ change | number:'1.0-2' }}</span>
          </div>
          <div class="ps-row due-row" *ngIf="due > 0">
            <span>Due</span>
            <span class="due-amount">৳{{ due | number:'1.0-2' }}</span>
          </div>
        </div>

        <!-- Due Warning -->
        <div class="due-warning" *ngIf="due > 0 && !data.selectedCustomer">
          <mat-icon>warning</mat-icon>
          <span>Customer required if due is kept.</span>
        </div>

      </div>

      <!-- ─── Footer ───────────────────────────────────────────── -->
      <div class="modal-footer">
        <button mat-stroked-button class="btn-cancel" (click)="cancel()">
          <mat-icon>close</mat-icon> Cancel
        </button>
        <button mat-raised-button class="btn-confirm"
                [disabled]="!canSubmit()"
                (click)="confirm()">
          <mat-icon>check_circle</mat-icon>
          Complete Sale
        </button>
      </div>

    </div>
  `,
  styles: [`
    /* ─── Container ──────────────────────────────────────────── */
    .modal-container {
      padding: 0;
      width: min(94vw, 500px);
      max-width: 100%;
    }

    /* ─── Header ─────────────────────────────────────────────── */
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 20px 24px 16px;
      flex-wrap: wrap;
      gap: 12px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .header-icon {
      width: 44px;
      height: 44px;
      background: linear-gradient(135deg, #1a237e, #283593);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-icon mat-icon {
      color: white;
      font-size: 24px;
      width: 24px;
      height: 24px;
    }

    .header-left h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: #0f172a;
    }

    .header-subtitle {
      margin: 2px 0 0 0;
      font-size: 12px;
      color: #94a3b8;
    }

    .header-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      margin-left: auto;
      padding-right: 8px;
    }

    .total-label {
      font-size: 11px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .total-amount {
      font-size: 20px;
      font-weight: 700;
      color: #1a237e;
    }

    .btn-close {
      color: #94a3b8;
      align-self: flex-start;
    }

    .btn-close:hover {
      color: #e53935;
      background: #fef2f2;
    }

    /* ─── Body ────────────────────────────────────────────────── */
    .modal-body {
      padding: 16px 24px 20px;
    }

    /* Quick Payment */
    .quick-pay-section {
      margin-bottom: 12px;
    }

    .quick-pay-label {
      display: block;
      font-size: 12px;
      color: #94a3b8;
      margin-bottom: 8px;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .quick-pay-btns {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .quick-pay-btns button {
      font-size: 12px;
      padding: 4px 14px;
      border-radius: 20px !important;
      border-color: #e2e8f0;
      color: #64748b;
      transition: all 0.2s;
    }

    .quick-pay-btns button:hover {
      border-color: #1a237e;
      color: #1a237e;
    }

    .quick-pay-btns button.selected {
      background: #e8eaf6 !important;
      border-color: #1a237e !important;
      color: #1a237e !important;
      font-weight: 600;
    }

    .section-divider {
      margin: 12px 0;
    }

    /* Payment Lines */
    .payment-lines {
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: 200px;
      overflow-y: auto;
    }

    .payment-line {
      display: flex;
      gap: 8px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .method-field {
      flex: 1.2;
      min-width: 120px;
    }

    .amount-field {
      flex: 1;
      min-width: 100px;
    }

    .ref-field {
      flex: 1.2;
      min-width: 120px;
    }

    .btn-remove-line {
      color: #94a3b8;
      margin-top: 4px;
    }

    .btn-remove-line:hover {
      color: #e53935;
    }

    .add-split-btn {
      width: 100%;
      border: 1px dashed #e2e8f0;
      border-radius: 8px;
      padding: 8px;
      color: #1a237e;
      font-weight: 500;
      margin-top: 4px;
    }

    .add-split-btn:hover {
      background: #f8fafc;
      border-color: #1a237e;
    }

    /* Payment Summary */
    .payment-summary {
      background: #f8fafc;
      border-radius: 8px;
      padding: 12px 16px;
      margin: 4px 0;
    }

    .ps-row {
      display: flex;
      justify-content: space-between;
      font-size: 14px;
      padding: 3px 0;
      color: #0f172a;
    }

    .ps-row:last-child {
      margin-bottom: 0;
    }

    .paid-amount {
      color: #2e7d32;
      font-weight: 700;
      font-size: 15px;
    }

    .change-amount {
      color: #1565c0;
      font-weight: 700;
      font-size: 15px;
    }

    .due-amount {
      color: #e53935;
      font-weight: 700;
      font-size: 15px;
    }

    .due-row {
      padding-top: 6px;
      border-top: 1px dashed #e2e8f0;
      margin-top: 2px;
    }

    /* Due Warning */
    .due-warning {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #fef2f2;
      padding: 8px 14px;
      border-radius: 6px;
      margin-top: 10px;
      font-size: 13px;
      color: #e53935;
    }

    .due-warning mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    /* ─── Footer ───────────────────────────────────────────────── */
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 14px 24px 20px;
      border-top: 1px solid #e2e8f0;
    }

    .btn-cancel {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
    }

    .btn-cancel:hover {
      background: #f1f5f9 !important;
    }

    .btn-confirm {
      background: #1a237e !important;
      color: white !important;
      border-radius: 8px;
      padding: 0 24px;
      height: 42px;
      font-weight: 500;
      min-width: 140px;
    }

    .btn-confirm:hover {
      background: #0d1445 !important;
    }

    .btn-confirm mat-icon {
      margin-right: 6px;
    }

    .btn-confirm:disabled {
      opacity: 0.6;
    }

    /* ─── Scrollbar ──────────────────────────────────────────── */
    .payment-lines::-webkit-scrollbar {
      width: 4px;
    }

    .payment-lines::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }

    /* ─── Responsive ──────────────────────────────────────────── */
    @media (max-width: 600px) {
      .modal-container {
        min-width: unset;
        max-width: 100%;
      }

      .modal-header {
        flex-direction: column;
        align-items: stretch;
        gap: 8px;
      }

      .header-right {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        margin-left: 0;
        padding-right: 0;
      }

      .total-amount {
        font-size: 18px;
      }

      .btn-close {
        align-self: flex-end;
        position: absolute;
        top: 12px;
        right: 12px;
      }

      .modal-body {
        padding: 12px 16px 16px;
      }

      .payment-line {
        flex-direction: column;
        align-items: stretch;
      }

      .method-field,
      .amount-field,
      .ref-field {
        flex: unset;
        width: 100%;
        min-width: unset;
      }

      .btn-remove-line {
        align-self: flex-end;
      }

      .modal-footer {
        flex-direction: column-reverse;
      }

      .modal-footer button {
        width: 100%;
        justify-content: center;
      }

      .quick-pay-btns button {
        font-size: 11px;
        padding: 3px 10px;
      }

      .payment-summary {
        padding: 10px 12px;
      }

      .ps-row {
        font-size: 13px;
      }
    }

    @media (max-width: 400px) {
      .quick-pay-btns {
        gap: 4px;
      }

      .quick-pay-btns button {
        font-size: 10px;
        padding: 2px 8px;
      }

      .total-amount {
        font-size: 16px;
      }
    }

    :host-context(.dark-mode) .modal-container {
      background: #1e293b;
      color: #f1f5f9;
    }
    :host-context(.dark-mode) .modal-header h2,
    :host-context(.dark-mode) .section-title {
      color: #f8fafc;
    }
    :host-context(.dark-mode) .total-amount {
      color: #93c5fd;
    }
    :host-context(.dark-mode) .quick-pay-btns button {
      border-color: #475569;
      color: #cbd5e1;
    }
    :host-context(.dark-mode) .quick-pay-btns button.selected {
      background: rgba(37, 99, 235, 0.25) !important;
      border-color: #60a5fa !important;
      color: #93c5fd !important;
    }
    :host-context(.dark-mode) .btn-cancel {
      border-color: #475569 !important;
      color: #cbd5e1 !important;
    }
  `]
})
export class PaymentModalComponent {

  paymentMethods = [
    { value: 1, label: 'Cash',    icon: '💵' },
    { value: 2, label: 'Card',    icon: '💳' },
    { value: 3, label: 'bKash',   icon: '📱' },
    { value: 4, label: 'Nagad',   icon: '📲' },
    { value: 5, label: 'Rocket',  icon: '🚀' },
    { value: 6, label: 'Due',     icon: '📋' }
  ];

  payments: PaymentLine[] = [];

  constructor(
    public dialogRef: MatDialogRef<PaymentModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    // Default: Full amount in Cash
    this.payments = [{
      paymentMethod: 1,
      amount: data.grandTotal || 0,
      label: 'Cash'
    }];
  }

  get totalPaid(): number {
    return this.payments.reduce((s, p) => s + (p.amount || 0), 0);
  }

  get change(): number {
    const c = this.totalPaid - this.data.grandTotal;
    return c > 0 ? c : 0;
  }

  get due(): number {
    const d = this.data.grandTotal - this.totalPaid;
    return d > 0 ? d : 0;
  }

  isMethodSelected(method: number): boolean {
    return this.payments.some(p => p.paymentMethod === method);
  }

  selectMethod(method: number): void {
    this.payments = [{
      paymentMethod: method,
      amount: this.data.grandTotal,
      label: this.paymentMethods.find(m => m.value === method)?.label || ''
    }];
  }

  addLine(): void {
    const remaining = this.data.grandTotal - this.totalPaid;
    this.payments.push({
      paymentMethod: 1,
      amount: remaining > 0 ? remaining : 0,
      label: 'Cash'
    });
  }

  removeLine(i: number): void {
    this.payments.splice(i, 1);
  }

  updateLabel(line: PaymentLine): void {
    line.label = this.paymentMethods.find(m => m.value === line.paymentMethod)?.label || '';
  }

  onAmountChange(): void {
    // Auto-update totals
  }

  canSubmit(): boolean {
    if (this.payments.some(p => !p.amount || p.amount <= 0)) return false;
    if (this.due > 0 && !this.data.selectedCustomer) return false;
    return true;
  }

  confirm(): void {
    this.dialogRef.close({
      success: true,
      payments: this.payments.map(p => ({
        paymentMethod: p.paymentMethod,
        amount: p.amount,
        transactionRef: p.transactionRef
      })),
      customerId: this.data.selectedCustomer?.customerId
    });
  }

  cancel(): void {
    this.dialogRef.close(null);
  }
}