// product-form.component.ts
import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ProductService } from '../../../core/services/product.service';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-product-form',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatCheckboxModule,
    MatDividerModule, MatProgressSpinnerModule
  ],
  template: `
    <div class="modal-container">

      <!-- ─── Header ──────────────────────────────────────────── -->
      <div class="modal-header">
        <div class="header-left">
          <div class="header-icon" [class.edit]="isEdit">
            <mat-icon>{{ isEdit ? 'edit' : 'add' }}</mat-icon>
          </div>
          <div>
            <h2>{{ isEdit ? 'Edit Product' : 'Add New Product' }}</h2>
            <p class="header-subtitle">{{ isEdit ? 'Update product details' : 'Create a new product' }}</p>
          </div>
        </div>
        <button mat-icon-button class="btn-close" (click)="close()">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- ─── Form ────────────────────────────────────────────── -->
      <mat-dialog-content class="modal-body">
        <form [formGroup]="form" (ngSubmit)="save()">

          <!-- ═══ SECTION 1: Basic Information ═══ -->
          <div class="form-section">
            <div class="section-header">
              <span class="section-icon">📋</span>
              <span class="section-title">Basic Information</span>
              <span class="section-badge">Required</span>
            </div>

            <!-- Product Name -->
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Product Name *</mat-label>
              <input matInput formControlName="productName" placeholder="e.g. iPhone 15 Pro Max">
              <mat-error *ngIf="form.get('productName')?.hasError('required')">Required</mat-error>
            </mat-form-field>

            <!-- Category + Brand -->
            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Category *</mat-label>
                <mat-select formControlName="categoryId">
                  <mat-option *ngFor="let c of categories" [value]="c.categoryId">
                    {{ c.categoryName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('categoryId')?.hasError('required')">Required</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Brand *</mat-label>
                <mat-select formControlName="brandId">
                  <mat-option *ngFor="let b of brands" [value]="b.brandId">
                    {{ b.brandName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('brandId')?.hasError('required')">Required</mat-error>
              </mat-form-field>
            </div>

            <!-- UOM + Supplier -->
            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Unit (UOM) *</mat-label>
                <mat-select formControlName="uomId">
                  <mat-option *ngFor="let u of uoms" [value]="u.uomId">
                    {{ u.uomName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('uomId')?.hasError('required')">Required</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Supplier *</mat-label>
                <mat-select formControlName="supplierId">
                  <mat-option *ngFor="let s of suppliers" [value]="s.supplierId">
                    {{ s.supplierName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('supplierId')?.hasError('required')">Required</mat-error>
              </mat-form-field>
            </div>

            <!-- Barcode + SKU -->
            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Barcode</mat-label>
                <input matInput formControlName="barcode" placeholder="Leave blank to auto-generate">
                <mat-icon matSuffix>qr_code</mat-icon>
                <mat-hint>Auto-generated if empty</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>SKU (Internal Code)</mat-label>
                <input matInput formControlName="sku" placeholder="e.g. PH-001">
                <mat-hint>Optional reference code</mat-hint>
              </mat-form-field>
            </div>

            <!-- Image URL -->
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>🖼️ Product Image URL</mat-label>
              <input matInput formControlName="imageUrl" placeholder="https://example.com/product-image.jpg">
              <mat-icon matSuffix>image</mat-icon>
              <mat-hint>Paste a direct image URL</mat-hint>
            </mat-form-field>

            <!-- Image Preview -->
            <div *ngIf="form.get('imageUrl')?.value" class="image-preview">
              <img [src]="form.get('imageUrl')?.value" alt="Product preview">
              <span class="preview-label">🖼️ Image Preview</span>
            </div>
          </div>

          <mat-divider class="section-divider"></mat-divider>

          <!-- ═══ SECTION 2: Pricing & Profit ═══ -->
          <div class="form-section">
            <div class="section-header">
              <span class="section-icon">💰</span>
              <span class="section-title">Pricing & Profit</span>
              <span class="section-badge profit-badge" *ngIf="profit > 0">
                Profit: ৳{{ profit }} ({{ profitPercent }}%)
              </span>
            </div>

            <!-- Pricing Guide -->
            <div class="pricing-guide">
              <span class="guide-item cost">🟢 Cost Price</span>
              <span class="guide-arrow"> ≤ </span>
              <span class="guide-item wholesale">🟡 Wholesale</span>
              <span class="guide-arrow"> ≤ </span>
              <span class="guide-item sell">🔵 Selling Price</span>
              <span class="guide-arrow"> ≤ </span>
              <span class="guide-item mrp">🔴 MRP</span>
            </div>
            <small class="guide-hint">Tip: Selling Price should be between Cost Price and MRP for profit.</small>

            <!-- Cost + Wholesale -->
            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Cost Price (Purchase) *</mat-label>
                <input matInput type="number" formControlName="costPrice" min="0" step="0.01">
                <span matPrefix>৳&nbsp;</span>
                <mat-error *ngIf="form.get('costPrice')?.hasError('required')">Required</mat-error>
                <mat-hint>What you paid to supplier</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Wholesale Price (Bulk)</mat-label>
                <input matInput type="number" formControlName="wholesalePrice" min="0" step="0.01">
                <span matPrefix>৳&nbsp;</span>
                <mat-hint>Price for bulk/business buyers</mat-hint>
              </mat-form-field>
            </div>

            <!-- Selling + MRP -->
            <div class="form-row">
              <mat-form-field appearance="outline" class="highlight-field">
                <mat-label>Selling Price (Retail) *</mat-label>
                <input matInput type="number" formControlName="sellingPrice" min="0.01" step="0.01">
                <span matPrefix>৳&nbsp;</span>
                <mat-error *ngIf="form.get('sellingPrice')?.hasError('required')">Required</mat-error>
                <mat-hint>Your main selling price to customers</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>MRP (Max Retail Price)</mat-label>
                <input matInput type="number" formControlName="mrp" min="0" step="0.01">
                <span matPrefix>৳&nbsp;</span>
                <mat-hint>Printed on the product package</mat-hint>
              </mat-form-field>
            </div>

            <!-- Live Profit Indicator -->
            <div class="profit-card" *ngIf="form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0">
              <div class="profit-left">
                <span class="profit-label">💹 Your Profit per Unit</span>
                <span class="profit-amount">৳ {{ profit }}</span>
              </div>
              <div class="profit-right">
                <span class="profit-label">Margin</span>
                <span class="profit-percent">{{ profitPercent }}%</span>
              </div>
            </div>
          </div>

          <mat-divider class="section-divider"></mat-divider>

          <!-- ═══ SECTION 3: Stock & Settings ═══ -->
          <div class="form-section">
            <div class="section-header">
              <span class="section-icon">📦</span>
              <span class="section-title">Stock & Settings</span>
            </div>

            <div class="form-row">
              <mat-form-field appearance="outline">
                <mat-label>Current Stock Quantity</mat-label>
                <input matInput type="number" formControlName="currentStockQty" min="0">
                <mat-hint>How many do you have right now?</mat-hint>
                <mat-error *ngIf="form.get('currentStockQty')?.hasError('min')">Cannot be negative</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline">
                <mat-label>Reorder Level (Alert)</mat-label>
                <input matInput type="number" formControlName="reorderLevel" min="0">
                <mat-hint>Get alert when stock goes below this</mat-hint>
              </mat-form-field>
            </div>

            <div class="checkbox-row">
              <mat-checkbox formControlName="hasExpiry" color="primary">
                ⏳ Has Expiry Date
              </mat-checkbox>
              <mat-checkbox formControlName="isActive" color="primary" *ngIf="isEdit">
                ✅ Active (visible in POS)
              </mat-checkbox>
            </div>
          </div>

        </form>
      </mat-dialog-content>

      <!-- ─── Footer ───────────────────────────────────────────── -->
      <div class="modal-footer">
        <button mat-stroked-button class="btn-cancel" (click)="close()" [disabled]="saving" type="button">
          Cancel
        </button>
        <button mat-raised-button class="btn-save" 
                (click)="save()" 
                [disabled]="saving || form.invalid" 
                type="button">
          <mat-spinner *ngIf="saving" diameter="18" class="btn-spinner"></mat-spinner>
          <mat-icon *ngIf="!saving">save</mat-icon>
          {{ saving ? 'Saving...' : 'Save Product' }}
        </button>
      </div>

    </div>
  `,
  styles: [`
    .modal-container {
      padding: 0;
      min-width: 500px;
      max-width: 580px;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      padding: 20px 24px 16px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .header-icon {
      width: 44px;
      height: 44px;
      background: linear-gradient(135deg, #0d47a1, #1565c0);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .header-icon.edit {
      background: linear-gradient(135deg, #d97706, #f59e0b);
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
    .btn-close {
      color: #94a3b8;
    }
    .btn-close:hover {
      color: #e53935;
      background: #fef2f2;
    }
    .modal-body {
      padding: 16px 24px 20px;
      max-height: 70vh;
      overflow-y: auto;
    }
    .form-section {
      margin-bottom: 8px;
    }
    .section-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
    }
    .section-icon {
      font-size: 18px;
    }
    .section-title {
      font-size: 15px;
      font-weight: 600;
      color: #0f172a;
    }
    .section-badge {
      font-size: 10px;
      color: #94a3b8;
      background: #f1f5f9;
      padding: 2px 10px;
      border-radius: 12px;
      margin-left: auto;
    }
    .profit-badge {
      background: #ecfdf5;
      color: #2e7d32;
    }
    .section-divider {
      margin: 16px 0;
    }
    .full-width {
      width: 100%;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .highlight-field {
      border-color: #1a237e;
    }
    .image-preview {
      text-align: center;
      margin: 8px 0 16px;
    }
    .image-preview img {
      max-height: 100px;
      max-width: 200px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      padding: 4px;
      background: white;
    }
    .preview-label {
      display: block;
      font-size: 12px;
      color: #94a3b8;
      margin-top: 4px;
    }
    .pricing-guide {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-wrap: wrap;
      padding: 8px 12px;
      background: #f8fafc;
      border-radius: 6px;
      margin-bottom: 4px;
    }
    .guide-item {
      font-size: 12px;
      font-weight: 500;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .guide-item.cost { color: #2e7d32; }
    .guide-item.wholesale { color: #d97706; }
    .guide-item.sell { color: #0d47a1; }
    .guide-item.mrp { color: #e53935; }
    .guide-arrow {
      color: #94a3b8;
      font-size: 12px;
    }
    .guide-hint {
      display: block;
      font-size: 11px;
      color: #94a3b8;
      margin-bottom: 12px;
    }
    .profit-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: linear-gradient(135deg, #ecfdf5, #d1fae5);
      border-radius: 8px;
      margin-top: 8px;
      border: 1px solid #a7f3d0;
    }
    .profit-left {
      display: flex;
      flex-direction: column;
    }
    .profit-label {
      font-size: 12px;
      color: #065f46;
    }
    .profit-amount {
      font-size: 20px;
      font-weight: 700;
      color: #065f46;
    }
    .profit-right {
      text-align: right;
    }
    .profit-percent {
      font-size: 22px;
      font-weight: 700;
      color: #065f46;
    }
    .checkbox-row {
      display: flex;
      gap: 24px;
      padding: 8px 0;
    }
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
    .btn-save {
      background: #0d47a1 !important;
      color: white !important;
      border-radius: 8px;
      padding: 0 24px;
      height: 42px;
      font-weight: 500;
      min-width: 120px;
    }
    .btn-save:hover {
      background: #072a5e !important;
    }
    .btn-save mat-icon {
      margin-right: 6px;
    }
    .btn-save:disabled {
      opacity: 0.6;
    }
    .btn-spinner {
      display: inline-block;
      margin-right: 8px;
    }
    .modal-body::-webkit-scrollbar {
      width: 4px;
    }
    .modal-body::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }
    @media (max-width: 600px) {
      .modal-container {
        min-width: unset;
        max-width: 100%;
      }
      .modal-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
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
      .form-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .checkbox-row {
        flex-direction: column;
        gap: 8px;
      }
      .modal-footer {
        flex-direction: column-reverse;
      }
      .modal-footer button {
        width: 100%;
        justify-content: center;
      }
      .pricing-guide {
        font-size: 11px;
        padding: 6px 10px;
      }
      .profit-card {
        flex-direction: column;
        text-align: center;
        gap: 4px;
      }
      .profit-right {
        text-align: center;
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
    :host-context(.dark-mode) .header-subtitle {
      color: #94a3b8;
    }
    :host-context(.dark-mode) .modal-footer {
      border-top-color: #334155;
    }
    :host-context(.dark-mode) .btn-cancel {
      border-color: #475569 !important;
      color: #cbd5e1 !important;
    }
  `]
})
export class ProductFormComponent implements OnInit {

