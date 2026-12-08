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
            <mat-icon>{{ isEdit ? 'edit' : 'add_box' }}</mat-icon>
          </div>
          <div>
            <h2>{{ isEdit ? 'Edit Product' : 'Add New Product' }}</h2>
            <p class="header-subtitle">{{ isEdit ? 'Update catalog details, pricing & stock thresholds' : 'Create a new catalog item for POS & purchases' }}</p>
          </div>
        </div>
        <button mat-icon-button class="btn-close" (click)="close()" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- ─── Form ────────────────────────────────────────────── -->
      <div class="modal-body">
        <form [formGroup]="form" (ngSubmit)="save()">

          <!-- ═══ SECTION 1: Basic Information ═══ -->
          <div class="form-section">
            <div class="section-header">
              <mat-icon class="section-mat-icon">inventory_2</mat-icon>
              <span class="section-title">Basic Information</span>
              <span class="section-badge">Required fields</span>
            </div>

            <!-- Product Name -->
            <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width field-gap">
              <mat-label>Product Name</mat-label>
              <input matInput formControlName="productName" placeholder="e.g. HP 15 Intel Core i3 Laptop">
              <mat-error *ngIf="form.get('productName')?.hasError('required')">Product name is required</mat-error>
            </mat-form-field>

            <!-- Category + Brand -->
            <div class="form-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Category</mat-label>
                <mat-select formControlName="categoryId">
                  <mat-option *ngFor="let c of categories" [value]="c.categoryId">
                    {{ c.categoryName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('categoryId')?.hasError('required')">Category is required</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Brand</mat-label>
                <mat-select formControlName="brandId">
                  <mat-option *ngFor="let b of brands" [value]="b.brandId">
                    {{ b.brandName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('brandId')?.hasError('required')">Brand is required</mat-error>
              </mat-form-field>
            </div>

            <!-- UOM + Supplier -->
            <div class="form-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Unit (UOM)</mat-label>
                <mat-select formControlName="uomId">
                  <mat-option *ngFor="let u of uoms" [value]="u.uomId">
                    {{ u.uomName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('uomId')?.hasError('required')">Unit is required</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Supplier</mat-label>
                <mat-select formControlName="supplierId">
                  <mat-option *ngFor="let s of suppliers" [value]="s.supplierId">
                    {{ s.supplierName }}
                  </mat-option>
                </mat-select>
                <mat-error *ngIf="form.get('supplierId')?.hasError('required')">Supplier is required</mat-error>
              </mat-form-field>
            </div>

            <!-- Barcode + SKU -->
            <div class="form-row hinted-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Barcode</mat-label>
                <input matInput formControlName="barcode" placeholder="Auto-generated if empty">
                <mat-icon matSuffix>qr_code</mat-icon>
                <mat-hint>Leave blank to auto-generate</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>SKU (Internal Code)</mat-label>
                <input matInput formControlName="sku" placeholder="e.g. PH-001">
                <mat-hint>Optional internal reference</mat-hint>
              </mat-form-field>
            </div>

            <!-- Image URL -->
            <div class="image-url-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="full-width">
                <mat-label>Product Image URL</mat-label>
                <mat-icon matPrefix>link</mat-icon>
                <input matInput formControlName="imageUrl" placeholder="https://example.com/product-image.jpg">
                <mat-icon matSuffix>image</mat-icon>
                <mat-hint>Optional direct image link for catalog thumbnails</mat-hint>
              </mat-form-field>

              <div *ngIf="form.get('imageUrl')?.value" class="image-thumb-box">
                <img [src]="form.get('imageUrl')?.value" alt="Product preview">
              </div>
            </div>
          </div>

          <mat-divider class="section-divider"></mat-divider>

          <!-- ═══ SECTION 2: Pricing & Profit ═══ -->
          <div class="form-section">
            <div class="section-header">
              <mat-icon class="section-mat-icon emerald">sell</mat-icon>
              <span class="section-title">Pricing &amp; Profit</span>
              <span class="section-badge profit-badge" *ngIf="profit > 0">
                Profit: ৳{{ profit }} ({{ profitPercent }}%)
              </span>
            </div>

            <!-- Pricing Guide -->
            <div class="pricing-guide">
              <span class="guide-pill cost">Cost Price</span>
              <mat-icon class="guide-arrow">chevron_right</mat-icon>
              <span class="guide-pill wholesale">Wholesale</span>
              <mat-icon class="guide-arrow">chevron_right</mat-icon>
              <span class="guide-pill sell">Retail Price</span>
              <mat-icon class="guide-arrow">chevron_right</mat-icon>
              <span class="guide-pill mrp">MRP</span>
            </div>

            <!-- Cost + Wholesale -->
            <div class="form-row hinted-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Cost Price (Purchase)</mat-label>
                <span matTextPrefix>৳&nbsp;</span>
                <input matInput type="number" formControlName="costPrice" min="0" step="0.01">
                <mat-error *ngIf="form.get('costPrice')?.hasError('required')">Cost price is required</mat-error>
                <mat-hint>Purchase price from supplier</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Wholesale Price (Bulk)</mat-label>
                <span matTextPrefix>৳&nbsp;</span>
                <input matInput type="number" formControlName="wholesalePrice" min="0" step="0.01">
                <mat-hint>Optional bulk buyer price</mat-hint>
              </mat-form-field>
            </div>

            <!-- Selling + MRP -->
            <div class="form-row hinted-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic" class="highlight-field">
                <mat-label>Selling Price (Retail)</mat-label>
                <span matTextPrefix>৳&nbsp;</span>
                <input matInput type="number" formControlName="sellingPrice" min="0.01" step="0.01">
                <mat-error *ngIf="form.get('sellingPrice')?.hasError('required')">Selling price is required</mat-error>
                <mat-hint>POS customer retail price</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>MRP (Max Retail Price)</mat-label>
                <span matTextPrefix>৳&nbsp;</span>
                <input matInput type="number" formControlName="mrp" min="0" step="0.01">
                <mat-hint>Printed maximum retail price</mat-hint>
              </mat-form-field>
            </div>

            <!-- Live Profit Indicator -->
            <div class="profit-card" *ngIf="form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0">
              <div class="profit-left">
                <span class="profit-label">Estimated Profit per Unit</span>
                <span class="profit-amount">৳{{ profit }}</span>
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
              <mat-icon class="section-mat-icon indigo">warehouse</mat-icon>
              <span class="section-title">Stock &amp; Settings</span>
            </div>

            <div class="form-row hinted-row">
              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Current Stock Quantity</mat-label>
                <input matInput type="number" formControlName="currentStockQty" min="0">
                <mat-hint>Opening / current inventory units</mat-hint>
                <mat-error *ngIf="form.get('currentStockQty')?.hasError('min')">Cannot be negative</mat-error>
              </mat-form-field>

              <mat-form-field appearance="outline" subscriptSizing="dynamic">
                <mat-label>Reorder Level (Alert)</mat-label>
                <input matInput type="number" formControlName="reorderLevel" min="0">
                <mat-hint>Low-stock warning threshold</mat-hint>
              </mat-form-field>
            </div>

            <div class="checkbox-row">
              <mat-checkbox formControlName="hasExpiry" color="primary">
                Track Expiry Date
              </mat-checkbox>
              <mat-checkbox formControlName="isActive" color="primary" *ngIf="isEdit">
                Active (visible in POS)
              </mat-checkbox>
            </div>
          </div>

        </form>
      </div>

      <mat-divider></mat-divider>

      <!-- ─── Footer ───────────────────────────────────────────── -->
      <div class="modal-footer">
        <button mat-stroked-button class="btn-cancel" (click)="close()" [disabled]="saving" type="button">
          Cancel
        </button>
        <button mat-flat-button class="btn-save"
                (click)="save()"
                [disabled]="saving || form.invalid"
                type="button">
          <mat-spinner *ngIf="saving" diameter="18" class="btn-spinner"></mat-spinner>
          <mat-icon *ngIf="!saving">save</mat-icon>
          <span>{{ saving ? 'Saving...' : 'Save Product' }}</span>
        </button>
      </div>

    </div>
  `,
  styles: [`
    .modal-container {
      width: 100%;
      max-width: 820px;
      display: flex;
      flex-direction: column;
      max-height: 92vh;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 18px 24px;
      flex-shrink: 0;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .header-icon {
      width: 44px;
      height: 44px;
      background: linear-gradient(135deg, #2563eb, #4f46e5);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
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
      margin: 2px 0 0;
      font-size: 12.5px;
      color: #64748b;
    }
    .btn-close {
      color: #64748b;
    }
    .modal-body {
      padding: 20px 24px;
      overflow-y: auto;
      flex: 1;
    }
    .form-section {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .section-header {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .section-mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
      color: #2563eb;
    }
    .section-mat-icon.emerald { color: #059669; }
    .section-mat-icon.indigo { color: #4f46e5; }
    .section-title {
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }
    .section-badge {
      font-size: 11px;
      font-weight: 600;
      color: #475569;
      background: #f1f5f9;
      padding: 2px 10px;
      border-radius: 999px;
      margin-left: auto;
    }
    .profit-badge {
      background: #ecfdf5;
      color: #059669;
    }
    .section-divider {
      margin: 18px 0;
    }
    .full-width {
      width: 100%;
    }
    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }
    .hinted-row {
      margin-bottom: 4px;
    }
    .image-url-row {
      display: flex;
      align-items: flex-start;
      gap: 14px;
    }
    .image-url-row .full-width {
      flex: 1;
    }
    .image-thumb-box {
      width: 58px;
      height: 58px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
      padding: 4px;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .image-thumb-box img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 6px;
    }
    .pricing-guide {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      padding: 10px 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
    }
    .guide-pill {
      font-size: 12px;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .guide-pill.cost { background: #ecfdf5; color: #059669; }
    .guide-pill.wholesale { background: #fffbeb; color: #d97706; }
    .guide-pill.sell { background: #eff6ff; color: #2563eb; }
    .guide-pill.mrp { background: #fef2f2; color: #dc2626; }
    .guide-arrow {
      font-size: 16px;
      width: 16px;
      height: 16px;
      color: #94a3b8;
    }
    .profit-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #ecfdf5;
      border-radius: 10px;
      border: 1px solid #a7f3d0;
    }
    .profit-left,
    .profit-right {
      display: flex;
      flex-direction: column;
    }
    .profit-right {
      text-align: right;
    }
    .profit-label {
      font-size: 12px;
      color: #065f46;
      font-weight: 600;
    }
    .profit-amount,
    .profit-percent {
      font-size: 20px;
      font-weight: 700;
      color: #059669;
    }
    .checkbox-row {
      display: flex;
      gap: 24px;
      flex-wrap: wrap;
      padding-top: 4px;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 14px 24px;
      flex-shrink: 0;
    }
    .btn-cancel {
      border-color: #cbd5e1 !important;
      color: #475569 !important;
      border-radius: 8px !important;
    }
    .btn-save {
      background: linear-gradient(135deg, #2563eb, #4f46e5) !important;
      color: #ffffff !important;
      border-radius: 8px !important;
      padding: 0 22px !important;
      height: 40px;
      font-weight: 600 !important;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .btn-save:disabled {
      opacity: 0.6;
    }
    @media (max-width: 640px) {
      .form-row {
        grid-template-columns: 1fr;
      }
      .image-url-row {
        flex-direction: column;
      }
      .modal-header,
      .modal-body,
      .modal-footer {
        padding-left: 16px;
        padding-right: 16px;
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
    :host-context(.dark-mode) .section-badge,
    :host-context(.dark-mode) .pricing-guide,
    :host-context(.dark-mode) .image-thumb-box {
      background: #0f172a;
      border-color: #334155;
      color: #cbd5e1;
    }
    :host-context(.dark-mode) .profit-card {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(16, 185, 129, 0.35);
    }
    :host-context(.dark-mode) .profit-label,
    :host-context(.dark-mode) .profit-amount,
    :host-context(.dark-mode) .profit-percent {
      color: #34d399;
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