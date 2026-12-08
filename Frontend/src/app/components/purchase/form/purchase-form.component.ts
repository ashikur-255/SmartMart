// purchase-form.component.ts
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatTableModule, MatTable } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { MasterService } from '../../../core/services/master.service';
import { ProductService } from '../../../core/services/product.service';
import { PurchaseService } from '../../../core/services/purchase.service';

interface PurchaseItem {
  productId: number;
  productName: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  expiryDate?: string;
  hasExpiry: boolean;
  currentStockQty?: number;
}

@Component({
  selector: 'app-purchase-form',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatAutocompleteModule,
    MatTableModule, MatCheckboxModule, MatDividerModule,
    MatProgressSpinnerModule, MatTooltipModule
  ],
  templateUrl: './purchase-form.component.html',
  styleUrls: ['./purchase-form.component.css']
})
export class PurchaseFormComponent implements OnInit {

  @ViewChild(MatTable) table!: MatTable<any>;

  // ─── Data ──────────────────────────────────────────────
  suppliers: any[] = [];
  products: any[] = [];
  loadingSuppliers = true;
  loadingProducts = true;

  // ─── Form Fields ────────────────────────────────────────
  supplierId = 0;
  selectedSupplier: any = null;
  supplierSearch = '';
  discountAmount = 0;
  paidAmount = 0;

  items: PurchaseItem[] = [];

  // ─── New Item Input ────────────────────────────────────
  selectedProductId = 0;
  productSearch = '';
  newQty = 1;
  newCost = 0;
  newExpiry = '';
  today = new Date().toISOString().split('T')[0];

  // ─── State ─────────────────────────────────────────────
  saving = false;

  // ─── Table Columns ──────────────────────────────────────
  displayedColumns = ['name', 'qty', 'cost', 'expiry', 'total', 'remove'];

  constructor(
    private purchaseSvc: PurchaseService,
    private masterSvc: MasterService,
    private productSvc: ProductService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSuppliers();
    this.loadProducts();
    this.newExpiry = this.today;
  }

  // ─── Load Suppliers ─────────────────────────────────────
  loadSuppliers(): void {
    this.loadingSuppliers = true;
    this.masterSvc.getSuppliers().subscribe({
      next: r => {
        this.loadingSuppliers = false;
        if (r.success) this.suppliers = r.data;
        else this.toast.error('Failed to load suppliers.');
      },
      error: () => {
        this.loadingSuppliers = false;
        this.toast.error('Error loading suppliers.');
      }
    });
  }

  // ─── Load Products ──────────────────────────────────────
  loadProducts(): void {
    this.loadingProducts = true;
    this.productSvc.getAll().subscribe({
      next: r => {
        this.loadingProducts = false;
        if (r.success) this.products = r.data;
        else this.toast.error('Failed to load products.');
      },
      error: () => {
        this.loadingProducts = false;
        this.toast.error('Error loading products.');
      }
    });
  }

  // ─── Dynamic Supplier & Product Filtering ──────────────
  get filteredSuppliers(): any[] {
    const q = (typeof this.supplierSearch === 'string' ? this.supplierSearch : this.selectedSupplier?.supplierName || '')
      .trim()
      .toLowerCase();
    if (!q || (this.selectedSupplier && q === (this.selectedSupplier.supplierName || '').toLowerCase())) {
      return this.suppliers;
    }
    return this.suppliers.filter(s =>
      (s.supplierName || '').toLowerCase().includes(q) ||
      (s.phone || '').toLowerCase().includes(q) ||
      (s.email || '').toLowerCase().includes(q) ||
      (s.address || '').toLowerCase().includes(q)
    );
  }

  get filteredProducts(): any[] {
    const selected = this.selectedProduct;
    const q = (typeof this.productSearch === 'string' ? this.productSearch : selected?.productName || '')
      .trim()
      .toLowerCase();
    if (!q || (selected && q === (selected.productName || '').toLowerCase())) {
      return this.products;
    }
    return this.products.filter(p =>
      (p.productName || '').toLowerCase().includes(q) ||
      (p.barcode || '').toLowerCase().includes(q) ||
      (p.categoryName || '').toLowerCase().includes(q) ||
      (p.brandName || '').toLowerCase().includes(q)
    );
  }

  displaySupplier = (val: any): string => {
    if (!val) return '';
    return typeof val === 'string' ? val : (val.supplierName || '');
  };

  displayProduct = (val: any): string => {
    if (!val) return '';
    return typeof val === 'string' ? val : (val.productName || '');
  };

  onSupplierSearchChange(val: any): void {
    if (typeof val !== 'string') return;
    if (this.selectedSupplier && val.trim().toLowerCase() !== (this.selectedSupplier.supplierName || '').trim().toLowerCase()) {
      this.supplierId = 0;
      this.selectedSupplier = null;
    }
  }

  onSupplierSelected(s: any): void {
    if (!s) return;
    this.supplierId = s.supplierId;
    this.selectedSupplier = s;
    this.supplierSearch = s.supplierName || '';
  }

  clearSupplier(): void {
    this.supplierId = 0;
    this.selectedSupplier = null;
    this.supplierSearch = '';
  }

  onProductSearchChange(val: any): void {
    if (typeof val !== 'string') return;
    const selected = this.selectedProduct;
    if (selected && val.trim().toLowerCase() !== (selected.productName || '').trim().toLowerCase()) {
      this.selectedProductId = 0;
      this.newCost = 0;
    }
  }

  onProductSelected(p: any): void {
    if (!p) return;
    this.selectedProductId = p.productId;
    this.productSearch = p.productName || '';
    this.onProductChange();
  }

  clearProduct(): void {
    this.selectedProductId = 0;
    this.productSearch = '';
    this.newQty = 1;
    this.newCost = 0;
    this.newExpiry = this.today;
  }