  form: FormGroup;
  saving = false;
  isEdit = false;

  categories: any[] = [];
  brands: any[] = [];
  uoms: any[] = [];
  suppliers: any[] = [];

  constructor(
    private fb: FormBuilder,
    private productSvc: ProductService,
    private masterSvc: MasterService,
    private toast: ToastService,
    public dialogRef: MatDialogRef<ProductFormComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.isEdit = !!data?.product;
    const p = data?.product;

    this.form = this.fb.group({
      productName: [p?.productName || '', Validators.required],
      categoryId: [p?.categoryId || null, Validators.required],
      brandId: [p?.brandId || null, Validators.required],
      uomId: [p?.uomId || null, Validators.required],
      supplierId: [p?.supplierId || null, Validators.required],
      barcode: [p?.barcode || ''],
      sku: [p?.sku || ''],
      imageUrl: [p?.imageUrl || ''],
      costPrice: [p?.costPrice || 0, [Validators.required, Validators.min(0)]],
      sellingPrice: [p?.sellingPrice || 0, [Validators.required, Validators.min(0.01)]],
      wholesalePrice: [p?.wholesalePrice || null],
      mrp: [p?.mrp || null],
      currentStockQty: [p?.currentStockQty ?? 0, [Validators.required, Validators.min(0)]],
      reorderLevel: [p?.reorderLevel || 0, [Validators.min(0)]],
      hasExpiry: [p?.hasExpiry || false],
      isActive: [p?.isActive ?? true]
    });
  }

