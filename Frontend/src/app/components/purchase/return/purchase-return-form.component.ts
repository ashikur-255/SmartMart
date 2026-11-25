// src/app/components/purchase/purchase-return-form.component.ts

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
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { ProductService } from '../../../core/services/product.service';
import { PurchaseService } from '../../../core/services/purchase.service';
import { ToastService } from '../../../core/services/toast.service';


@Component({
  selector: 'app-purchase-return-form',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatTableModule, MatProgressSpinnerModule, MatDividerModule,
    MatChipsModule
  ],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <h2><mat-icon>assignment_return</mat-icon> New Purchase Return</h2>
        <div class="header-actions">
          <button mat-stroked-button (click)="cancel()">
            <mat-icon>close</mat-icon> Cancel
          </button>
        </div>
      </div>

      <div class="form-layout">
        <!-- Left: Select Purchase & Add Items -->
        <div class="form-left">
          <!-- Select Purchase -->
          <div class="section-card">
            <h3>📋 Select Purchase</h3>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Purchase</mat-label>
              <mat-select [(value)]="selectedPurchaseId" (selectionChange)="onPurchaseSelect()">
                <mat-option [value]="0">-- Select Purchase --</mat-option>
                <mat-option *ngFor="let p of purchases" [value]="p.purchaseId">
                  {{ p.purchaseNo }} - {{ p.supplierName }} (৳{{ p.grandTotal }})
                </mat-option>
              </mat-select>
            </mat-form-field>

            <div *ngIf="selectedPurchase" class="purchase-info">
              <div class="info-row">
                <span>Supplier:</span>
                <strong>{{ selectedPurchase.supplierName }}</strong>
              </div>
              <div class="info-row">
                <span>Total:</span>
                <strong>৳{{ selectedPurchase.grandTotal }}</strong>
              </div>
              <div class="info-row">
                <span>Date:</span>
                <strong>{{ selectedPurchase.purchaseDate | date:'dd/MM/yyyy' }}</strong>
              </div>
            </div>
          </div>

          <!-- Add Items -->
          <div class="section-card" *ngIf="selectedPurchase">
            <h3>📦 Add Return Items</h3>
            <div class="add-item-grid">
              <mat-form-field appearance="outline" class="prod-field">
                <mat-label>Product</mat-label>
                <mat-select [(value)]="selectedProductId" (valueChange)="onProductChange()">
                  <mat-option [value]="0">-- Select --</mat-option>
                  <mat-option *ngFor="let p of purchaseProducts" [value]="p.productId">
                    {{ p.productName }} (Available: {{ getAvailableQty(p.productId) }})
                  </mat-option>
                </mat-select>
              </mat-form-field>

              <mat-form-field appearance="outline" class="qty-field">
                <mat-label>Qty</mat-label>
                <input matInput type="number" [(ngModel)]="returnQty" min="1">
              </mat-form-field>

              <mat-form-field appearance="outline" class="reason-field">
                <mat-label>Reason</mat-label>
                <mat-select [(value)]="returnReason">
                  <mat-option value="0">Defective</mat-option>
                  <mat-option value="1">Damaged</mat-option>
                  <mat-option value="2">Wrong Item</mat-option>
                  <mat-option value="3">Quality Issue</mat-option>
                  <mat-option value="4">Expired</mat-option>
                  <mat-option value="5">Other</mat-option>
                </mat-select>
              </mat-form-field>

              <button mat-raised-button class="btn-add" (click)="addItem()" [disabled]="!selectedProductId || !returnQty">
                <mat-icon>add</mat-icon> Add
              </button>
            </div>
          </div>

          <!-- Cart -->
          <div class="section-card" *ngIf="items.length > 0">
            <div class="cart-header">
              <span>🛒 Return Items ({{ items.length }})</span>
              <span class="cart-total">Total: ৳{{ totalAmount | number:'1.0-2' }}</span>
            </div>
            <mat-table [dataSource]="items">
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
                <mat-cell *matCellDef="let item">৳{{ item.unitCost }}</mat-cell>
              </ng-container>
              <ng-container matColumnDef="returnAmount">
                <mat-header-cell *matHeaderCellDef>Amount</mat-header-cell>
                <mat-cell *matCellDef="let item">৳{{ item.returnAmount | number:'1.0-2' }}</mat-cell>
              </ng-container>
              <ng-container matColumnDef="remove">
                <mat-header-cell *matHeaderCellDef></mat-header-cell>
                <mat-cell *matCellDef="let item; let i = index">
                  <button mat-icon-button color="warn" (click)="removeItem(i)">
                    <mat-icon>delete</mat-icon>
                  </button>
                </mat-cell>
              </ng-container>
              <mat-header-row *matHeaderRowDef="cartColumns"></mat-header-row>
              <mat-row *matRowDef="let row; columns: cartColumns"></mat-row>
            </mat-table>
          </div>
        </div>

        <!-- Right: Summary -->
        <div class="form-right" *ngIf="items.length > 0">
          <div class="summary-card">
            <h3>💰 Return Summary</h3>
            <mat-divider></mat-divider>
            
            <div class="summary-row">
              <span>Total Return Amount</span>
              <span class="amount">৳{{ totalAmount | number:'1.0-2' }}</span>
            </div>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Refund Method</mat-label>
              <mat-select [(value)]="refundMethod">
                <mat-option value="0">Cash</mat-option>
                <mat-option value="1">Bkash</mat-option>
                <mat-option value="2">Nagad</mat-option>
                <mat-option value="3">Rocket</mat-option>
                <mat-option value="4">Bank Transfer</mat-option>
                <mat-option value="5">Store Credit</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Reason Note</mat-label>
              <textarea matInput rows="2" [(ngModel)]="reasonNote" placeholder="Additional notes..."></textarea>
            </mat-form-field>

            <button mat-raised-button class="btn-submit" 
                    (click)="save()" [disabled]="saving || items.length === 0">
              <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
              <span *ngIf="!saving">Create Return</span>
              <span *ngIf="saving">Saving...</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .page-wrapper { padding: 24px; background: #f0f4f8; min-height: 100vh; }
    .page-header { display: flex; justify-content: space-between; align-items: center; background: white; padding: 16px 24px; border-radius: 12px; margin-bottom: 20px; }
    .page-header h2 { display: flex; align-items: center; gap: 10px; margin: 0; }

    .form-layout { display: grid; grid-template-columns: 2fr 1fr; gap: 20px; }
    .form-left { display: flex; flex-direction: column; gap: 20px; }
    .form-right { }

    .section-card { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
    .section-card h3 { margin: 0 0 16px; font-size: 16px; }

    .full-width { width: 100%; }

    .purchase-info { background: #f8fafc; padding: 12px 16px; border-radius: 8px; margin-top: 8px; }
    .info-row { display: flex; justify-content: space-between; padding: 4px 0; }

    .add-item-grid { display: grid; grid-template-columns: 2fr 1fr 1.5fr auto; gap: 12px; align-items: center; }
    .prod-field { grid-column: 1; }
    .qty-field { grid-column: 2; }
    .reason-field { grid-column: 3; }
    .btn-add { grid-column: 4; height: 56px; }

    .cart-header { display: flex; justify-content: space-between; margin-bottom: 12px; font-weight: 600; }
    .cart-total { color: #2563eb; }

    .summary-card { background: white; padding: 20px; border-radius: 12px; position: sticky; top: 20px; }
    .summary-card h3 { margin: 0 0 16px; }
    .summary-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 16px; }
    .summary-row .amount { font-weight: 700; color: #2563eb; font-size: 20px; }

    .btn-submit { width: 100%; padding: 12px; background: #2563eb !important; color: white !important; font-weight: 600; }

    @media (max-width: 992px) {
      .form-layout { grid-template-columns: 1fr; }
      .summary-card { position: static; }
    }

    @media (max-width: 768px) {
      .add-item-grid { grid-template-columns: 1fr; }
      .prod-field, .qty-field, .reason-field, .btn-add { grid-column: 1; }
    }
  `]
})
export class PurchaseReturnFormComponent implements OnInit {
  purchases: any[] = [];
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
    private productService: ProductService,
    private toast: ToastService,
    private router: Router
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
          this.purchases = res.data || [];
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load purchases');
      }
    });
  }

  onPurchaseSelect(): void {
    if (this.selectedPurchaseId) {
      this.selectedPurchase = this.purchases.find(p => p.purchaseId === this.selectedPurchaseId);
      if (this.selectedPurchase) {
        this.loadPurchaseProducts();
      }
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
    return item.quantity - returned;
  }

  onProductChange(): void {
    const product = this.purchaseProducts.find(p => p.productId === this.selectedProductId);
    if (product) {
      this.returnQty = 1;
    }
  }

  addItem(): void {
    const product = this.purchaseProducts.find(p => p.productId === this.selectedProductId);
    if (!product) return;

    const available = this.getAvailableQty(product.productId);
    if (this.returnQty > available) {
      this.toast.warning(`Only ${available} units available to return`);
      return;
    }

    const existing = this.items.find(i => i.productId === product.productId);
    if (existing) {
      existing.returnQuantity += this.returnQty;
      existing.returnAmount = existing.returnQuantity * existing.unitCost;
    } else {
      this.items.push({
        productId: product.productId,
        productName: product.productName,
        returnQuantity: this.returnQty,
        unitCost: product.unitCost || product.costPrice || 0,
        returnAmount: this.returnQty * (product.unitCost || product.costPrice || 0),
        reason: this.returnReason,
        reasonNote: this.reasonNote
      });
    }

    this.selectedProductId = 0;
    this.returnQty = 1;
    this.toast.success(`${product.productName} added to return`);
  }

  removeItem(index: number): void {
    this.items.splice(index, 1);
  }

  get totalAmount(): number {
    return this.items.reduce((sum, i) => sum + i.returnAmount, 0);
  }

  save(): void {
    if (this.items.length === 0) {
      this.toast.warning('Add at least one item to return');
      return;
    }

    this.saving = true;
    const dto = {
      purchaseId: this.selectedPurchaseId,
      returnType: 1, // Partial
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
          this.toast.error(res?.message || 'Failed to create return');
        }
      },
      error: () => {
        this.saving = false;
        this.toast.error('Failed to create return');
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/purchase-return']);
  }
}