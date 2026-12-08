// src/app/components/sales/return/sale-return-modal.component.ts

import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ToastService } from '../../../core/services/toast.service';
import { ReturnReason } from '../../../models/sale.model';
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
    MatAutocompleteModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './sale-return-modal.component.html',
  styleUrls: ['./sale-return-modal.component.css']
})
export class SaleReturnModalComponent implements OnInit {
  loading = false;
  loadingSales = false;
  saving = false;

  selectedSaleId = 0;
  saleSearch = '';
  invoiceNo = '';
  availableSales: any[] = [];
  lines: ReturnLine[] = [];

  saleGrandTotal = 0;
  salePaidAmount = 0;
  saleDueAmount = 0;

  // Backend Enums.RefundMethod: 1 = Cash, 2 = Exchange
  refundMethod = 1;
  reasonType: ReturnReason = ReturnReason.Other;
  reasonNote = '';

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
    { value: 1, label: 'Cash Refund' },
    { value: 2, label: 'Product Exchange / Store Credit' }
  ];

  constructor(
    public dialogRef: MatDialogRef<SaleReturnModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { saleId?: number; invoiceNo?: string } | null,
    private saleService: SaleService,
    private saleReturnService: SaleReturnService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    if (this.data?.saleId) {
      this.selectedSaleId = this.data.saleId;
      this.invoiceNo = this.data.invoiceNo || '';
      this.loadSaleDetails(this.selectedSaleId);
    } else {
      this.loadAvailableSales();
    }
  }

  loadAvailableSales(): void {
    this.loadingSales = true;
    this.saleService.getAll().subscribe({
      next: (res: any) => {
        this.loadingSales = false;
        const sales = res?.success && Array.isArray(res.data) ? res.data : [];
        this.availableSales = sales.filter((s: any) => s.saleStatus !== 3);
      },
      error: () => {
        this.loadingSales = false;
        this.toast.error('Failed to load sales invoices.');
      }
    });
  }

  get filteredSales(): any[] {
    const selectedSale = this.availableSales.find(s => s.saleId === this.selectedSaleId);
    const q = (typeof this.saleSearch === 'string' ? this.saleSearch : this.displaySale(selectedSale))
      .trim()
      .toLowerCase();
    if (!q || (selectedSale && q === this.displaySale(selectedSale).toLowerCase())) {
      return this.availableSales;
    }
    return this.availableSales.filter(s =>
      (s.invoiceNo || '').toLowerCase().includes(q) ||
      (s.customerName || 'Walk-in Customer').toLowerCase().includes(q) ||
      String(s.grandTotal ?? '').includes(q)
    );
  }

  displaySale = (s: any): string => {
    if (!s) return '';
    if (typeof s === 'string') return s;
    return `#${s.invoiceNo} — ${s.customerName || 'Walk-in Customer'}`;
  };

  onSaleSearchChange(val: any): void {
    if (typeof val !== 'string') return;
    const selectedSale = this.availableSales.find(s => s.saleId === this.selectedSaleId);
    if (selectedSale && val.trim().toLowerCase() !== this.displaySale(selectedSale).toLowerCase()) {
      this.onSaleSelect(0);
    }
  }

  onSaleOptionSelected(s: any): void {
    if (!s) return;
    this.saleSearch = this.displaySale(s);
    this.onSaleSelect(s.saleId);
  }

  clearSaleSelection(): void {
    this.saleSearch = '';
    this.onSaleSelect(0);
  }

  onSaleSelect(saleId: number): void {
    this.selectedSaleId = saleId;
    const found = this.availableSales.find(s => s.saleId === saleId);
    this.invoiceNo = found?.invoiceNo || '';
    if (saleId) {
      this.loadSaleDetails(saleId);
    } else {
      this.lines = [];
    }
  }

  loadSaleDetails(saleId: number): void {
    this.loading = true;
    this.saleService.getById(saleId).subscribe({
      next: (res: any) => {
        this.loading = false;
        const sale = res?.data;
        if (!sale) {
          this.lines = [];
          this.toast.error(res?.message || 'Sale details not found.');
          return;
        }

        this.invoiceNo = sale.invoiceNo || this.invoiceNo || `#${saleId}`;
        this.saleGrandTotal = sale.grandTotal ?? 0;
        this.salePaidAmount = sale.paidAmount ?? (this.saleGrandTotal - (sale.dueAmount ?? 0));
        this.saleDueAmount = sale.dueAmount ?? 0;

        const items = sale.items || sale.saleDetails || [];
        this.lines = items.map((it: any) => ({
          productId: it.productId,
          productName: it.productName || `Product #${it.productId}`,
          unitPrice: it.unitPrice || 0,
          soldQty: it.quantity || 0,
          selected: items.length === 1,
          returnQty: it.quantity || 0
        }));
      },
      error: (err) => {
        this.loading = false;
        this.lines = [];
        this.toast.error(err?.error?.message || 'Failed to load sale details.');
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

  get dueDeduction(): number {
    return this.refundMethod === 1 ? Math.min(this.totalRefund, this.saleDueAmount) : 0;
  }

  get cashToRefund(): number {
    if (this.refundMethod !== 1) return 0;
    return Math.max(0, this.totalRefund - this.dueDeduction);
  }

  get newDueAmount(): number {
    return Math.max(0, this.saleDueAmount - this.dueDeduction);
  }

  stepQty(line: ReturnLine, delta: number): void {
    const next = (line.returnQty || 0) + delta;
    line.returnQty = Math.max(1, Math.min(line.soldQty, next));
    if (line.returnQty > 0) line.selected = true;
  }

  clampQty(line: ReturnLine): void {
    if (line.returnQty > line.soldQty) line.returnQty = line.soldQty;
    if (line.returnQty < 0) line.returnQty = 0;
  }

  close(): void {
    this.dialogRef.close(false);
  }

  submit(): void {
    if (!this.selectedSaleId) {
      this.toast.warning('Please select a sale invoice.');
      return;
    }

    if (this.selectedLines.length === 0) {
      this.toast.warning('Please select at least one product and quantity to return.');
      return;
    }

    this.saving = true;

    const reasonLabel = this.reasonOptions.find(o => o.value === this.reasonType)?.label || 'Other';
    const note = this.reasonNote.trim();
    const combinedReason = note ? `${reasonLabel}: ${note}` : reasonLabel;

    // Exact Backend CreateSaleReturnDto shape:
    // { saleId: int, refundMethod: 1|2, reason: string?, items: [{ productId: int, quantity: int }] }
    const payload = {
      saleId: this.selectedSaleId,
      refundMethod: this.refundMethod,
      reason: combinedReason,
      items: this.selectedLines.map(l => ({
        productId: l.productId,
        quantity: Number(l.returnQty)
      }))
    };

    this.saleReturnService.create(payload).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res?.success) {
          this.toast.success(res.message || `Return processed successfully for #${this.invoiceNo}.`);
          this.dialogRef.close(true);
        } else {
          this.toast.error(res?.message || 'Failed to process return.');
        }
      },
      error: (err) => {
        this.saving = false;
        let errorMsg = 'Failed to process return.';
        if (err?.error?.errors && typeof err.error.errors === 'object') {
          errorMsg = Object.values(err.error.errors).flat().join(', ');
        } else if (err?.error?.message) {
          errorMsg = err.error.message;
        } else if (err?.error?.title) {
          errorMsg = err.error.title;
        }
        this.toast.error(errorMsg);
      }
    });
  }
}
