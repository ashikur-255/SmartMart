// src/app/components/reports/stock/stock-report.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatSelectModule } from '@angular/material/select';
import { MatExpansionModule } from '@angular/material/expansion';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { StockReportDto } from '../../../models/report.model';

@Component({
  selector: 'app-stock-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatInputModule,
    MatCheckboxModule, MatTooltipModule,
    MatChipsModule, MatDividerModule,
    MatSelectModule, MatExpansionModule
  ],
  templateUrl: './stock-report.component.html',
  styleUrls: ['./stock-report.component.css']
})
export class StockReportComponent implements OnInit {
  // ─── Data ────────────────────────────────────────────────────
  stocks: StockReportDto[] = [];
  filtered: StockReportDto[] = [];
  loading = false;
  search = '';
  showLowStockOnly = false;
  statusFilter: 'all' | 'optimal' | 'low' | 'out' | 'overstock' = 'all';
  sortBy: string = 'productName';
  sortOrder: 'asc' | 'desc' = 'asc';

  displayedColumns = ['name', 'category', 'stock', 'reorder', 'value', 'status'];

  // ─── Statistics ──────────────────────────────────────────────
  totalProducts = 0;
  totalStockValue = 0;
  lowStockCount = 0;
  outOfStockCount = 0;
  averageStock = 0;
  totalStockQuantity = 0;
  totalCostValue = 0;
  potentialRevenue = 0;
  potentialProfit = 0;
  totalStockEntries = 0;
  totalStockOut = 0;
  totalDamagedStock = 0;

  // ─── Expanded Rows ──────────────────────────────────────────
  expandedRows: Set<number> = new Set<number>();

