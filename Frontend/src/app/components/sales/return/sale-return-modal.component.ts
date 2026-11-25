// src/app/components/sales/return/sale-return-modal.component.ts

import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Angular Material
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ToastService } from '../../../core/services/toast.service';
import { 
  RefundMethod, 
  ReturnStatus, 
  ReturnReason,
  ReturnType,
  ProductCondition,
  CreateSaleReturn,
  CreateSaleReturnDetail
} from '../../../models/sale.model';
import { SaleService, SaleReturnService } from '../../../core/services/sale-expense.service';

interface ReturnLine {
  productId: number;
  productName: string;
  unitPrice: number;
  soldQty: number;
  selected: boolean;
  returnQty: number;
}

@Component({
  selector: 'app-sale-return-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './sale-return-modal.component.html',
  styleUrls: ['./sale-return-modal.component.css']
})
export class SaleReturnModalComponent implements OnInit {

  loading = true;
  saving = false;
  invoiceNo = '';
  lines: ReturnLine[] = [];

  saleGrandTotal = 0;
  salePaidAmount = 0;

  refundMethod: RefundMethod = RefundMethod.Cash;
  reasonType: ReturnReason = ReturnReason.Other;
  reasonNote = '';
  
  // Enums for template
  RefundMethod = RefundMethod;
  ReturnStatus = ReturnStatus;
  ReturnReason = ReturnReason;
  ReturnType = ReturnType;
  ProductCondition = ProductCondition;

  reasonOptions = [
    { value: ReturnReason.Damaged, label: 'Damaged Product' },
    { value: ReturnReason.WrongItem, label: 'Wrong Item' },
    { value: ReturnReason.SizeIssue, label: 'Size Issue' },
    { value: ReturnReason.QualityIssue, label: 'Quality Issue' },
    { value: ReturnReason.LateDelivery, label: 'Late Delivery' },
    { value: ReturnReason.CustomerRequest, label: 'Customer Request' },
    { value: ReturnReason.Other, label: 'Other' }
  ];

  refundOptions = [
    { value: RefundMethod.Cash, label: 'Cash Refund' },
    { value: RefundMethod.Bkash, label: 'bKash' },
    { value: RefundMethod.Nagad, label: 'Nagad' },
    { value: RefundMethod.Rocket, label: 'Rocket' },
    { value: RefundMethod.BankTransfer, label: 'Bank Transfer' },
    { value: RefundMethod.StoreCredit, label: 'Store Credit' }
  ];

  constructor(
    public dialogRef: MatDialogRef<SaleReturnModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { saleId: number; invoiceNo: string },
    private saleService: SaleService,
    private saleReturnService: SaleReturnService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.invoiceNo = this.data.invoiceNo;
    this.loadSaleDetails();
  }

  loadSaleDetails(): void {
    this.saleService.getById(this.data.saleId).subscribe({
      next: (res: any) => {
        this.loading = false;
        const sale = res?.data;
        const items = sale?.items || sale?.saleDetails || [];

        this.saleGrandTotal = sale?.grandTotal ?? 0;
        this.salePaidAmount = sale?.paidAmount ?? 0;

        this.lines = items.map((it: any) => ({
          productId: it.productId,
          productName: it.productName || 'Unknown Product',
          unitPrice: it.unitPrice || 0,
          soldQty: it.quantity || 0,
          selected: false,
          returnQty: it.quantity || 0
        }));
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message || 'Failed to load sale details');
      }
    });
  }

  get selectedLines(): ReturnLine[] {
    return this.lines.filter(l => l.selected && l.returnQty > 0);
  }

  get totalRefund(): number {
    return this.selectedLines.reduce((sum, l) => sum + (l.returnQty * l.unitPrice), 0);
  }

  get newGrandTotal(): number {
    return Math.max(0, this.saleGrandTotal - this.totalRefund);
  }

  get cashToRefund(): number {
    return Math.max(0, this.salePaidAmount - this.newGrandTotal);
  }

  get newDueAmount(): number {
    return Math.max(0, this.newGrandTotal - Math.min(this.salePaidAmount, this.newGrandTotal));
  }

  clampQty(line: ReturnLine): void {
    if (line.returnQty > line.soldQty) line.returnQty = line.soldQty;
    if (line.returnQty < 0) line.returnQty = 0;
  }

  close(): void {
    this.dialogRef.close(false);
  }

  submit(): void {
    if (this.selectedLines.length === 0) {
      this.toast.error('Please select at least one product');
      return;
    }

    this.saving = true;
    
    const returnDetails: CreateSaleReturnDetail[] = this.selectedLines.map(l => ({
      productId: l.productId,
      returnQuantity: l.returnQty,
      returnAmount: l.returnQty * l.unitPrice,
      reason: this.reasonType,
      reasonNote: this.reasonNote || '',
      condition: ProductCondition.New
    }));

    const dto: CreateSaleReturn = {
      saleId: this.data.saleId,
      returnType: this.selectedLines.length === this.lines.length ? ReturnType.Full : ReturnType.Partial,
      reason: this.reasonType,
      reasonNote: this.reasonNote || '',
      customerNote: '',
      refundMethod: this.refundMethod,
      returnDetails: returnDetails
    };

    console.log('Sending DTO:', JSON.stringify(dto, null, 2));

    this.saleReturnService.create(dto).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res?.success) {
          const cashMsg = res.data?.cashRefundAmount > 0
            ? ` Customer needs ৳${res.data.cashRefundAmount.toFixed(2)} cash refund`
            : '';
          this.toast.success('Return completed successfully' + cashMsg);
          this.dialogRef.close(true);
        } else {
          this.toast.error(res?.message || 'Failed to process return');
        }
      },
      error: (err) => {
        this.saving = false;
        console.error('Return error:', err);
        
        let errorMsg = 'Failed to process return';
        if (err?.error?.errors) {
          const errors = err.error.errors;
          if (typeof errors === 'object') {
            errorMsg = Object.values(errors).flat().join(', ');
          } else {
            errorMsg = errors;
          }
        } else if (err?.error?.message) {
          errorMsg = err.error.message;
        } else if (err?.message) {
          errorMsg = err.message;
        }
        
        this.toast.error(errorMsg);
      }
    });
  }
}