  isInCart(productId: number): boolean {
    return this.items.some(i => i.productId === productId);
  }

  // ─── Selected Product ──────────────────────────────────
  get selectedProduct(): any {
    return this.products.find(p => p.productId === this.selectedProductId);
  }

  // ─── On Product Change ──────────────────────────────────
  onProductChange(): void {
    const p = this.selectedProduct;
    if (p) {
      this.newCost = p.costPrice || 0;
      this.newExpiry = this.today;
    } else {
      this.newCost = 0;
    }
  }

  // ─── Add Item to Cart ──────────────────────────────────
  addItem(): void {
    if (!this.selectedProductId) {
      this.toast.warning('Please select a product.');
      return;
    }

    if (!this.newQty || this.newQty <= 0) {
      this.toast.warning('Quantity must be greater than 0.');
      return;
    }

    if (!this.newCost || this.newCost <= 0) {
      this.toast.warning('Unit cost must be greater than 0.');
      return;
    }

    const p = this.selectedProduct;
    if (!p) {
      this.toast.error('Product not found.');
      return;
    }

    const exists = this.items.find(i => i.productId === this.selectedProductId);
    if (exists) {
      this.toast.warning(`${p.productName} is already in the list.`);
      return;
    }

    if (p.hasExpiry && !this.newExpiry) {
      this.toast.warning('Please enter expiry date for this product.');
      return;
    }

    const newItem: PurchaseItem = {
      productId: p.productId,
      productName: p.productName,
      quantity: this.newQty,
      unitCost: this.newCost,
      lineTotal: this.newQty * this.newCost,
      hasExpiry: p.hasExpiry,
      expiryDate: this.newExpiry || undefined,
      currentStockQty: p.currentStockQty || 0
    };

    this.items = [...this.items, newItem];
    
    if (this.table) {
      this.table.renderRows();
    }

    this.toast.success(`${p.productName} added to purchase.`);

    this.clearProduct();
  }

  // ─── Remove Item ────────────────────────────────────────
  removeItem(index: number): void {
    const removed = this.items[index];
    this.items = this.items.filter((_, i) => i !== index);
    if (this.table) {
      this.table.renderRows();
    }
    this.toast.info(`${removed.productName} removed.`);
  }

  // ─── Recalculate Line Total ─────────────────────────────
  recalc(item: PurchaseItem): void {
    if (item.quantity < 1) item.quantity = 1;
    if (item.unitCost < 0) item.unitCost = 0;
    item.lineTotal = item.quantity * item.unitCost;
  }

  // ─── Aggregations ──────────────────────────────────────
  get subTotal(): number {
    return this.items.reduce((sum, item) => sum + item.lineTotal, 0);
  }

  get grandTotal(): number {
    const total = this.subTotal - (this.discountAmount || 0);
    return Math.max(0, total);
  }

  get dueAmount(): number {
    return Math.max(0, this.grandTotal - (this.paidAmount || 0));
  }

  // ─── Validation Helpers ────────────────────────────────
  isDiscountValid(): boolean {
    return this.discountAmount <= this.subTotal;
  }

  isPaidValid(): boolean {
    return this.paidAmount <= this.grandTotal;
  }

  // ─── Clamp Discount ────────────────────────────────────
  clampDiscount(): void {
    if (this.discountAmount > this.subTotal) {
      this.discountAmount = this.subTotal;
      this.toast.warning('Discount cannot exceed subtotal. Adjusted.');
    }
  }

  // ─── Validate Paid ────────────────────────────────────
  validatePaid(): void {
    if (this.paidAmount > this.grandTotal) {
      this.paidAmount = this.grandTotal;
      this.toast.warning('Paid amount cannot exceed grand total. Adjusted.');
    }
  }

  // ─── Save Purchase ──────────────────────────────────────
  save(): void {
    if (!this.supplierId) {
      this.toast.warning('Please select a supplier.');
      return;
    }
    if (this.items.length === 0) {
      this.toast.warning('Please add at least one product.');
      return;
    }
    if (!this.isDiscountValid()) {
      this.toast.warning('Discount cannot exceed subtotal.');
      return;
    }
    if (!this.isPaidValid()) {
      this.toast.warning('Paid amount cannot exceed grand total.');
      return;
    }

    this.saving = true;

    const dto = {
      supplierId: this.supplierId,
      discountAmount: this.discountAmount || 0,
      paidAmount: this.paidAmount || 0,
      items: this.items.map(i => ({
        productId: i.productId,
        quantity: i.quantity,
        unitCost: i.unitCost,
        expiryDate: i.expiryDate || null
      }))
    };

    this.purchaseSvc.create(dto).subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(`Purchase completed! PO: ${r.data.purchaseNo}`);
          this.router.navigate(['/purchase']);
        } else {
          this.toast.error(r.message || 'Purchase failed.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to complete purchase. Please try again.');
      }
    });
  }

  setFullPaid(): void {
    this.paidAmount = this.grandTotal;
  }

  setZeroPaid(): void {
    this.paidAmount = 0;
  }

  // ─── Cancel ─────────────────────────────────────────────
  async cancel(): Promise<void> {
    if (this.items.length > 0) {
      const ok = await this.confirmService.ask({
        title: 'Discard Purchase Draft?',
        message: 'You have items in your purchase cart. Leaving will discard this draft.',
        confirmText: 'Discard',
        cancelText: 'Keep Editing',
        type: 'warning'
      });
      if (!ok) return;
    }
    this.router.navigate(['/purchase']);
  }

  // ─── TrackBy ────────────────────────────────────────────
  trackByItem(index: number, item: PurchaseItem): number {
    return item.productId;
  }
}