  // ─── Export State ────────────────────────────────────────────
  isExporting = false;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    this.loadReport();
  }

  // ─── Data Loading ────────────────────────────────────────────

  loadReport(): void {
    this.loading = true;
    this.reportService.getStockReport().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.stocks = res.data;
          this.calculateStatistics();
          this.applyFilter();
          this.toast.success(`Loaded ${this.stocks.length} products.`);
        } else {
          this.toast.error(res.message || 'Failed to load stock.');
          this.stocks = [];
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Stock report error:', err);
        this.toast.error('Failed to load stock report.');
        this.stocks = [];
      }
    });
  }

  calculateStatistics(): void {
    this.totalProducts = this.stocks.length;
    this.totalStockValue = this.stocks.reduce((sum, p) => sum + (p.stockValue || 0), 0);
    this.lowStockCount = this.stocks.filter(p => p.isLowStock && p.currentStock > 0).length;
    this.outOfStockCount = this.stocks.filter(p => p.currentStock === 0).length;
    this.totalStockQuantity = this.stocks.reduce((sum, p) => sum + (p.currentStock || 0), 0);
    this.totalCostValue = this.stocks.reduce((sum, p) => sum + ((p.currentStock || 0) * (p.costPrice || 0)), 0);
    this.potentialRevenue = this.stocks.reduce((sum, p) => sum + ((p.currentStock || 0) * (p.sellingPrice || 0)), 0);
    this.potentialProfit = this.potentialRevenue - this.totalCostValue;
    this.averageStock = this.totalProducts > 0 ? this.totalStockQuantity / this.totalProducts : 0;
    
    // Stock history stats
    this.totalStockEntries = this.stocks.reduce((sum, p) => sum + (p.totalStockEntries || 0), 0);
    this.totalStockOut = this.stocks.reduce((sum, p) => sum + (p.totalStockOut || 0), 0);
    this.totalDamagedStock = this.stocks.reduce((sum, p) => sum + (p.damagedStock || 0), 0);
  }

  // ─── Filter & Sort ──────────────────────────────────────────

  applyFilter(): void {
    let data = [...this.stocks];
    
    // Filter by low stock
    if (this.showLowStockOnly) {
      data = data.filter(p => p.isLowStock || p.currentStock === 0);
    }

    if (this.statusFilter !== 'all') {
      data = data.filter(p => {
        const status = this.getStockStatus(p);
        if (this.statusFilter === 'optimal') return status === 'Optimal';
        if (this.statusFilter === 'low') return status === 'Low Stock';
        if (this.statusFilter === 'out') return status === 'Out of Stock';
        if (this.statusFilter === 'overstock') return status === 'Overstock';
        return true;
      });
    }
    
    // Filter by search term
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      data = data.filter(p =>
        (p.productName || '').toLowerCase().includes(kw) ||
        (p.barcode || '').toLowerCase().includes(kw) ||
        (p.categoryName || '').toLowerCase().includes(kw)
      );
    }
    
    // Sort data
    data.sort((a, b) => {
      let valA: any = a[this.sortBy as keyof StockReportDto];
      let valB: any = b[this.sortBy as keyof StockReportDto];
      
      if (valA === undefined || valA === null) valA = '';
      if (valB === undefined || valB === null) valB = '';
      
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      
      if (this.sortOrder === 'asc') {
        return valA > valB ? 1 : valA < valB ? -1 : 0;
      } else {
        return valA < valB ? 1 : valA > valB ? -1 : 0;
      }
    });
    
    this.filtered = data;
  }

  toggleSort(column: string): void {
    if (this.sortBy === column) {
      this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column;
      this.sortOrder = 'asc';
    }
    this.applyFilter();
  }

  // ─── Expand / Collapse ──────────────────────────────────────

  toggleHistoryRow(productId: number): void {
    if (this.expandedRows.has(productId)) {
      this.expandedRows.delete(productId);
    } else {
      this.expandedRows.add(productId);
    }
  }

  isRowExpanded(productId: number): boolean {
    return this.expandedRows.has(productId);
  }

  // ─── Helper Methods ──────────────────────────────────────────

  getStockStatus(item: StockReportDto): string {
    if (!item) return 'Unknown';
    if (item.currentStock === 0) return 'Out of Stock';
    if (item.isLowStock) return 'Low Stock';
    if (item.currentStock > (item.reorderLevel || 10) * 3) return 'Overstock';
    return 'Optimal';
  }

  getStatusColor(item: StockReportDto): string {
    if (!item) return '#94a3b8';
    if (item.currentStock === 0) return '#ef4444';
    if (item.isLowStock) return '#f59e0b';
    if (item.currentStock > (item.reorderLevel || 10) * 3) return '#3b82f6';
    return '#22c55e';
  }

  getStatusIcon(item: StockReportDto): string {
    if (!item) return 'info';
    if (item.currentStock === 0) return 'dangerous';
    if (item.isLowStock) return 'warning';
    if (item.currentStock > (item.reorderLevel || 10) * 3) return 'inventory_2';
    return 'check_circle';
  }

  getEntryTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      'Purchase': 'shopping_cart',
      'Adjustment': 'swap_horiz',
      'Return': 'undo',
      'Damage': 'warning',
      'Sale': 'receipt',
      'Transfer': 'swap_horiz'
    };
    return icons[type] || 'info';
  }

  getEntryTypeColor(type: string): string {
    const colors: Record<string, string> = {
      'Purchase': '#22c55e',
      'Adjustment': '#3b82f6',
      'Return': '#f59e0b',
      'Damage': '#ef4444',
      'Sale': '#8b5cf6',
      'Transfer': '#06b6d4'
    };
    return colors[type] || '#64748b';
  }

  // ─── Export Methods ──────────────────────────────────────────

  getExportData(): any[] {
    return this.filtered.map(p => ({
      'Product': p.productName || '',
      'Category': p.categoryName || '-',
      'Brand': p.brandName || '-',
      'Barcode': p.barcode || '-',
      'Current Stock': p.currentStock || 0,
      'Reorder Level': p.reorderLevel || 0,
      'Stock Value (Tk)': p.stockValue || 0,
      'Last Entry Date': p.lastStockEntryDate || '-',
      'Last Entry By': p.lastStockEntryBy || '-',
      'Status': this.getStockStatus(p)
    }));
  }

  async exportPDF(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    
    this.isExporting = true;
    const columns: ExportColumn[] = [
      { key: 'Product', label: 'Product' },
      { key: 'Category', label: 'Category' },
      { key: 'Brand', label: 'Brand' },
      { key: 'Barcode', label: 'Barcode' },
      { key: 'Current Stock', label: 'Stock' },
      { key: 'Reorder Level', label: 'Reorder' },
      { key: 'Stock Value (Tk)', label: 'Value (Tk)' },
      { key: 'Last Entry Date', label: 'Last Entry' },
      { key: 'Last Entry By', label: 'Entry By' },
      { key: 'Status', label: 'Status' }
    ];
    
    try {
      await this.exportService.exportToPdf(
        this.getExportData(), 
        columns, 
        'Stock Report',
        'Stock_Report'
      );
    } catch (error) {
      this.toast.error('Failed to export PDF.');
    } finally {
      this.isExporting = false;
    }
  }

  async exportExcel(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    
    this.isExporting = true;
    const columns: ExportColumn[] = [
      { key: 'Product', label: 'Product' },
      { key: 'Category', label: 'Category' },
      { key: 'Brand', label: 'Brand' },
      { key: 'Barcode', label: 'Barcode' },
      { key: 'Current Stock', label: 'Stock' },
      { key: 'Reorder Level', label: 'Reorder' },
      { key: 'Stock Value (Tk)', label: 'Value (Tk)' },
      { key: 'Last Entry Date', label: 'Last Entry' },
      { key: 'Last Entry By', label: 'Entry By' },
      { key: 'Status', label: 'Status' }
    ];
    
    try {
      await this.exportService.exportToExcel(
        this.getExportData(), 
        columns, 
        'Stock_Report'
      );
    } catch (error) {
      this.toast.error('Failed to export Excel.');
    } finally {
      this.isExporting = false;
    }
  }

  async exportCSV(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    
    this.isExporting = true;
    const columns: ExportColumn[] = [
      { key: 'Product', label: 'Product' },
      { key: 'Category', label: 'Category' },
      { key: 'Brand', label: 'Brand' },
      { key: 'Barcode', label: 'Barcode' },
      { key: 'Current Stock', label: 'Stock' },
      { key: 'Reorder Level', label: 'Reorder' },
      { key: 'Stock Value (Tk)', label: 'Value (Tk)' },
      { key: 'Last Entry Date', label: 'Last Entry' },
      { key: 'Last Entry By', label: 'Entry By' },
      { key: 'Status', label: 'Status' }
    ];
    
    try {
      this.exportService.exportToCsv(
        this.getExportData(), 
        columns, 
        'Stock_Report'
      );
    } catch (error) {
      this.toast.error('Failed to export CSV.');
    } finally {
      this.isExporting = false;
    }
  }
}