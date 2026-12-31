import { Component, Inject, ViewChild, ElementRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { 
  MAT_DIALOG_DATA, 
  MatDialogRef, 
  MatDialogModule 
} from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PurchaseService } from '../../../core/services/purchase.service';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-supplier-payment-modal',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDividerModule, MatProgressSpinnerModule, MatTooltipModule
  ],
  template: `
<div class="modal-container">
  
  <!-- Header - Fixed -->
  <div class="modal-header">
    <div class="header-content">
      <div class="header-icon">
        <mat-icon>payments</mat-icon>
      </div>
      <div class="header-text">
        <h2>Supplier Due Payment</h2>
        <p>Complete the payment for purchase #{{ purchaseNo }}</p>
      </div>
    </div>
    <button mat-icon-button class="close-btn" (click)="cancel()" matTooltip="Close">
      <mat-icon>close</mat-icon>
    </button>
  </div>

  <mat-divider></mat-divider>

  <!-- Body - Scrollable -->
  <div class="modal-body-scroll">
    <div class="modal-body">

      <!-- Purchase Info -->
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">📋 Purchase #</span>
          <span class="info-value">{{ purchaseNo }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">🏢 Supplier</span>
          <span class="info-value">{{ supplierName }}</span>
        </div>
        <div class="info-item" *ngIf="supplierId">
          <span class="info-label">🆔 Supplier ID</span>
          <span class="info-value">{{ supplierId }}</span>
        </div>
        <div class="info-item due-item">
          <span class="info-label">💰 Due Amount</span>
          <span class="info-value due-amount">{{ formattedDue }}</span>
        </div>
      </div>

      <mat-divider></mat-divider>

      <!-- Quick Amount Buttons -->
      <div class="quick-amount-section">
        <label class="section-label">Quick Amount</label>
        <div class="quick-amount-btns">
          <button mat-stroked-button 
                  class="quick-btn full-btn"
                  (click)="setFullAmount()"
                  [class.active]="isFullPayment">
            <mat-icon>check_circle</mat-icon>
            Full Payment
          </button>
          <button mat-stroked-button 
                  class="quick-btn half-btn"
                  (click)="setHalfAmount()">
            <mat-icon>remove</mat-icon>
            Half Payment
          </button>
          <button mat-stroked-button 
                  class="quick-btn custom-btn"
                  (click)="focusAmountInput()">
            <mat-icon>edit</mat-icon>
            Custom
          </button>
        </div>
      </div>

      <!-- Payment Amount -->
      <mat-form-field appearance="outline" class="full-width amount-field">
        <mat-label>💰 Payment Amount</mat-label>
        <input matInput 
               #amountInput
               id="amountInput"
               type="number" 
               [(ngModel)]="amount" 
               min="0.01" 
               [max]="dueAmount"
               step="0.01"
               placeholder="Enter amount...">
        <span matPrefix>৳&nbsp;</span>
        <span matSuffix class="amount-suffix">
          / {{ formattedDue }}
        </span>
        <mat-hint *ngIf="amount > 0">
          Remaining: ৳{{ remainingAmount | number:'1.0-2' }}
        </mat-hint>
        <mat-error *ngIf="amount > dueAmount">
          Amount cannot exceed due amount
        </mat-error>
      </mat-form-field>

      <!-- Payment Method -->
      <mat-form-field appearance="outline" class="full-width method-field">
        <mat-label>💳 Payment Method</mat-label>
        <mat-select [(value)]="paymentMethod">
          <mat-option *ngFor="let m of paymentMethods" [value]="m.value">
            <div class="method-option">
              <span class="method-icon">{{ m.icon }}</span>
              <span class="method-label">{{ m.label }}</span>
              <span class="method-badge" [style.background]="m.color"></span>
            </div>
          </mat-option>
        </mat-select>
      </mat-form-field>

      <!-- Payment Summary -->
      <div class="payment-summary" *ngIf="amount > 0">
        <div class="summary-row">
          <span>Due Amount</span>
          <span class="summary-value">{{ formattedDue }}</span>
        </div>
        <div class="summary-row">
          <span>Paying Now</span>
          <span class="summary-value paying-amount">- ৳{{ amount | number:'1.0-2' }}</span>
        </div>
        <div class="summary-divider"></div>
        <div class="summary-row total-row">
          <span>Remaining Due</span>
          <span class="summary-value remaining-amount" 
                [class.zero]="remainingAmount === 0">
            ৳{{ remainingAmount | number:'1.0-2' }}
          </span>
        </div>
        <div class="payment-status" *ngIf="isFullPayment">
          <mat-icon>check_circle</mat-icon>
          <span>🎉 Full payment will be completed</span>
        </div>
      </div>

    </div>
  </div>

  <!-- Footer - Fixed -->
  <div class="modal-footer">
    <div class="footer-left">
      <span class="payment-method-label">
        {{ selectedMethodLabel }}
      </span>
    </div>
    <div class="footer-right">
      <button mat-stroked-button 
              class="cancel-btn" 
              (click)="cancel()" 
              [disabled]="saving">
        <mat-icon>close</mat-icon>
        Cancel
      </button>
      <button mat-raised-button 
              class="submit-btn"
              [disabled]="!canSubmit()" 
              (click)="submit()"
              [class.loading]="saving">
        <mat-spinner *ngIf="saving" diameter="20" class="spinner"></mat-spinner>
        <ng-container *ngIf="!saving">
          <mat-icon>payment</mat-icon>
          Pay Now
        </ng-container>
        <ng-container *ngIf="saving">
          Processing...
        </ng-container>
      </button>
    </div>
  </div>

</div>
  `,
  styles: [`
    .modal-container {
      width: min(94vw, 460px);
      max-width: 100%;
      max-height: 90vh;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
      display: flex;
      flex-direction: column;
    }

    /* ─── Header - Fixed ─── */
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 20px 24px 16px;
      background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%);
      border-bottom: 1px solid #f1f5f9;
      flex-shrink: 0;
    }

    .header-content {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .header-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25);
    }

    .header-icon mat-icon {
      color: white;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-text h2 {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.3px;
    }

    .header-text p {
      margin: 2px 0 0;
      font-size: 0.8rem;
      color: #64748b;
      font-weight: 500;
    }

    .close-btn {
      color: #94a3b8 !important;
      transition: all 0.2s ease !important;
    }

    .close-btn:hover {
      color: #0f172a !important;
      background: #f1f5f9 !important;
      transform: rotate(90deg);
    }

    /* ─── Body - Scrollable ─── */
    .modal-body-scroll {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 4px 0;
    }

    /* Custom scrollbar styling */
    .modal-body-scroll::-webkit-scrollbar {
      width: 6px;
    }

    .modal-body-scroll::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 10px;
    }

    .modal-body-scroll::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 10px;
    }

    .modal-body-scroll::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }

    /* Firefox scrollbar */
    .modal-body-scroll {
      scrollbar-width: thin;
      scrollbar-color: #cbd5e1 #f1f5f9;
    }

    .modal-body {
      padding: 20px 24px 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      padding: 12px 16px;
      background: #f8fafc;
      border-radius: 12px;
      border: 1px solid #e8edf2;
    }

    .info-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .info-item.due-item {
      grid-column: 1 / -1;
      background: #fef2f2;
      padding: 8px 12px;
      border-radius: 8px;
      margin-top: 4px;
    }

    .info-label {
      font-size: 0.65rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #94a3b8;
    }

    .info-value {
      font-size: 0.9rem;
      font-weight: 600;
      color: #0f172a;
    }

    .due-amount {
      font-size: 1.1rem;
      color: #dc2626;
      font-weight: 700;
    }

    .quick-amount-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .section-label {
      font-size: 0.7rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #94a3b8;
    }

    .quick-amount-btns {
      display: flex;
      gap: 8px;
    }

    .quick-btn {
      flex: 1;
      font-size: 0.75rem !important;
      font-weight: 600 !important;
      padding: 6px 12px !important;
      border-radius: 8px !important;
      border-color: #e2e8f0 !important;
      color: #475569 !important;
      transition: all 0.3s ease !important;
    }

    .quick-btn mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
      margin-right: 4px;
    }

    .quick-btn:hover {
      background: #f1f5f9 !important;
      border-color: #94a3b8 !important;
      transform: translateY(-1px);
    }

    .full-btn.active {
      background: #ecfdf5 !important;
      border-color: #16a34a !important;
      color: #16a34a !important;
    }

    .full-btn.active mat-icon {
      color: #16a34a;
    }

    .half-btn:hover {
      border-color: #f59e0b !important;
      color: #f59e0b !important;
    }

    .custom-btn:hover {
      border-color: #2563eb !important;
      color: #2563eb !important;
    }

    .full-width {
      width: 100%;
    }

    .amount-field {
      margin-top: 4px;
    }

    .amount-suffix {
      font-size: 0.75rem;
      color: #94a3b8;
      font-weight: 500;
    }

    .method-option {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .method-icon {
      font-size: 1.1rem;
    }

    .method-label {
      font-weight: 500;
      color: #0f172a;
    }

    .method-badge {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      margin-left: auto;
    }

    .payment-summary {
      background: #f8fafc;
      border-radius: 12px;
      padding: 16px;
      border: 1px solid #e8edf2;
      animation: slideDown 0.3s ease;
    }

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 0.85rem;
      color: #475569;
    }

    .summary-value {
      font-weight: 600;
      color: #0f172a;
    }

    .paying-amount {
      color: #2563eb;
    }

    .summary-divider {
      height: 1px;
      background: #e2e8f0;
      margin: 6px 0;
    }

    .total-row {
      font-weight: 700;
      font-size: 0.95rem;
    }

    .remaining-amount {
      color: #dc2626;
      font-weight: 700;
    }

    .remaining-amount.zero {
      color: #16a34a;
    }

    .payment-status {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 8px;
      padding: 8px 12px;
      background: #ecfdf5;
      border-radius: 8px;
      color: #16a34a;
      font-weight: 600;
      font-size: 0.8rem;
    }

    .payment-status mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #16a34a;
    }

    /* ─── Footer - Fixed ─── */
    .modal-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 24px 20px;
      border-top: 1px solid #f1f5f9;
      background: #fafbfc;
      flex-shrink: 0;
    }

    .footer-left {
      display: flex;
      align-items: center;
    }

    .payment-method-label {
      font-size: 0.75rem;
      color: #94a3b8;
      font-weight: 500;
      padding: 4px 12px;
      background: white;
      border-radius: 20px;
      border: 1px solid #e8edf2;
    }

    .footer-right {
      display: flex;
      gap: 10px;
    }

    .cancel-btn {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
      border-radius: 40px !important;
      padding: 0 20px !important;
      height: 40px !important;
      font-weight: 600 !important;
    }

    .cancel-btn:hover {
      background: #f1f5f9 !important;
      border-color: #94a3b8 !important;
    }

    .submit-btn {
      background: linear-gradient(135deg, #4f46e5, #7c3aed) !important;
      color: white !important;
      border-radius: 40px !important;
      padding: 0 28px !important;
      height: 40px !important;
      font-weight: 600 !important;
      font-size: 0.9rem !important;
      box-shadow: 0 4px 16px rgba(79, 70, 229, 0.3) !important;
      transition: all 0.3s ease !important;
      min-width: 130px;
    }

    .submit-btn:hover:not(:disabled) {
      transform: translateY(-2px) !important;
      box-shadow: 0 8px 24px rgba(79, 70, 229, 0.4) !important;
    }

    .submit-btn:disabled {
      opacity: 0.5 !important;
      cursor: not-allowed !important;
    }

    .submit-btn.loading {
      background: #4f46e5 !important;
      box-shadow: none !important;
    }

    .submit-btn mat-icon {
      margin-right: 6px;
    }

    .spinner {
      display: inline-block;
    }

    /* ─── Responsive ─── */
    @media (max-width: 600px) {
      .modal-container {
        min-width: auto;
        max-width: 100%;
        max-height: 100vh;
        border-radius: 12px;
      }
      
      .modal-header {
        padding: 16px 16px 12px;
      }
      
      .header-text h2 {
        font-size: 1.1rem;
      }
      
      .modal-body {
        padding: 16px;
      }
      
      .info-grid {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      
      .info-item.due-item {
        grid-column: 1;
      }
      
      .quick-amount-btns {
        flex-wrap: wrap;
      }
      
      .quick-btn {
        flex: 1 1 calc(50% - 4px);
        min-width: 80px;
      }
      
      .modal-footer {
        flex-direction: column;
        gap: 12px;
        align-items: stretch;
        padding: 12px 16px 16px;
      }
      
      .footer-left {
        justify-content: center;
      }
      
      .footer-right {
        flex-direction: column;
      }
      
      .cancel-btn,
      .submit-btn {
        width: 100%;
      }
    }

    /* ─── Material Overrides ─── */
    ::ng-deep .mat-mdc-select-panel {
      background: #ffffff !important;
      border-radius: 12px !important;
      box-shadow: 0 8px 30px rgba(0, 0, 0, 0.12) !important;
    }

    ::ng-deep .mat-mdc-option {
      background: transparent !important;
    }

    ::ng-deep .mat-mdc-option:hover {
      background: #f1f5f9 !important;
    }

    ::ng-deep .mat-mdc-option.mat-selected {
      background: #eff6ff !important;
      color: #4f46e5 !important;
    }

    ::ng-deep .mat-mdc-form-field {
      font-size: 0.85rem !important;
    }

    ::ng-deep .mat-mdc-form-field-wrapper {
      padding-bottom: 0 !important;
    }

    ::ng-deep .mat-mdc-text-field-wrapper {
      background: white !important;
      border-radius: 10px !important;
    }

    ::ng-deep .mdc-text-field--outlined {
      --mdc-outlined-text-field-container-shape: 10px !important;
    }

    ::ng-deep .mat-mdc-dialog-container {
      padding: 0 !important;
      border-radius: 16px !important;
    }

    :host-context(.dark-mode) .modal-container {
      background: #1e293b !important;
      color: #f1f5f9;
    }
    :host-context(.dark-mode) .modal-header h2,
    :host-context(.dark-mode) .info-value,
    :host-context(.dark-mode) .section-label {
      color: #f8fafc !important;
    }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .info-label {
      color: #94a3b8 !important;
    }
    :host-context(.dark-mode) .purchase-info-card,
    :host-context(.dark-mode) .method-card,
    :host-context(.dark-mode) .history-preview,
    :host-context(.dark-mode) ::ng-deep .mat-mdc-text-field-wrapper {
      background: #0f172a !important;
      border-color: #334155 !important;
      color: #e2e8f0 !important;
    }
    :host-context(.dark-mode) ::ng-deep .mat-mdc-select-panel {
      background: #1e293b !important;
    }
    :host-context(.dark-mode) .modal-footer {
      background: #0f172a !important;
      border-top-color: #334155;
    }
  `]
})
export class SupplierPaymentModalComponent implements OnInit {

