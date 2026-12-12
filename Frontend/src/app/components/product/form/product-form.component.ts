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
    MatProgressSpinnerModule
  ],
  template: `
    <div class="pf-shell" [class.is-edit]="isEdit">

      <!-- ─── Premium Header ──────────────────────────────────── -->
      <header class="pf-header">
        <div class="pf-header-left">
          <div class="pf-header-icon" [class.edit]="isEdit">
            <mat-icon>{{ isEdit ? 'edit_note' : 'inventory_2' }}</mat-icon>
          </div>
          <div class="pf-header-text">
            <div class="pf-title-row">
              <h2>{{ isEdit ? 'Edit Product' : 'Add New Product' }}</h2>
              <span class="pf-mode-pill" [class.edit]="isEdit">
                {{ isEdit ? 'Editing' : 'New Item' }}
              </span>
            </div>
            <p class="pf-subtitle">
              {{ isEdit ? 'Update catalog details, pricing strategy & stock thresholds' : 'Configure a new catalog item for POS billing and purchases' }}
            </p>
          </div>
        </div>
        <button type="button" class="pf-close-btn" (click)="close()" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>
      </header>

      <!-- ─── Two-Column Workspace ────────────────────────────── -->
      <div class="pf-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="pf-grid">

          <!-- ═══ LEFT COLUMN: Structured Form Cards ═══ -->
          <div class="pf-main-col">

            <!-- Card 1: Basic Information -->
            <section class="pf-card">
              <div class="pf-card-head">
                <div class="pf-card-title-wrap">
                  <span class="pf-section-icon blue">
                    <mat-icon>category</mat-icon>
                  </span>
                  <div>
                    <h3>Product Details</h3>
                    <p>Core identity and catalog classification</p>
                  </div>
                </div>
                <span class="pf-req-tag">Required</span>
              </div>

              <div class="pf-card-body">
                <mat-form-field appearance="outline" subscriptSizing="dynamic" class="pf-full">
                  <mat-label>Product Name</mat-label>
                  <mat-icon matPrefix class="pf-input-prefix">shopping_bag</mat-icon>
                  <input matInput formControlName="productName" placeholder="e.g. HP 15 Intel Core i3 Laptop">
                  <mat-error *ngIf="form.get('productName')?.hasError('required')">Product name is required</mat-error>
                </mat-form-field>

                <div class="pf-row-2">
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

                <div class="pf-row-2">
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
              </div>
            </section>

            <!-- Card 2: Pricing & Profit -->
            <section class="pf-card">
              <div class="pf-card-head">
                <div class="pf-card-title-wrap">
                  <span class="pf-section-icon emerald">
                    <mat-icon>payments</mat-icon>
                  </span>
                  <div>
                    <h3>Pricing &amp; Margin</h3>
                    <p>Configure purchase cost, wholesale, retail &amp; MRP</p>
                  </div>
                </div>
                <span class="pf-live-pill" *ngIf="form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0"
                      [class.warn]="marginStatus === 'low'"
                      [class.danger]="marginStatus === 'loss'">
                  {{ marginStatus === 'loss' ? 'Below Cost' : (profitPercent + '% margin') }}
                </span>
              </div>

              <div class="pf-card-body">
                <!-- Price Flow Strip -->
                <div class="pf-price-flow">
                  <span class="pf-flow-pill cost">
                    <span class="dot"></span> Cost
                    <strong>৳{{ (form.get('costPrice')?.value || 0) | number:'1.0-2' }}</strong>
                  </span>
                  <mat-icon class="pf-flow-arrow">chevron_right</mat-icon>
                  <span class="pf-flow-pill wholesale">
                    <span class="dot"></span> Wholesale
                    <strong>{{ form.get('wholesalePrice')?.value ? ('৳' + (form.get('wholesalePrice')?.value | number:'1.0-2')) : '—' }}</strong>
                  </span>
                  <mat-icon class="pf-flow-arrow">chevron_right</mat-icon>
                  <span class="pf-flow-pill retail">
                    <span class="dot"></span> Retail
                    <strong>৳{{ (form.get('sellingPrice')?.value || 0) | number:'1.0-2' }}</strong>
                  </span>
                  <mat-icon class="pf-flow-arrow">chevron_right</mat-icon>
                  <span class="pf-flow-pill mrp">
                    <span class="dot"></span> MRP
                    <strong>{{ form.get('mrp')?.value ? ('৳' + (form.get('mrp')?.value | number:'1.0-2')) : '—' }}</strong>
                  </span>
                </div>

                <div class="pf-row-2">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>Cost Price (Purchase)</mat-label>
                    <span matTextPrefix class="pf-currency">৳&nbsp;</span>
                    <input matInput type="number" formControlName="costPrice" min="0" step="0.01" placeholder="0.00">
                    <mat-hint>Supplier purchase cost</mat-hint>
                    <mat-error *ngIf="form.get('costPrice')?.hasError('required')">Cost price is required</mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>Wholesale Price (Bulk)</mat-label>
                    <span matTextPrefix class="pf-currency">৳&nbsp;</span>
                    <input matInput type="number" formControlName="wholesalePrice" min="0" step="0.01" placeholder="Optional">
                    <mat-hint>Optional bulk buyer rate</mat-hint>
                  </mat-form-field>
                </div>

                <div class="pf-row-2">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="pf-highlight-retail">
                    <mat-label>Selling Price (Retail)</mat-label>
                    <span matTextPrefix class="pf-currency accent">৳&nbsp;</span>
                    <input matInput type="number" formControlName="sellingPrice" min="0.01" step="0.01" placeholder="0.00">
                    <mat-hint>POS customer price</mat-hint>
                    <mat-error *ngIf="form.get('sellingPrice')?.hasError('required')">Selling price is required</mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>MRP (Max Retail Price)</mat-label>
                    <span matTextPrefix class="pf-currency">৳&nbsp;</span>
                    <input matInput type="number" formControlName="mrp" min="0" step="0.01" placeholder="Optional">
                    <mat-hint>Printed maximum price</mat-hint>
                  </mat-form-field>
                </div>

                <!-- Inline Validation Hint -->
                <div class="pf-inline-alert" *ngIf="priceIssue">
                  <mat-icon>warning_amber</mat-icon>
                  <span>{{ priceIssue }}</span>
                </div>
              </div>
            </section>

            <!-- Card 3: Identifiers & Inventory -->
            <section class="pf-card">
              <div class="pf-card-head">
                <div class="pf-card-title-wrap">
                  <span class="pf-section-icon indigo">
                    <mat-icon>warehouse</mat-icon>
                  </span>
                  <div>
                    <h3>Identifiers &amp; Inventory</h3>
                    <p>Codes, stock quantities and tracking options</p>
                  </div>
                </div>
              </div>

              <div class="pf-card-body">
                <div class="pf-row-2">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>Barcode</mat-label>
                    <input matInput formControlName="barcode" placeholder="Auto-generated if empty">
                    <mat-icon matSuffix class="pf-input-suffix">qr_code_2</mat-icon>
                    <mat-hint>Leave blank to auto-generate</mat-hint>
                  </mat-form-field>

                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>SKU (Internal Code)</mat-label>
                    <input matInput formControlName="sku" placeholder="e.g. SM-EL-001">
                    <mat-icon matSuffix class="pf-input-suffix">tag</mat-icon>
                    <mat-hint>Optional internal reference</mat-hint>
                  </mat-form-field>
                </div>

                <div class="pf-row-2">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>{{ isEdit ? 'Current Stock Quantity' : 'Opening Stock Quantity' }}</mat-label>
                    <input matInput type="number" formControlName="currentStockQty" min="0" placeholder="0">
                    <mat-hint>Units currently in stock</mat-hint>
                    <mat-error *ngIf="form.get('currentStockQty')?.hasError('min')">Cannot be negative</mat-error>
                  </mat-form-field>

                  <mat-form-field appearance="outline" subscriptSizing="dynamic">
                    <mat-label>Reorder Level (Alert)</mat-label>
                    <input matInput type="number" formControlName="reorderLevel" min="0" placeholder="0">
                    <mat-hint>Low-stock warning threshold</mat-hint>
                  </mat-form-field>
                </div>

                <!-- Interactive Option Tiles -->
                <div class="pf-toggle-grid" [class.two-cols]="isEdit">
                  <label class="pf-toggle-tile" [class.active]="form.get('hasExpiry')?.value">
                    <mat-checkbox formControlName="hasExpiry" color="primary"></mat-checkbox>
                    <div class="pf-toggle-text">
                      <strong>Track Expiry Date</strong>
                      <span>Enable batch expiry alerts</span>
                    </div>
                  </label>

                  <label class="pf-toggle-tile" *ngIf="isEdit" [class.active]="form.get('isActive')?.value">
                    <mat-checkbox formControlName="isActive" color="primary"></mat-checkbox>
                    <div class="pf-toggle-text">
                      <strong>Active in POS</strong>
                      <span>Visible for billing &amp; search</span>
                    </div>
                  </label>
                </div>
              </div>
            </section>

          </div>

          <!-- ═══ RIGHT COLUMN: Live Preview & Profit Insights ═══ -->
          <aside class="pf-side-col">

            <!-- Live Product Preview Card -->
            <div class="pf-preview-card">
              <div class="pf-preview-label">
                <mat-icon>visibility</mat-icon>
                <span>Live Catalog Preview</span>
              </div>

              <div class="pf-media-box"
                   [class.has-image]="hasValidImagePreview"
                   [class.drag-over]="isDragging"
                   (click)="triggerFilePicker(fileInput)"
                   (dragover)="onDragOver($event)"
                   (dragleave)="onDragLeave($event)"
                   (drop)="onFileDrop($event)">
                <img *ngIf="hasValidImagePreview"
                     [src]="form.get('imageUrl')?.value"
                     alt="Product preview"
                     (error)="onImageError()">
                <div class="pf-media-placeholder" *ngIf="!hasValidImagePreview">
                  <div class="pf-upload-circle">
                    <mat-icon>{{ isDragging ? 'file_download' : 'cloud_upload' }}</mat-icon>
                  </div>
                  <span>{{ imageLoadError ? 'Image failed to load' : (isDragging ? 'Drop image here' : 'Click or drag image here') }}</span>
                  <small>PNG, JPG, WebP from your PC (auto-optimized)</small>
                </div>

                <span class="pf-stock-badge" [ngClass]="stockStatus.cls">
                  <span class="dot"></span>{{ stockStatus.label }}
                </span>

                <div class="pf-media-overlay" *ngIf="hasValidImagePreview">
                  <button type="button" class="pf-media-action" (click)="$event.stopPropagation(); triggerFilePicker(fileInput)">
                    <mat-icon>photo_camera</mat-icon>
                    <span>Change</span>
                  </button>
                  <button type="button" class="pf-media-action danger" (click)="$event.stopPropagation(); clearImage()">
                    <mat-icon>delete_outline</mat-icon>
                  </button>
                </div>
              </div>

              <input #fileInput
                     type="file"
                     accept="image/*"
                     hidden
                     (change)="onFileSelected($event)">

              <div class="pf-preview-info">
                <div class="pf-preview-meta">
                  <span class="pf-chip">{{ selectedCategoryName || 'Category' }}</span>
                  <span class="pf-chip subtle">{{ selectedBrandName || 'Brand' }}</span>
                </div>

                <h4 class="pf-preview-name" [class.placeholder]="!form.get('productName')?.value">
                  {{ form.get('productName')?.value || 'Your product name' }}
                </h4>

                <div class="pf-preview-codes">
                  <span><mat-icon>qr_code</mat-icon>{{ form.get('barcode')?.value || 'Auto barcode' }}</span>
                  <span *ngIf="form.get('sku')?.value"><mat-icon>tag</mat-icon>{{ form.get('sku')?.value }}</span>
                </div>

                <div class="pf-preview-price-row">
                  <div class="pf-price-stack">
                    <span class="pf-preview-sell">৳{{ (form.get('sellingPrice')?.value || 0) | number:'1.2-2' }}</span>
                    <span class="pf-preview-mrp" *ngIf="form.get('mrp')?.value > (form.get('sellingPrice')?.value || 0)">
                      ৳{{ form.get('mrp')?.value | number:'1.2-2' }}
                    </span>
                  </div>
                  <span class="pf-preview-uom">/ {{ selectedUomName || 'unit' }}</span>
                </div>

                <div class="pf-preview-supplier" *ngIf="selectedSupplierName">
                  <mat-icon>local_shipping</mat-icon>
                  <span>{{ selectedSupplierName }}</span>
                </div>
              </div>

              <!-- Image Source Controls (Local PC Upload + Optional URL) -->
              <div class="pf-image-input-wrap">
                <div class="pf-img-mode-switch">
                  <button type="button"
                          class="pf-mode-btn"
                          [class.active]="imageSourceMode === 'upload'"
                          (click)="imageSourceMode = 'upload'">
                    <mat-icon>computer</mat-icon>
                    <span>From PC</span>
                  </button>
                  <button type="button"
                          class="pf-mode-btn"
                          [class.active]="imageSourceMode === 'url'"
                          (click)="imageSourceMode = 'url'">
                    <mat-icon>link</mat-icon>
                    <span>Image URL</span>
                  </button>
                </div>

                <!-- Upload from PC Tab -->
                <div *ngIf="imageSourceMode === 'upload'" class="pf-upload-panel">
                  <button type="button"
                          class="pf-upload-btn"
                          [disabled]="processingImage"
                          (click)="triggerFilePicker(fileInput)">
                    <mat-spinner *ngIf="processingImage" diameter="16"></mat-spinner>
                    <mat-icon *ngIf="!processingImage">upload_file</mat-icon>
                    <span>{{ processingImage ? 'Optimizing image...' : (hasValidImagePreview ? 'Replace Image from PC' : 'Choose Image from PC') }}</span>
                  </button>

                  <div class="pf-file-meta" *ngIf="selectedImageName || isBase64Image">
                    <div class="pf-file-chip">
                      <mat-icon>check_circle</mat-icon>
                      <span class="pf-file-name">{{ selectedImageName || 'Uploaded image' }}</span>
                      <span class="pf-file-size" *ngIf="selectedImageSize">{{ selectedImageSize }}</span>
                    </div>
                    <button type="button" class="pf-remove-link" (click)="clearImage()">Remove</button>
                  </div>
                </div>

                <!-- Optional Image URL Tab -->
                <div *ngIf="imageSourceMode === 'url'">
                  <mat-form-field appearance="outline" subscriptSizing="dynamic" class="pf-full">
                    <mat-label>Product Image URL</mat-label>
                    <mat-icon matPrefix class="pf-input-prefix">link</mat-icon>
                    <input matInput formControlName="imageUrl" placeholder="https://example.com/item.jpg">
                    <button *ngIf="form.get('imageUrl')?.value"
                            type="button"
                            mat-icon-button
                            matSuffix
                            class="pf-clear-img"
                            (click)="clearImage()"
                            aria-label="Clear image URL">
                      <mat-icon>close</mat-icon>
                    </button>
                    <mat-hint>Paste a direct image link</mat-hint>
                  </mat-form-field>
                </div>
              </div>
            </div>

            <!-- Live Profit Analytics Card -->
            <div class="pf-profit-card"
                 [class.empty]="!(form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0)"
                 [class.warn]="marginStatus === 'low'"
                 [class.danger]="marginStatus === 'loss'">
              <div class="pf-profit-head">
                <div class="pf-profit-title">
                  <mat-icon>{{ marginStatus === 'loss' ? 'trending_down' : 'trending_up' }}</mat-icon>
                  <span>Profit Breakdown</span>
                </div>
                <span class="pf-margin-badge" *ngIf="form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0">
                  {{ profitPercent }}%
                </span>
              </div>

              <div class="pf-profit-metrics" *ngIf="form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0; else noProfit">
                <div class="pf-metric">
                  <span>Profit / Unit</span>
                  <strong>৳{{ profit | number:'1.2-2' }}</strong>
                </div>
                <div class="pf-metric right">
                  <span>Margin Health</span>
                  <strong>{{ marginStatusLabel }}</strong>
                </div>
              </div>

              <div class="pf-margin-bar" *ngIf="form.get('sellingPrice')?.value > 0 && form.get('costPrice')?.value > 0">
                <div class="pf-margin-fill" [style.width.%]="marginBarWidth"></div>
              </div>

              <div class="pf-wholesale-note" *ngIf="wholesaleProfit !== null">
                <span>Bulk profit at wholesale:</span>
                <strong>৳{{ wholesaleProfit | number:'1.2-2' }} / unit</strong>
              </div>

              <ng-template #noProfit>
                <p class="pf-profit-empty">
                  Enter both <strong>Cost Price</strong> and <strong>Selling Price</strong> to preview profit per unit and margin health.
                </p>
              </ng-template>
            </div>

          </aside>

        </form>
      </div>

      <!-- ─── Sticky Premium Footer ───────────────────────────── -->
      <footer class="pf-footer">
        <div class="pf-footer-status" [class.ready]="form.valid && !priceIssue">
          <mat-icon>{{ form.valid && !priceIssue ? 'check_circle' : 'info' }}</mat-icon>
          <span *ngIf="form.valid && !priceIssue">Ready to {{ isEdit ? 'update' : 'create' }} product</span>
          <span *ngIf="priceIssue && form.valid">{{ priceIssue }}</span>
          <span *ngIf="form.invalid">{{ requiredFilledCount }}/{{ totalRequiredFields }} required fields completed</span>
        </div>

        <div class="pf-footer-actions">
          <button mat-stroked-button class="pf-btn-cancel" (click)="close()" [disabled]="saving" type="button">
            Cancel
          </button>
          <button mat-flat-button
                  class="pf-btn-save"
                  [class.edit]="isEdit"
                  (click)="save()"
                  [disabled]="saving || form.invalid"
                  type="button">
            <mat-spinner *ngIf="saving" diameter="18" class="pf-btn-spinner"></mat-spinner>
            <mat-icon *ngIf="!saving">{{ isEdit ? 'check' : 'add' }}</mat-icon>
            <span>{{ saving ? 'Saving...' : (isEdit ? 'Update Product' : 'Create Product') }}</span>
          </button>
        </div>
      </footer>

    </div>
  `,
  styles: [`
    /* ─── Shell ───────────────────────────────────────────── */
    .pf-shell {
      width: 100%;
      display: flex;
      flex-direction: column;
      max-height: 92vh;
      background: #f8fafc;
      color: #0f172a;
      overflow: hidden;
    }

    /* ─── Header ──────────────────────────────────────────── */
    .pf-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 24px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    .pf-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }
    .pf-header-icon {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);
      box-shadow: 0 8px 20px rgba(37, 99, 235, 0.25);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .pf-header-icon.edit {
      background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%);
      box-shadow: 0 8px 20px rgba(217, 119, 6, 0.25);
    }
    .pf-header-icon mat-icon {
      color: #ffffff;
      font-size: 24px;
      width: 24px;
      height: 24px;
    }
    .pf-header-text {
      min-width: 0;
    }
    .pf-title-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .pf-title-row h2 {
      margin: 0;
      font-size: 19px;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #0f172a;
    }
    .pf-mode-pill {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 3px 9px;
      border-radius: 999px;
      background: #eff6ff;
      color: #2563eb;
      border: 1px solid #bfdbfe;
    }
    .pf-mode-pill.edit {
      background: #fffbeb;
      color: #b45309;
      border-color: #fde68a;
    }
    .pf-subtitle {
      margin: 3px 0 0;
      font-size: 12.5px;
      color: #64748b;
    }
    .pf-close-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.18s ease;
      flex-shrink: 0;
    }
    .pf-close-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
      border-color: #cbd5e1;
    }

    /* ─── Body & Two-Column Grid ──────────────────────────── */
    .pf-body {
      flex: 1;
      overflow-y: auto;
      padding: 20px 24px;
    }
    .pf-body::-webkit-scrollbar {
      width: 6px;
    }
    .pf-body::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 999px;
    }
    .pf-body::-webkit-scrollbar-track {
      background: transparent;
    }
    .pf-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.55fr) minmax(265px, 0.95fr);
      gap: 18px;
      align-items: start;
    }
    .pf-main-col {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .pf-side-col {
      display: flex;
      flex-direction: column;
      gap: 16px;
      position: sticky;
      top: 0;
    }

    /* ─── Form Cards ──────────────────────────────────────── */
    .pf-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
      overflow: hidden;
    }
    .pf-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 18px;
      border-bottom: 1px solid #f1f5f9;
    }
    .pf-card-title-wrap {
      display: flex;
      align-items: center;
      gap: 11px;
    }
    .pf-section-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .pf-section-icon mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .pf-section-icon.blue { background: #eff6ff; color: #2563eb; }
    .pf-section-icon.emerald { background: #ecfdf5; color: #059669; }
    .pf-section-icon.indigo { background: #eef2ff; color: #4f46e5; }
    .pf-card-title-wrap h3 {
      margin: 0;
      font-size: 14.5px;
      font-weight: 700;
      color: #0f172a;
    }
    .pf-card-title-wrap p {
      margin: 1px 0 0;
      font-size: 12px;
      color: #64748b;
    }
    .pf-req-tag {
      font-size: 11px;
      font-weight: 600;
      color: #475569;
      background: #f1f5f9;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .pf-live-pill {
      font-size: 11.5px;
      font-weight: 700;
      color: #047857;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      padding: 3px 10px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .pf-live-pill.warn {
      color: #b45309;
      background: #fffbeb;
      border-color: #fde68a;
    }
    .pf-live-pill.danger {
      color: #b91c1c;
      background: #fef2f2;
      border-color: #fecaca;
    }
    .pf-card-body {
      padding: 16px 18px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .pf-full {
      width: 100%;
    }
    .pf-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 13px;
      align-items: start;
    }
    .pf-input-prefix,
    .pf-input-suffix {
      color: #94a3b8;
      font-size: 19px;
      width: 19px;
      height: 19px;
    }
    .pf-currency {
      font-weight: 600;
      color: #64748b;
    }
    .pf-currency.accent {
      color: #2563eb;
    }

    /* ─── Price Flow Strip ────────────────────────────────── */
    .pf-price-flow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      flex-wrap: wrap;
      padding: 8px 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }
    .pf-flow-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11.5px;
      color: #475569;
      font-weight: 500;
    }
    .pf-flow-pill strong {
      font-weight: 700;
      color: #0f172a;
    }
    .pf-flow-pill .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }
    .pf-flow-pill.cost .dot { background: #10b981; }
    .pf-flow-pill.wholesale .dot { background: #f59e0b; }
    .pf-flow-pill.retail .dot { background: #2563eb; }
    .pf-flow-pill.mrp .dot { background: #ef4444; }
    .pf-flow-arrow {
      font-size: 15px;
      width: 15px;
      height: 15px;
      color: #cbd5e1;
    }

    .pf-inline-alert {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 9px 12px;
      border-radius: 10px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #b91c1c;
      font-size: 12.5px;
      font-weight: 500;
    }
    .pf-inline-alert mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }

    /* ─── Toggle Tiles ────────────────────────────────────── */
    .pf-toggle-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 10px;
      margin-top: 2px;
    }
    .pf-toggle-grid.two-cols {
      grid-template-columns: 1fr 1fr;
    }
    .pf-toggle-tile {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .pf-toggle-tile:hover {
      border-color: #cbd5e1;
      background: #f1f5f9;
    }
    .pf-toggle-tile.active {
      background: #eff6ff;
      border-color: #93c5fd;
    }
    .pf-toggle-text {
      display: flex;
      flex-direction: column;
      line-height: 1.25;
    }
    .pf-toggle-text strong {
      font-size: 13px;
      color: #0f172a;
      font-weight: 600;
    }
    .pf-toggle-text span {
      font-size: 11.5px;
      color: #64748b;
    }

    /* ─── Right Sidebar: Preview Card ─────────────────────── */
    .pf-preview-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 15px;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05);
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .pf-preview-label {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
    }
    .pf-preview-label mat-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
      color: #4f46e5;
    }
    .pf-media-box {
      position: relative;
      height: 165px;
      border-radius: 12px;
      border: 1.5px dashed #cbd5e1;
      background: linear-gradient(145deg, #f8fafc 0%, #eef2ff 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 10px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .pf-media-box:hover,
    .pf-media-box.drag-over {
      border-color: #3b82f6;
      background: linear-gradient(145deg, #eff6ff 0%, #e0e7ff 100%);
    }
    .pf-media-box.has-image {
      border-style: solid;
      border-color: #e2e8f0;
      background: #ffffff;
    }
    .pf-media-box img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      border-radius: 8px;
    }
    .pf-media-overlay {
      position: absolute;
      inset: auto 8px 8px 8px;
      display: flex;
      justify-content: center;
      gap: 6px;
      opacity: 0;
      transform: translateY(4px);
      transition: all 0.18s ease;
    }
    .pf-media-box.has-image:hover .pf-media-overlay {
      opacity: 1;
      transform: translateY(0);
    }
    .pf-media-action {
      border: none;
      border-radius: 8px;
      padding: 5px 10px;
      background: rgba(15, 23, 42, 0.78);
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      cursor: pointer;
      backdrop-filter: blur(6px);
    }
    .pf-media-action.danger {
      background: rgba(220, 38, 38, 0.88);
      padding: 5px 7px;
    }
    .pf-media-action mat-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
    }
    .pf-upload-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: #ffffff;
      border: 1px solid #dbeafe;
      color: #2563eb;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 2px;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.12);
    }
    .pf-upload-circle mat-icon {
      font-size: 22px;
      width: 22px;
      height: 22px;
    }
    .pf-media-placeholder {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 4px;
      color: #94a3b8;
    }
    .pf-media-placeholder span {
      font-size: 12.5px;
      font-weight: 600;
      color: #334155;
    }
    .pf-media-placeholder small {
      font-size: 11px;
      color: #64748b;
    }
    .pf-stock-badge {
      position: absolute;
      top: 10px;
      right: 10px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 999px;
      backdrop-filter: blur(6px);
    }
    .pf-stock-badge .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }
    .pf-stock-badge.in { background: rgba(236, 253, 245, 0.92); color: #047857; border: 1px solid #a7f3d0; }
    .pf-stock-badge.in .dot { background: #10b981; }
    .pf-stock-badge.low { background: rgba(255, 251, 235, 0.92); color: #b45309; border: 1px solid #fde68a; }
    .pf-stock-badge.low .dot { background: #f59e0b; }
    .pf-stock-badge.out { background: rgba(254, 242, 242, 0.92); color: #b91c1c; border: 1px solid #fecaca; }
    .pf-stock-badge.out .dot { background: #ef4444; }

    .pf-preview-info {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pf-preview-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .pf-chip {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 6px;
      background: #eff6ff;
      color: #2563eb;
    }
    .pf-chip.subtle {
      background: #f1f5f9;
      color: #475569;
    }
    .pf-preview-name {
      margin: 0;
      font-size: 15.5px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.3;
      word-break: break-word;
    }
    .pf-preview-name.placeholder {
      color: #94a3b8;
      font-weight: 500;
    }
    .pf-preview-codes {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 11.5px;
      color: #64748b;
    }
    .pf-preview-codes span {
      display: inline-flex;
      align-items: center;
      gap: 3px;
    }
    .pf-preview-codes mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }
    .pf-preview-price-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      padding-top: 8px;
      border-top: 1px dashed #e2e8f0;
    }
    .pf-price-stack {
      display: flex;
      align-items: baseline;
      gap: 8px;
    }
    .pf-preview-sell {
      font-size: 20px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .pf-preview-mrp {
      font-size: 12.5px;
      color: #94a3b8;
      text-decoration: line-through;
    }
    .pf-preview-uom {
      font-size: 12px;
      color: #64748b;
      font-weight: 500;
    }
    .pf-preview-supplier {
      display: flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      color: #475569;
    }
    .pf-preview-supplier mat-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
      color: #64748b;
    }
    .pf-image-input-wrap {
      padding-top: 10px;
      border-top: 1px solid #f1f5f9;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pf-img-mode-switch {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px;
      padding: 3px;
      border-radius: 10px;
      background: #f1f5f9;
    }
    .pf-mode-btn {
      border: none;
      background: transparent;
      border-radius: 8px;
      padding: 6px 8px;
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      transition: all 0.16s ease;
    }
    .pf-mode-btn mat-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
    }
    .pf-mode-btn.active {
      background: #ffffff;
      color: #2563eb;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }
    .pf-upload-panel {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pf-upload-btn {
      width: 100%;
      height: 40px;
      border-radius: 10px;
      border: 1px solid #bfdbfe;
      background: #eff6ff;
      color: #1d4ed8;
      font-size: 13px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .pf-upload-btn:hover:not(:disabled) {
      background: #dbeafe;
      border-color: #93c5fd;
    }
    .pf-upload-btn:disabled {
      opacity: 0.65;
      cursor: wait;
    }
    .pf-upload-btn mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .pf-file-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 10px;
      border-radius: 8px;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
    }
    .pf-file-chip {
      display: flex;
      align-items: center;
      gap: 5px;
      min-width: 0;
      color: #047857;
      font-size: 11.5px;
      font-weight: 600;
    }
    .pf-file-chip mat-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
      flex-shrink: 0;
    }
    .pf-file-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 130px;
    }
    .pf-file-size {
      color: #059669;
      opacity: 0.8;
      font-weight: 500;
      flex-shrink: 0;
    }
    .pf-remove-link {
      border: none;
      background: transparent;
      color: #dc2626;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      padding: 0;
      flex-shrink: 0;
    }
    .pf-clear-img {
      width: 28px !important;
      height: 28px !important;
      padding: 2px !important;
    }

    /* ─── Right Sidebar: Profit Analytics Card ────────────── */
    .pf-profit-card {
      background: linear-gradient(145deg, #ecfdf5 0%, #f0fdf4 100%);
      border: 1px solid #a7f3d0;
      border-radius: 16px;
      padding: 15px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .pf-profit-card.empty {
      background: #ffffff;
      border-color: #e2e8f0;
    }
    .pf-profit-card.warn {
      background: linear-gradient(145deg, #fffbeb 0%, #fefce8 100%);
      border-color: #fde68a;
    }
    .pf-profit-card.danger {
      background: linear-gradient(145deg, #fef2f2 0%, #fff1f2 100%);
      border-color: #fecaca;
    }
    .pf-profit-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .pf-profit-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 700;
      color: #065f46;
    }
    .pf-profit-card.empty .pf-profit-title { color: #334155; }
    .pf-profit-card.warn .pf-profit-title { color: #92400e; }
    .pf-profit-card.danger .pf-profit-title { color: #991b1b; }
    .pf-profit-title mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .pf-margin-badge {
      font-size: 12px;
      font-weight: 800;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(5, 150, 105, 0.14);
      color: #047857;
    }
    .pf-profit-card.warn .pf-margin-badge {
      background: rgba(217, 119, 6, 0.14);
      color: #b45309;
    }
    .pf-profit-card.danger .pf-margin-badge {
      background: rgba(220, 38, 38, 0.14);
      color: #b91c1c;
    }
    .pf-profit-metrics {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .pf-metric {
      display: flex;
      flex-direction: column;
    }
    .pf-metric.right {
      text-align: right;
    }
    .pf-metric span {
      font-size: 11.5px;
      color: #065f46;
      opacity: 0.85;
    }
    .pf-profit-card.warn .pf-metric span { color: #92400e; }
    .pf-profit-card.danger .pf-metric span { color: #991b1b; }
    .pf-metric strong {
      font-size: 19px;
      font-weight: 800;
      color: #047857;
      letter-spacing: -0.02em;
    }
    .pf-profit-card.warn .pf-metric strong { color: #b45309; }
    .pf-profit-card.danger .pf-metric strong { color: #b91c1c; }
    .pf-margin-bar {
      width: 100%;
      height: 7px;
      border-radius: 999px;
      background: rgba(15, 23, 42, 0.08);
      overflow: hidden;
    }
    .pf-margin-fill {
      height: 100%;
      border-radius: 999px;
      background: #10b981;
      transition: width 0.25s ease;
    }
    .pf-profit-card.warn .pf-margin-fill { background: #f59e0b; }
    .pf-profit-card.danger .pf-margin-fill { background: #ef4444; }
    .pf-wholesale-note {
      display: flex;
      justify-content: space-between;
      font-size: 11.5px;
      color: #065f46;
      padding-top: 8px;
      border-top: 1px dashed rgba(6, 95, 70, 0.2);
    }
    .pf-profit-empty {
      margin: 0;
      font-size: 12px;
      line-height: 1.5;
      color: #64748b;
    }

    /* ─── Footer ──────────────────────────────────────────── */
    .pf-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 14px 24px;
      background: #ffffff;
      border-top: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    .pf-footer-status {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 12.5px;
      font-weight: 500;
      color: #64748b;
    }
    .pf-footer-status mat-icon {
      font-size: 17px;
      width: 17px;
      height: 17px;
      color: #94a3b8;
    }
    .pf-footer-status.ready {
      color: #059669;
    }
    .pf-footer-status.ready mat-icon {
      color: #10b981;
    }
    .pf-footer-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .pf-btn-cancel {
      border-color: #cbd5e1 !important;
      color: #475569 !important;
      border-radius: 10px !important;
      height: 40px;
      padding: 0 18px !important;
      font-weight: 600 !important;
    }
    .pf-btn-save {
      background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%) !important;
      color: #ffffff !important;
      border-radius: 10px !important;
      height: 40px;
      padding: 0 22px !important;
      font-weight: 600 !important;
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.28);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .pf-btn-save.edit {
      background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%) !important;
      box-shadow: 0 6px 16px rgba(217, 119, 6, 0.28);
    }
    .pf-btn-save:disabled {
      opacity: 0.55;
      box-shadow: none;
    }
    .pf-btn-spinner {
      margin-right: 4px;
    }

    /* ─── Responsive ──────────────────────────────────────── */
    @media (max-width: 880px) {
      .pf-grid {
        grid-template-columns: 1fr;
      }
      .pf-side-col {
        position: static;
      }
    }
    @media (max-width: 600px) {
      .pf-header,
      .pf-body,
      .pf-footer {
        padding-left: 14px;
        padding-right: 14px;
      }
      .pf-row-2,
      .pf-toggle-grid.two-cols {
        grid-template-columns: 1fr;
      }
      .pf-footer {
        flex-direction: column;
        align-items: stretch;
      }
      .pf-footer-actions {
        display: grid;
        grid-template-columns: 1fr 1.4fr;
      }
    }

    /* ─── Dark Mode ───────────────────────────────────────── */
    :host-context(.dark-mode) .pf-shell {
      background: #0f172a;
      color: #f1f5f9;
    }
    :host-context(.dark-mode) .pf-header,
    :host-context(.dark-mode) .pf-footer,
    :host-context(.dark-mode) .pf-card,
    :host-context(.dark-mode) .pf-preview-card,
    :host-context(.dark-mode) .pf-profit-card.empty {
      background: #1e293b;
      border-color: #334155;
    }
    :host-context(.dark-mode) .pf-card-head,
    :host-context(.dark-mode) .pf-image-input-wrap {
      border-color: #334155;
    }
    :host-context(.dark-mode) .pf-title-row h2,
    :host-context(.dark-mode) .pf-card-title-wrap h3,
    :host-context(.dark-mode) .pf-preview-name,
    :host-context(.dark-mode) .pf-preview-sell,
    :host-context(.dark-mode) .pf-flow-pill strong,
    :host-context(.dark-mode) .pf-toggle-text strong {
      color: #f8fafc;
    }
    :host-context(.dark-mode) .pf-subtitle,
    :host-context(.dark-mode) .pf-card-title-wrap p,
    :host-context(.dark-mode) .pf-preview-codes,
    :host-context(.dark-mode) .pf-preview-uom,
    :host-context(.dark-mode) .pf-toggle-text span,
    :host-context(.dark-mode) .pf-footer-status {
      color: #94a3b8;
    }
    :host-context(.dark-mode) .pf-price-flow,
    :host-context(.dark-mode) .pf-toggle-tile,
    :host-context(.dark-mode) .pf-req-tag,
    :host-context(.dark-mode) .pf-chip.subtle,
    :host-context(.dark-mode) .pf-close-btn {
      background: #0f172a;
      border-color: #334155;
      color: #cbd5e1;
    }
    :host-context(.dark-mode) .pf-toggle-tile.active {
      background: rgba(37, 99, 235, 0.16);
      border-color: rgba(96, 165, 250, 0.5);
    }
    :host-context(.dark-mode) .pf-media-box {
      background: #0f172a;
      border-color: #334155;
    }
    :host-context(.dark-mode) .pf-upload-circle {
      background: #1e293b;
      border-color: #334155;
      color: #60a5fa;
    }
    :host-context(.dark-mode) .pf-media-placeholder span {
      color: #e2e8f0;
    }
    :host-context(.dark-mode) .pf-img-mode-switch {
      background: #0f172a;
    }
    :host-context(.dark-mode) .pf-mode-btn.active {
      background: #1e293b;
      color: #60a5fa;
    }
    :host-context(.dark-mode) .pf-upload-btn {
      background: rgba(37, 99, 235, 0.16);
      border-color: rgba(96, 165, 250, 0.4);
      color: #93c5fd;
    }
    :host-context(.dark-mode) .pf-file-meta {
      background: rgba(16, 185, 129, 0.14);
      border-color: rgba(16, 185, 129, 0.35);
    }
    :host-context(.dark-mode) .pf-profit-card {
      background: rgba(16, 185, 129, 0.12);
      border-color: rgba(16, 185, 129, 0.3);
    }
    :host-context(.dark-mode) .pf-profit-card.warn {
      background: rgba(245, 158, 11, 0.12);
      border-color: rgba(245, 158, 11, 0.3);
    }
    :host-context(.dark-mode) .pf-profit-card.danger {
      background: rgba(239, 68, 68, 0.12);
      border-color: rgba(239, 68, 68, 0.3);
    }
    :host-context(.dark-mode) .pf-profit-title,
    :host-context(.dark-mode) .pf-metric span,
    :host-context(.dark-mode) .pf-metric strong,
    :host-context(.dark-mode) .pf-wholesale-note {
      color: #6ee7b7;
    }
    :host-context(.dark-mode) .pf-btn-cancel {
      border-color: #475569 !important;
      color: #cbd5e1 !important;
    }
  `]
})
export class ProductFormComponent implements OnInit {

