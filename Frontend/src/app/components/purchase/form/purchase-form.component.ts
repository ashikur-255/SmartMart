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
import { MatTableModule, MatTable } from '@angular/material/table';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastService } from '../../../core/services/toast.service';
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
    MatFormFieldModule, MatInputModule, MatSelectModule,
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
  discountAmount = 0;
  paidAmount = 0;

  items: PurchaseItem[] = [];

  // ─── New Item Input ────────────────────────────────────
  selectedProductId = 0;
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

    this.selectedProductId = 0;
    this.newQty = 1;
    this.newCost = 0;
    this.newExpiry = this.today;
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
          this.toast.success(`✅ Purchase completed! Invoice: ${r.data.purchaseNo}`);
          this.router.navigate(['/purchase']);
        } else {
          this.toast.error(r.message || 'Purchase failed.');
        }
      },
      error: () => {
        this.saving = false;
        this.toast.error('Something went wrong. Please try again.');
      }
    });
  }

  // ─── Cancel ─────────────────────────────────────────────
  cancel(): void {
    if (this.items.length > 0) {
      if (!confirm('You have items in the cart. Are you sure you want to leave?')) {
        return;
      }
    }
    this.router.navigate(['/purchase']);
  }

  // ─── TrackBy ────────────────────────────────────────────
  trackByItem(index: number, item: PurchaseItem): number {
    return item.productId;
  }
}