  @ViewChild('amountInput') amountInput!: ElementRef;

  paymentMethods = [
    { value: 1, label: 'Cash',    icon: '💵', color: '#16a34a' },
    { value: 2, label: 'Card',    icon: '💳', color: '#2563eb' },
    { value: 3, label: 'bKash',   icon: '📱', color: '#e11d48' },
    { value: 4, label: 'Nagad',   icon: '📲', color: '#f59e0b' },
    { value: 5, label: 'Rocket',  icon: '🚀', color: '#7c3aed' }
  ];

  amount = 0;
  paymentMethod = 1;
  saving = false;
  maxAmount = 0;
  supplierId: number | null = null;
  purchaseId: number | null = null;

  constructor(
    private purchaseSvc: PurchaseService,
    private masterService: MasterService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    public dialogRef: MatDialogRef<SupplierPaymentModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { purchase: any }
  ) {
    this.amount = data.purchase.dueAmount || 0;
    this.maxAmount = data.purchase.dueAmount || 0;
    this.purchaseId = data.purchase.purchaseId || data.purchase.id || null;
    console.log('🔍 Purchase data received:', data.purchase);
  }

  ngOnInit(): void {
    this.findSupplierId();
  }

  private findSupplierId(): void {
    if (this.data.purchase.supplierId) {
      this.supplierId = this.data.purchase.supplierId;
      console.log('✅ Supplier ID found in purchase data:', this.supplierId);
      return;
    }

    const supplierName = this.data.purchase.supplierName;
    if (supplierName) {
      this.masterService.getSuppliers().subscribe({
        next: (response) => {
          if (response.success && response.data) {
            const supplier = response.data.find(
              s => s.supplierName.toLowerCase() === supplierName.toLowerCase()
            );
            if (supplier) {
              this.supplierId = supplier.supplierId;
              console.log('✅ Supplier ID found by name:', this.supplierId);
            } else {
              console.warn('⚠️ Supplier not found in list');
              this.toast.warning('Supplier not found. Please refresh and try again.');
            }
          }
        },
        error: (error) => {
          console.error('❌ Error fetching suppliers:', error);
          this.toast.error('Could not fetch supplier list');
        }
      });
    } else {
      console.warn('⚠️ No supplier name found in purchase data');
      this.toast.warning('Supplier information missing');
    }
  }