  ngOnInit(): void {
    this.masterSvc.getCategories().subscribe(r => {
      if (r.success) this.categories = r.data;
    });
    this.masterSvc.getBrands().subscribe(r => {
      if (r.success) this.brands = r.data;
    });
    this.masterSvc.getUOMs().subscribe(r => {
      if (r.success) this.uoms = r.data;
    });
    this.masterSvc.getSuppliers().subscribe(r => {
      if (r.success) this.suppliers = r.data;
    });
  }

  get profit(): number {
    const cost = this.form.get('costPrice')?.value || 0;
    const sell = this.form.get('sellingPrice')?.value || 0;
    return Math.max(0, sell - cost);
  }

  get profitPercent(): number {
    const cost = this.form.get('costPrice')?.value || 0;
    const sell = this.form.get('sellingPrice')?.value || 0;
    if (cost === 0) return 0;
    return Math.round(((sell - cost) / cost) * 100);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Please fill all required fields correctly.');
      return;
    }

    const formValue = this.form.value;

    const payload = {
      productName: formValue.productName?.trim() || '',
      categoryId: Number(formValue.categoryId) || 0,
      brandId: Number(formValue.brandId) || 0,
      uomId: Number(formValue.uomId) || 0,
      supplierId: Number(formValue.supplierId) || 0,
      barcode: formValue.barcode?.trim() || '',
      sku: formValue.sku?.trim() || '',
      imageUrl: formValue.imageUrl?.trim() || '',
      costPrice: Number(formValue.costPrice) || 0,
      sellingPrice: Number(formValue.sellingPrice) || 0,
      wholesalePrice: formValue.wholesalePrice ? Number(formValue.wholesalePrice) : null,
      mrp: formValue.mrp ? Number(formValue.mrp) : null,
      currentStockQty: Number(formValue.currentStockQty) || 0,
      reorderLevel: Number(formValue.reorderLevel) || 0,
      hasExpiry: formValue.hasExpiry || false,
      isActive: formValue.isActive ?? true
    };

    if (payload.sellingPrice < payload.costPrice) {
      this.toast.warning('Selling price cannot be less than cost price.');
      return;
    }

    if (payload.mrp && payload.sellingPrice > payload.mrp) {
      this.toast.warning('Selling price cannot exceed MRP.');
      return;
    }

    console.log('📤 Sending payload:', JSON.stringify(payload, null, 2));

    this.saving = true;
    const obs = this.isEdit
      ? this.productSvc.update(this.data.product.productId, payload)
      : this.productSvc.create(payload);

    obs.subscribe({
      next: (r) => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.isEdit ? 'Product updated successfully.' : 'Product added successfully.');
          this.dialogRef.close(true);
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: (err) => {
        this.saving = false;
        console.error('❌ Error Response:', err);
        
        if (err.error?.message) {
          this.toast.error(err.error.message);
        } else if (err.error?.errors) {
          const messages = Object.values(err.error.errors).flat().join(', ');
          this.toast.error(`Validation failed: ${messages}`);
        } else {
          this.toast.error('Something went wrong. Please try again.');
        }
      }
    });
  }

  close(): void {
    this.dialogRef.close(false);
  }
}