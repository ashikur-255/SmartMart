// product-list.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { ProductService } from '../../../core/services/product.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';
import { Product } from '../../../models/product.model';
import { ProductFormComponent } from '../form/product-form.component';

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDialogModule, MatProgressSpinnerModule,
    MatTooltipModule, MatChipsModule
  ],
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.css']
})
export class ProductListComponent implements OnInit {

  allProducts: Product[] = [];
  filtered: Product[] = [];
  loading = true;
  search = '';
  supplierFilter = 'all';

  suppliers: { id: number; name: string }[] = [];
  displayedColumns = ['image', 'name', 'category', 'brand', 'supplier', 'cost', 'sell', 'stock', 'status', 'actions'];

  constructor(
    private productSvc: ProductService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private dialog: MatDialog,
    private exportService: ExportService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.load();
    if (this.route.snapshot.queryParams['open'] === 'new') {
      this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      setTimeout(() => this.openForm(), 150);
    }
  }

  load(): void {
    this.loading = true;
    this.productSvc.getAll().subscribe({
      next: r => {
        this.loading = false;
        this.allProducts = r.success ? r.data : [];
        this.buildSupplierList();
        this.filterData();
      },
      error: () => { 
        this.loading = false; 
        this.toast.error('Failed to load products.'); 
      }
    });
  }

  private buildSupplierList(): void {
    const map = new Map<number, string>();
    this.allProducts.forEach(p => {
      if (p.supplierId && p.supplierName) {
        map.set(p.supplierId, p.supplierName);
      }
    });
    this.suppliers = Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }

  filterData(): void {
    let result = [...this.allProducts];
    
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      result = result.filter(p =>
        p.productName.toLowerCase().includes(kw) ||
        (p.barcode?.toLowerCase().includes(kw) ?? false) ||
        p.categoryName.toLowerCase().includes(kw) ||
        p.brandName.toLowerCase().includes(kw) ||
        (p.supplierName?.toLowerCase().includes(kw) ?? false)
      );
    }
    
    if (this.supplierFilter !== 'all') {
      const id = parseInt(this.supplierFilter, 10);
      result = result.filter(p => p.supplierId === id);
    }
    
    this.filtered = result;
  }

  resetFilters(): void {
    this.search = '';
    this.supplierFilter = 'all';
    this.filterData();
  }

  openForm(product?: Product): void {
    const ref = this.dialog.open(ProductFormComponent, {
      width: 'min(95vw, 980px)',
      maxWidth: '95vw',
      maxHeight: '92vh',
      disableClose: true,
      panelClass: 'product-form-dialog',
      data: { product }
    });
    ref.afterClosed().subscribe(saved => {
      if (saved) this.load();
    });
  }

  async delete(p: Product): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Delete Product?',
      message: `Are you sure you want to delete "${p.productName}"?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });
    if (!confirmed) return;

    this.productSvc.delete(p.productId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Product deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Delete failed.');
        }
      },
      error: () => {
        this.toast.error('Failed to delete product.');
      }
    });
  }

  // ─── Summary Stats ──────────────────────────────
  get totalStockValue(): number {
    return this.allProducts.reduce((s, p) => s + (p.costPrice * p.currentStockQty), 0);
  }

  get lowStockCount(): number {
    return this.allProducts.filter(p => p.isLowStock).length;
  }

  get outOfStockCount(): number {
    return this.allProducts.filter(p => p.currentStockQty === 0).length;
  }

  get totalProducts(): number {
    return this.allProducts.length;
  }

  // ─── Export Methods ──────────────────────────────
  async exportPDF(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.allProducts;
    if (data.length === 0) {
      this.toast.warning('No products to export.');
      return;
    }
    const columns = [
      { key: 'productName', label: 'Product' },
      { key: 'barcode', label: 'Barcode' },
      { key: 'categoryName', label: 'Category' },
      { key: 'brandName', label: 'Brand' },
      { key: 'supplierName', label: 'Supplier' },
      { key: 'costPrice', label: 'Cost Price' },
      { key: 'sellingPrice', label: 'Sale Price' },
      { key: 'currentStockQty', label: 'Stock' },
      { key: 'isActive', label: 'Status' }
    ];
    const mappedData = data.map(p => ({
      ...p,
      isActive: p.isActive ? 'Active' : 'Inactive'
    }));
    await this.exportService.exportToPdf(mappedData, columns, 'Product List', 'ProductList');
  }

  async exportExcel(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.allProducts;
    if (data.length === 0) {
      this.toast.warning('No products to export.');
      return;
    }
    const columns = [
      { key: 'productName', label: 'Product' },
      { key: 'barcode', label: 'Barcode' },
      { key: 'categoryName', label: 'Category' },
      { key: 'brandName', label: 'Brand' },
      { key: 'supplierName', label: 'Supplier' },
      { key: 'costPrice', label: 'Cost Price' },
      { key: 'sellingPrice', label: 'Sale Price' },
      { key: 'currentStockQty', label: 'Stock' },
      { key: 'isActive', label: 'Status' }
    ];
    const mappedData = data.map(p => ({
      ...p,
      isActive: p.isActive ? 'Active' : 'Inactive'
    }));
    await this.exportService.exportToExcel(mappedData, columns, 'ProductList');
  }

  trackByProduct(index: number, product: Product): number {
    return product.productId;
  }
}