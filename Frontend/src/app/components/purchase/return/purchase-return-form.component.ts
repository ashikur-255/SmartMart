// src/app/components/purchase/return/purchase-return-form.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';

import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PurchaseService } from '../../../core/services/purchase.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-purchase-return-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatAutocompleteModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatDividerModule,
    MatTooltipModule
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>assignment_return</mat-icon>
          </div>
          <div>
            <h2>New Purchase Return</h2>
            <p class="header-subtitle">Return purchased items to a supplier and adjust stock</p>
          </div>
        </div>
        <button mat-stroked-button class="btn-back" (click)="cancel()">
          <mat-icon>arrow_back</mat-icon> Back
        </button>
      </div>

      <div class="form-layout">
        <div class="form-left">
          <!-- Select Purchase -->
          <div class="section-card">
            <div class="section-title-row">
              <mat-icon>receipt_long</mat-icon>
              <h3>Select Purchase Order</h3>
            </div>

            <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
              <mat-label>Search &amp; Select Purchase Order *</mat-label>
              <mat-icon matPrefix>search</mat-icon>
              <input matInput
                     [(ngModel)]="purchaseSearch"
                     (ngModelChange)="onPurchaseSearchChange($event)"
                     [matAutocomplete]="purchaseAuto"
                     placeholder="Type PO #, supplier name, or amount...">
              <button mat-icon-button matSuffix
                      *ngIf="purchaseSearch"
                      type="button"
                      aria-label="Clear purchase order"
                      (click)="clearPurchaseSelection()">
                <mat-icon>close</mat-icon>
              </button>
              <mat-autocomplete #purchaseAuto="matAutocomplete"
                                [displayWith]="displayPurchase"
                                (optionSelected)="onPurchaseOptionSelected($event.option.value)">
                <mat-option *ngFor="let p of filteredPurchases" [value]="p">
                  <div class="ac-opt">
                    <div class="ac-main">
                      <span class="ac-title">{{ p.purchaseNo }} — {{ p.supplierName }}</span>
                      <span class="ac-sub">{{ p.purchaseDate | date:'dd MMM yyyy' }}</span>
                    </div>
                    <span class="ac-amt">৳{{ p.grandTotal | number:'1.0-0' }}</span>
                  </div>
                </mat-option>
                <mat-option *ngIf="!loading && filteredPurchases.length === 0" disabled>
                  No matching purchase orders found
                </mat-option>
              </mat-autocomplete>
            </mat-form-field>

            <div *ngIf="selectedPurchase" class="purchase-info">
              <div class="info-row">
                <span>Supplier</span>
                <strong>{{ selectedPurchase.supplierName }}</strong>
              </div>
              <div class="info-row">
                <span>Order Total</span>
                <strong>৳{{ selectedPurchase.grandTotal | number:'1.0-2' }}</strong>
              </div>
              <div class="info-row">
                <span>Order Date</span>
                <strong>{{ selectedPurchase.purchaseDate | date:'dd MMM yyyy' }}</strong>
              </div>
            </div>
          </div>

          <!-- Add Return Items -->
          <div class="section-card" *ngIf="selectedPurchase">
            <div class="section-title-row">
              <mat-icon>inventory_2</mat-icon>
              <h3>Add Return Items</h3>
            </div>

            <div class="add-item-grid">
              <mat-form-field appearance="outline" class="prod-field" subscriptSizing="dynamic">
                <mat-label>Product *</mat-label>
                <mat-select [(value)]="selectedProductId" (valueChange)="onProductChange()">
                  <mat-option [value]="0">-- Select Product --</mat-option>
                  <mat-option *ngFor="let p of purchaseProducts" [value]="p.productId">
                    {{ p.productName }} (Available: {{ getAvailableQty(p.productId) }})
                  </mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="qty-field" subscriptSizing="dynamic">
                <mat-label>Qty *</mat-label>
                <input matInput type="number" [(ngModel)]="returnQty" min="1">
              </mat-form-field>

              <mat-form-field appearance="outline" class="reason-field" subscriptSizing="dynamic">
                <mat-label>Reason</mat-label>
                <mat-select [(value)]="returnReason">
                  <mat-option [value]="0">Defective</mat-option>
                  <mat-option [value]="1">Damaged</mat-option>
                  <mat-option [value]="2">Wrong Item</mat-option>
                  <mat-option [value]="3">Quality Issue</mat-option>
                  <mat-option [value]="4">Expired</mat-option>
                  <mat-option [value]="5">Other</mat-option>
                </mat-select>
              </mat-form-field>

              <button mat-raised-button class="btn-add" (click)="addItem()" [disabled]="!selectedProductId || !returnQty">
                <mat-icon>add</mat-icon> Add
              </button>
            </div>
          </div>

          <!-- Return Cart -->
          <div class="section-card table-card" *ngIf="items.length > 0">
            <div class="cart-header">
              <span>Return Items ({{ items.length }})</span>
              <span class="cart-total">Total: ৳{{ totalAmount | number:'1.0-2' }}</span>
            </div>
            <div class="table-wrap">
              <table mat-table [dataSource]="items" class="modern-table">
                <ng-container matColumnDef="productName">
                  <th mat-header-cell *matHeaderCellDef>Product</th>
                  <td mat-cell *matCellDef="let item"><strong>{{ item.productName }}</strong></td>
                </ng-container>
                <ng-container matColumnDef="returnQuantity">
                  <th mat-header-cell *matHeaderCellDef>Qty</th>
                  <td mat-cell *matCellDef="let item">{{ item.returnQuantity }}</td>
                </ng-container>
                <ng-container matColumnDef="unitCost">
                  <th mat-header-cell *matHeaderCellDef>Unit Cost</th>
                  <td mat-cell *matCellDef="let item">৳{{ item.unitCost | number:'1.0-2' }}</td>
                </ng-container>
                <ng-container matColumnDef="returnAmount">
                  <th mat-header-cell *matHeaderCellDef>Return Amount</th>
                  <td mat-cell *matCellDef="let item"><strong>৳{{ item.returnAmount | number:'1.0-2' }}</strong></td>
                </ng-container>
                <ng-container matColumnDef="remove">
                  <th mat-header-cell *matHeaderCellDef></th>
                  <td mat-cell *matCellDef="let item; let i = index">
                    <button mat-icon-button class="btn-remove" (click)="removeItem(i)" matTooltip="Remove">
                      <mat-icon>delete_outline</mat-icon>
                    </button>
                  </td>
                </ng-container>
                <tr mat-header-row *matHeaderRowDef="cartColumns"></tr>
                <tr mat-row *matRowDef="let row; columns: cartColumns"></tr>
              </table>
            </div>
          </div>
        </div>

        <!-- Right: Summary -->
        <div class="form-right" *ngIf="items.length > 0">
          <div class="summary-card">
            <h3>Return Summary</h3>
            <mat-divider></mat-divider>

            <div class="summary-row">
              <span>Total Return Value</span>
              <span class="amount">৳{{ totalAmount | number:'1.0-2' }}</span>
            </div>

            <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
              <mat-label>Refund Method</mat-label>
              <mat-select [(value)]="refundMethod">
                <mat-option [value]="0">Cash</mat-option>
                <mat-option [value]="1">bKash</mat-option>
                <mat-option [value]="2">Nagad</mat-option>
                <mat-option [value]="3">Rocket</mat-option>
                <mat-option [value]="4">Bank Transfer</mat-option>
                <mat-option [value]="5">Store Credit</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
              <mat-label>Reason Note</mat-label>
              <textarea matInput rows="2" [(ngModel)]="reasonNote" placeholder="Additional notes..."></textarea>
            </mat-form-field>

            <button mat-raised-button class="btn-submit" (click)="save()" [disabled]="saving || items.length === 0">
              <mat-spinner *ngIf="saving" diameter="18"></mat-spinner>
              <mat-icon *ngIf="!saving">assignment_return</mat-icon>
              <span>{{ saving ? 'Submitting...' : 'Create Purchase Return' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; max-width: 1400px; margin: 0 auto; background: #f1f5f9; min-height: 100vh; }

    .page-header {
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;
      background: #ffffff; padding: 20px 24px; border-radius: 16px; margin-bottom: 22px;
      border: 1px solid #e2e8f0; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #d97706, #f59e0b); color: #ffffff;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 20px rgba(217, 119, 6, 0.25);
    }
    .header-icon mat-icon { font-size: 28px; width: 28px; height: 28px; }
    .page-header h2 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .header-subtitle { margin: 4px 0 0; font-size: 13.5px; color: #64748b; }
    .btn-back { height: 40px; border-radius: 10px !important; font-weight: 600 !important; }

    .form-layout { display: grid; grid-template-columns: minmax(0, 1.85fr) minmax(300px, 1fr); gap: 22px; align-items: start; }
    .form-left { display: flex; flex-direction: column; gap: 20px; }

    .section-card, .summary-card {
      background: #ffffff; padding: 20px 22px; border-radius: 16px;
      border: 1px solid #e2e8f0; box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }
    .section-title-row { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
    .section-title-row mat-icon { color: #d97706; }
    .section-title-row h3 { margin: 0; font-size: 16px; font-weight: 700; color: #0f172a; }
    .full-width { width: 100%; }

    .purchase-info {
      background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px 16px; border-radius: 10px;
      margin-top: 12px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;
    }
    .ac-opt { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; }
    .ac-main { display: flex; flex-direction: column; line-height: 1.3; min-width: 0; }
    .ac-title { font-weight: 600; font-size: 13.5px; color: inherit; }
    .ac-sub { font-size: 11.5px; color: #64748b; }
    .ac-amt { font-weight: 700; font-size: 13px; color: #d97706; flex-shrink: 0; }
    .info-row { display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: #64748b; }
    .info-row strong { color: #0f172a; font-size: 14px; }

    .add-item-grid { display: grid; grid-template-columns: 2fr 95px 1.3fr auto; gap: 12px; align-items: center; }
    .btn-add {
      height: 52px; padding: 0 20px !important; border-radius: 10px !important; font-weight: 600 !important;
      background: linear-gradient(135deg, #4f46e5, #6366f1) !important; color: #ffffff !important;
    }
    .btn-add ::ng-deep .mdc-button__label, .btn-add mat-icon,
    .btn-submit ::ng-deep .mdc-button__label, .btn-submit mat-icon { color: #ffffff !important; }

    .table-card { padding: 0; overflow: hidden; }
    .cart-header {
      padding: 16px 22px; border-bottom: 1px solid #f1f5f9;
      display: flex; justify-content: space-between; font-weight: 700; color: #0f172a;
    }
    .cart-total { color: #4f46e5; }
    .table-wrap { overflow-x: auto; }
    .modern-table { width: 100%; background: transparent; }
    .btn-remove { color: #dc2626 !important; }

    .summary-card { position: sticky; top: 20px; display: flex; flex-direction: column; gap: 14px; }
    .summary-card h3 { margin: 0; font-size: 17px; font-weight: 700; color: #0f172a; }
    .summary-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 14px; background: #fef3c7; color: #92400e; border-radius: 12px; font-weight: 700;
    }
    .summary-row .amount { font-size: 20px; color: #b45309; }
    .btn-submit {
      width: 100%; height: 44px; border-radius: 10px !important;
      background: linear-gradient(135deg, #4f46e5, #6366f1) !important; color: #ffffff !important; font-weight: 600;
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    }

    :host-context(.dark-mode) .page-wrapper { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .section-card,
    :host-context(.dark-mode) .summary-card {
      background: #1e293b !important; border-color: #334155 !important; color: #e2e8f0 !important;
    }
    :host-context(.dark-mode) .page-header h2,
    :host-context(.dark-mode) .section-title-row h3,
    :host-context(.dark-mode) .info-row strong,
    :host-context(.dark-mode) .cart-header,
    :host-context(.dark-mode) .summary-card h3 { color: #f8fafc !important; }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .info-row { color: #94a3b8 !important; }
    :host-context(.dark-mode) .purchase-info { background: #0f172a; border-color: #334155; }

    @media (max-width: 992px) {
      .form-layout { grid-template-columns: 1fr; }
      .summary-card { position: static; }
    }
    @media (max-width: 768px) {
      .add-item-grid, .purchase-info { grid-template-columns: 1fr; }
    }
  `]
})
export class PurchaseReturnFormComponent implements OnInit {
  purchases: any[] = [];
  purchaseSearch = '';
  selectedPurchaseId = 0;
  selectedPurchase: any = null;
  purchaseProducts: any[] = [];

  selectedProductId = 0;
  returnQty = 1;
  returnReason = 0;
  reasonNote = '';
  refundMethod = 0;

  items: any[] = [];
  cartColumns = ['productName', 'returnQuantity', 'unitCost', 'returnAmount', 'remove'];

  saving = false;
  loading = false;

  constructor(
    private purchaseService: PurchaseService,
    private toast: ToastService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.loadPurchases();
  }

  loadPurchases(): void {
    this.loading = true;
    this.purchaseService.getAll().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.purchases = (res.data || []).filter((p: any) => p.status !== 3);
          const preselectedId = Number(this.route.snapshot.queryParams['purchaseId'] || 0);
          if (preselectedId > 0 && this.purchases.some(p => p.purchaseId === preselectedId)) {
            this.selectedPurchaseId = preselectedId;
            this.onPurchaseSelect();
            this.purchaseSearch = this.displayPurchase(this.selectedPurchase);
          }
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load purchases.');
      }
    });
  }

  get filteredPurchases(): any[] {
    const q = (typeof this.purchaseSearch === 'string' ? this.purchaseSearch : this.displayPurchase(this.selectedPurchase))
      .trim()
      .toLowerCase();
    if (!q || (this.selectedPurchase && q === this.displayPurchase(this.selectedPurchase).toLowerCase())) {
      return this.purchases;
    }
    return this.purchases.filter(p =>
      (p.purchaseNo || '').toLowerCase().includes(q) ||
      (p.supplierName || '').toLowerCase().includes(q) ||
      String(p.grandTotal ?? '').includes(q)
    );
  }

  displayPurchase = (p: any): string => {
    if (!p) return '';
    if (typeof p === 'string') return p;
    return `${p.purchaseNo} — ${p.supplierName}`;
  };

  onPurchaseSearchChange(val: any): void {
    if (typeof val !== 'string') return;
    if (this.selectedPurchase && val.trim().toLowerCase() !== this.displayPurchase(this.selectedPurchase).toLowerCase()) {
      this.selectedPurchaseId = 0;
      this.onPurchaseSelect();
    }
  }

  onPurchaseOptionSelected(p: any): void {
    if (!p) return;
    this.selectedPurchaseId = p.purchaseId;
    this.purchaseSearch = this.displayPurchase(p);
    this.onPurchaseSelect();
  }

  clearPurchaseSelection(): void {
    this.purchaseSearch = '';
    this.selectedPurchaseId = 0;
    this.onPurchaseSelect();
  }

  onPurchaseSelect(): void {
    this.items = [];
    this.purchaseProducts = [];
    this.selectedProductId = 0;

    if (this.selectedPurchaseId) {
      this.selectedPurchase = this.purchases.find(p => p.purchaseId === this.selectedPurchaseId);
      if (this.selectedPurchase) {
        this.loadPurchaseProducts();
      }
    } else {
      this.selectedPurchase = null;
    }
  }

  loadPurchaseProducts(): void {
    this.purchaseService.getById(this.selectedPurchaseId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.purchaseProducts = res.data.items || [];
        }
      }
    });
  }

  getAvailableQty(productId: number): number {
    const item = this.purchaseProducts.find(p => p.productId === productId);
    if (!item) return 0;
    const returned = this.items.filter(i => i.productId === productId)
      .reduce((sum, i) => sum + i.returnQuantity, 0);
    return Math.max(0, item.quantity - returned);
  }

  onProductChange(): void {
    const product = this.purchaseProducts.find(p => p.productId === this.selectedProductId);
    if (product) this.returnQty = 1;
  }

  addItem(): void {
    const product = this.purchaseProducts.find(p => p.productId === this.selectedProductId);
    if (!product) return;

    const available = this.getAvailableQty(product.productId);
    if (this.returnQty <= 0) {
      this.toast.warning('Quantity must be greater than 0.');
      return;
    }
    if (this.returnQty > available) {
      this.toast.warning(`Only ${available} unit(s) available to return.`);
      return;
    }

    const existing = this.items.find(i => i.productId === product.productId);
    if (existing) {
      existing.returnQuantity += this.returnQty;
      existing.returnAmount = existing.returnQuantity * existing.unitCost;
    } else {
      const unitCost = product.unitCost || product.costPrice || 0;
      this.items = [
        ...this.items,
        {
          productId: product.productId,
          productName: product.productName,
          returnQuantity: this.returnQty,
          unitCost,
          returnAmount: this.returnQty * unitCost,
          reason: this.returnReason,
          reasonNote: this.reasonNote
        }
      ];
    }

    this.selectedProductId = 0;
    this.returnQty = 1;
    this.toast.success(`${product.productName} added to return.`);
  }

  removeItem(index: number): void {
    this.items = this.items.filter((_, i) => i !== index);
  }

  get totalAmount(): number {
    return this.items.reduce((sum, i) => sum + i.returnAmount, 0);
  }

  save(): void {
    if (!this.selectedPurchaseId || this.items.length === 0) {
      this.toast.warning('Select a purchase and add at least one item to return.');
      return;
    }

    this.saving = true;
    const dto = {
      purchaseId: this.selectedPurchaseId,
      returnType: 1,
      reason: this.returnReason,
      reasonNote: this.reasonNote,
      refundMethod: this.refundMethod,
      returnDetails: this.items.map(i => ({
        productId: i.productId,
        returnQuantity: i.returnQuantity,
        returnAmount: i.returnAmount,
        reason: i.reason || 0,
        reasonNote: i.reasonNote || '',
        condition: 0
      }))
    };

    this.purchaseService.createReturn(dto).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res?.success) {
          this.toast.success('Purchase return created successfully!');
          this.router.navigate(['/purchase-return']);
        } else {
          this.toast.error(res?.message || 'Failed to create return.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to create return.');
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/purchase-return']);
  }
}