  get dueAmount(): number {
    return this.data.purchase.dueAmount || 0;
  }

  get purchaseNo(): string {
    return this.data.purchase.purchaseNo || 'N/A';
  }

  get supplierName(): string {
    return this.data.purchase.supplierName || 'Unknown Supplier';
  }

  get formattedDue(): string {
    return `৳${this.dueAmount.toFixed(2)}`;
  }

  get selectedMethodLabel(): string {
    const method = this.paymentMethods.find(m => m.value === this.paymentMethod);
    return method ? `${method.icon} ${method.label}` : 'Select Method';
  }

  get remainingAmount(): number {
    return this.dueAmount - this.amount;
  }

  get isFullPayment(): boolean {
    return this.amount === this.dueAmount && this.dueAmount > 0;
  }

  canSubmit(): boolean {
    return this.amount > 0 && 
           this.amount <= this.dueAmount && 
           !this.saving && 
           this.supplierId !== null;
  }

  setFullAmount(): void {
    this.amount = this.dueAmount;
  }

  setHalfAmount(): void {
    this.amount = Math.round((this.dueAmount / 2) * 100) / 100;
  }

  focusAmountInput(): void {
    this.amount = 0;
    setTimeout(() => {
      if (this.amountInput) {
        this.amountInput.nativeElement.focus();
      }
    }, 100);
  }