  form: FormGroup;
  saving = false;
  isEdit = false;
  imageLoadError = false;
  imageSourceMode: 'upload' | 'url' = 'upload';
  isDragging = false;
  processingImage = false;
  selectedImageName = '';
  selectedImageSize = '';

  categories: any[] = [];
  brands: any[] = [];
  uoms: any[] = [];
  suppliers: any[] = [];

  readonly totalRequiredFields = 7;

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
      costPrice: [p?.costPrice ?? 0, [Validators.required, Validators.min(0)]],
      sellingPrice: [p?.sellingPrice ?? 0, [Validators.required, Validators.min(0.01)]],
      wholesalePrice: [p?.wholesalePrice || null],
      mrp: [p?.mrp || null],
      currentStockQty: [p?.currentStockQty ?? 0, [Validators.required, Validators.min(0)]],
      reorderLevel: [p?.reorderLevel || 0, [Validators.min(0)]],
      hasExpiry: [p?.hasExpiry || false],
      isActive: [p?.isActive ?? true]
    });

    this.form.get('imageUrl')?.valueChanges.subscribe(() => {
      this.imageLoadError = false;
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

  get isBase64Image(): boolean {
    const val = (this.form.get('imageUrl')?.value || '').trim();
    return val.startsWith('data:image/');
  }

  get hasValidImagePreview(): boolean {
    const url = (this.form.get('imageUrl')?.value || '').trim();
    return url.length > 0 && !this.imageLoadError;
  }

  triggerFilePicker(input: HTMLInputElement): void {
    input.value = '';
    input.click();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.handleImageFile(file);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
  }

  onFileDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      this.handleImageFile(file);
    }
  }

  private handleImageFile(file: File): void {
    if (!file.type.startsWith('image/')) {
      this.toast.warning('Please select a valid image file (PNG, JPG, WebP, GIF).');
      return;
    }
    const maxRawBytes = 10 * 1024 * 1024;
    if (file.size > maxRawBytes) {
      this.toast.warning('Image must be smaller than 10 MB.');
      return;
    }

    this.processingImage = true;
    this.imageSourceMode = 'upload';
    this.imageLoadError = false;

    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      this.compressImage(src, file.type).then(dataUrl => {
        this.form.get('imageUrl')?.setValue(dataUrl);
        this.form.get('imageUrl')?.markAsDirty();
        this.selectedImageName = file.name;
        this.selectedImageSize = this.formatBytes(this.estimateDataUrlBytes(dataUrl));
        this.processingImage = false;
      }).catch(() => {
        this.form.get('imageUrl')?.setValue(src);
        this.form.get('imageUrl')?.markAsDirty();
        this.selectedImageName = file.name;
        this.selectedImageSize = this.formatBytes(file.size);
        this.processingImage = false;
      });
    };
    reader.onerror = () => {
      this.processingImage = false;
      this.toast.error('Failed to read the selected image file.');
    };
    reader.readAsDataURL(file);
  }

  private compressImage(src: string, mimeType: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas not supported'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const preferredMime = mimeType === 'image/png' ? 'image/webp' : 'image/jpeg';
        const output = canvas.toDataURL(preferredMime, 0.82);
        resolve(output || src);
      };
      img.onerror = () => reject(new Error('Image load failed'));
      img.src = src;
    });
  }

  private estimateDataUrlBytes(dataUrl: string): number {
    const base64 = dataUrl.split(',')[1] || '';
    return Math.round((base64.length * 3) / 4);
  }

  private formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  onImageError(): void {
    this.imageLoadError = true;
  }

  clearImage(): void {
    this.form.get('imageUrl')?.setValue('');
    this.imageLoadError = false;
    this.selectedImageName = '';
    this.selectedImageSize = '';
  }

  get selectedCategoryName(): string {
    const id = this.form.get('categoryId')?.value;
    return this.categories.find(c => c.categoryId === id)?.categoryName || '';
  }

  get selectedBrandName(): string {
    const id = this.form.get('brandId')?.value;
    return this.brands.find(b => b.brandId === id)?.brandName || '';
  }

  get selectedUomName(): string {
    const id = this.form.get('uomId')?.value;
    return this.uoms.find(u => u.uomId === id)?.uomName || '';
  }

  get selectedSupplierName(): string {
    const id = this.form.get('supplierId')?.value;
    return this.suppliers.find(s => s.supplierId === id)?.supplierName || '';
  }

  get stockStatus(): { label: string; cls: string } {
    const qty = Number(this.form.get('currentStockQty')?.value) || 0;
    const reorder = Number(this.form.get('reorderLevel')?.value) || 0;
    if (qty <= 0) return { label: 'Out of Stock', cls: 'out' };
    if (reorder > 0 && qty <= reorder) return { label: 'Low Stock', cls: 'low' };
    return { label: `${qty} In Stock`, cls: 'in' };
  }

  get profit(): number {
    const cost = Number(this.form.get('costPrice')?.value) || 0;
    const sell = Number(this.form.get('sellingPrice')?.value) || 0;
    return sell - cost;
  }

  get profitPercent(): number {
    const cost = Number(this.form.get('costPrice')?.value) || 0;
    const sell = Number(this.form.get('sellingPrice')?.value) || 0;
    if (cost === 0) return 0;
    return Math.round(((sell - cost) / cost) * 100);
  }

  get wholesaleProfit(): number | null {
    const cost = Number(this.form.get('costPrice')?.value) || 0;
    const wholesale = Number(this.form.get('wholesalePrice')?.value);
    if (!wholesale || cost <= 0) return null;
    return wholesale - cost;
  }

  get marginStatus(): 'healthy' | 'low' | 'loss' {
    const cost = Number(this.form.get('costPrice')?.value) || 0;
    const sell = Number(this.form.get('sellingPrice')?.value) || 0;
    if (sell > 0 && cost > 0 && sell < cost) return 'loss';
    if (this.profitPercent < 10) return 'low';
    return 'healthy';
  }

  get marginStatusLabel(): string {
    if (this.marginStatus === 'loss') return 'Loss';
    if (this.marginStatus === 'low') return 'Slim';
    return this.profitPercent >= 30 ? 'Strong' : 'Healthy';
  }

  get marginBarWidth(): number {
    if (this.profitPercent <= 0) return 8;
    return Math.min(100, Math.max(12, this.profitPercent));
  }

  get priceIssue(): string {
    const cost = Number(this.form.get('costPrice')?.value) || 0;
    const sell = Number(this.form.get('sellingPrice')?.value) || 0;
    const mrp = Number(this.form.get('mrp')?.value) || 0;
    if (sell > 0 && sell < cost) return 'Selling price cannot be less than cost price.';
    if (mrp > 0 && sell > mrp) return 'Selling price cannot exceed MRP.';
    return '';
  }

  get requiredFilledCount(): number {
    const fields = ['productName', 'categoryId', 'brandId', 'uomId', 'supplierId', 'costPrice', 'sellingPrice'];
    return fields.filter(f => this.form.get(f)?.valid).length;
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