  submit(): void {
    if (!this.canSubmit()) {
      if (!this.supplierId) {
        this.toast.warning('Supplier ID not found. Please close and try again.');
      } else {
        this.toast.warning('Please enter a valid payment amount');
      }
      return;
    }

    this.saving = true;

    const payload: any = {
      supplierId: this.supplierId,
      amount: this.amount,
      paymentMethod: this.paymentMethod
    };

    if (this.purchaseId) {
      payload.purchaseId = this.purchaseId;
    }

    console.log('📤 Sending payment with correct payload:', payload);

    this.purchaseSvc.paySupplierDue(payload).subscribe({
      next: (response) => {
        this.saving = false;
        console.log('✅ Payment response:', response);
        
        if (response.success) {
          this.toast.success('✅ Due payment completed successfully!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(response.message || 'Payment failed. Please try again.');
        }
      },
      error: (error) => {
        this.saving = false;
        console.error('❌ Payment error:', error);
        
        let errorMessage = 'Payment failed. Please try again.';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.status === 400) {
          errorMessage = 'Invalid payment data. Please check the amount.';
        } else if (error.status === 404) {
          errorMessage = 'API endpoint not found.';
        } else if (error.status === 500) {
          errorMessage = 'Server error. Please try again later.';
        }
        this.toast.error(errorMessage);
      }
    });
  }

  async cancel(): Promise<void> {
    if (this.amount > 0 && this.amount < this.dueAmount) {
      const ok = await this.confirmService.ask({
        title: 'Discard Payment?',
        message: 'Are you sure you want to close? The payment will not be saved.',
        confirmText: 'Discard',
        cancelText: 'Keep Editing',
        type: 'warning'
      });
      if (ok) this.dialogRef.close(false);
    } else {
      this.dialogRef.close(false);
    }
  }
}