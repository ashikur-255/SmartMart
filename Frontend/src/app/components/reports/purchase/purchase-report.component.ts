// src/app/components/reports/purchase/purchase-report.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { 
  PurchaseReportDto,
  PurchaseDetailReportDto,
  SupplierPurchaseSummaryDto
} from '../../../models/report.model';

@Component({
  selector: 'app-purchase-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule,
    MatProgressSpinnerModule, MatTableModule,
    MatDividerModule, MatChipsModule, MatTooltipModule,
    MatProgressBarModule
  ],
  templateUrl: './purchase-report.component.html',
  styleUrls: ['./purchase-report.component.css']
})
export class PurchaseReportComponent implements OnInit {
  
  // ─── Data ────────────────────────────────────────────────────
  data: PurchaseReportDto | null = null;
  loading = false;
  fromDate: string = '';
  toDate: string = '';
  search: string = '';
  statusFilter: string = 'all';
  activePreset: string = 'month';
  filteredItems: PurchaseDetailReportDto[] = [];
  
  // ─── Table Columns ──────────────────────────────────────────
  displayedColumns = ['purchaseNo', 'supplierName', 'purchaseDate', 'grandTotal', 'paidAmount', 'dueAmount', 'status'];

  // ─── Statistics ──────────────────────────────────────────────
  totalPurchases = 0;
  totalAmount = 0;
  totalPaid = 0;
  totalDue = 0;
  supplierCount = 0;
  avgPurchaseAmount = 0;
  paymentRate = 0;

  // ─── Expanded Rows ──────────────────────────────────────────
  expandedRows: Set<number> = new Set<number>();

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    this.fromDate = this.formatDate(firstDay);
    this.toDate = this.formatDate(today);
    this.loadReport();
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  setPreset(preset: 'today' | 'week' | 'month' | 'lastMonth'): void {
    this.activePreset = preset;
    const today = new Date();
    if (preset === 'today') {
      this.fromDate = this.formatDate(today);
      this.toDate = this.formatDate(today);
    } else if (preset === 'week') {
      const s = new Date(today);
      s.setDate(today.getDate() - 6);
      this.fromDate = this.formatDate(s);
      this.toDate = this.formatDate(today);
    } else if (preset === 'month') {
      this.fromDate = this.formatDate(new Date(today.getFullYear(), today.getMonth(), 1));
      this.toDate = this.formatDate(today);
    } else {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      this.fromDate = this.formatDate(start);
      this.toDate = this.formatDate(end);
    }
    this.loadReport();
  }

  resetFilters(): void {
    this.search = '';
    this.statusFilter = 'all';
    this.setPreset('month');
  }

  // ─── Load Report ─────────────────────────────────────────────
  loadReport(): void {
    if (!this.fromDate || !this.toDate) {
      this.toast.warning('Please select both dates.');
      return;
    }

    this.loading = true;
    this.reportService.getPurchaseReport(this.fromDate, this.toDate).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res.success && res.data) {
          // ✅ Direct assignment - res.data is already PurchaseReportDto
          this.data = {
            fromDate: res.data.fromDate || '',
            toDate: res.data.toDate || '',
            totalPurchases: res.data.totalPurchases || 0,
            totalAmount: res.data.totalAmount || 0,
            totalPaid: res.data.totalPaid || 0,
            totalDue: res.data.totalDue || 0,
            totalSuppliers: res.data.totalSuppliers || 0,
            averagePurchaseAmount: res.data.averagePurchaseAmount || 0,
            supplierSummary: res.data.supplierSummary || [],
            items: res.data.items || []
          };
          
          // ✅ Set filtered items with null check
          this.filteredItems = this.data.items ? [...this.data.items] : [];
          
          // ✅ Calculate statistics
          this.calculateStatistics();
          
          // ✅ Apply filter
          this.applyFilter();
          
          const count = this.data.items ? this.data.items.length : 0;
          this.toast.success(`Loaded ${count} purchase records.`);
        } else {
          this.toast.error(res.message || 'Failed to load report.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Network error.');
      }
    });
  }

  calculateStatistics(): void {
    if (!this.data) return;
    
    this.totalPurchases = this.data.totalPurchases || 0;
    this.totalAmount = this.data.totalAmount || 0;
    this.totalPaid = this.data.totalPaid || 0;
    this.totalDue = this.data.totalDue || 0;
    this.supplierCount = this.data.totalSuppliers || 0;
    this.avgPurchaseAmount = this.data.averagePurchaseAmount || 0;
    this.paymentRate = this.totalAmount > 0 ? (this.totalPaid / this.totalAmount) * 100 : 0;
  }

  applyFilter(): void {
    if (!this.data || !this.data.items) {
      this.filteredItems = [];
      return;
    }

    let items = [...this.data.items];

    if (this.statusFilter !== 'all') {
      items = items.filter(item => (item.status || '').toLowerCase() === this.statusFilter);
    }

    if (this.search.trim()) {
      const kw = this.search.toLowerCase().trim();
      items = items.filter(item =>
        (item.purchaseNo || '').toLowerCase().includes(kw) ||
        (item.supplierName || '').toLowerCase().includes(kw) ||
        (item.status || '').toLowerCase().includes(kw)
      );
    }

    this.filteredItems = items;
  }

  // ─── Expand / Collapse ──────────────────────────────────────

  toggleRow(purchaseId: number): void {
    if (this.expandedRows.has(purchaseId)) {
      this.expandedRows.delete(purchaseId);
    } else {
      this.expandedRows.add(purchaseId);
    }
  }

  isRowExpanded(purchaseId: number): boolean {
    return this.expandedRows.has(purchaseId);
  }

  // ─── Helper Methods ──────────────────────────────────────────

  getStatusBadge(status: string): string {
    const map: Record<string, string> = {
      'Paid': 'paid',
      'Partial': 'partial',
      'Due': 'due',
      'Pending': 'pending',
      'Received': 'received',
      'Cancelled': 'cancelled'
    };
    return map[status] || '';
  }

  getStatusIcon(status: string): string {
    const map: Record<string, string> = {
      'Paid': 'check_circle',
      'Partial': 'pending',
      'Due': 'warning',
      'Pending': 'hourglass_empty',
      'Received': 'inbox',
      'Cancelled': 'cancel'
    };
    return map[status] || 'info';
  }

  // ─── TrackBy Functions ──────────────────────────────────────
  
  trackByPurchaseId(index: number, item: PurchaseDetailReportDto): number {
    return item.purchaseId || index;
  }

  trackByProductId(index: number, item: any): number {
    return item.productId || index;
  }

  // ─── Export Methods ──────────────────────────────────────────

  getExportData(): any[] {
    return this.filteredItems.map(item => ({
      'Purchase No': item.purchaseNo || '',
      'Supplier': item.supplierName || '',
      'Date': item.purchaseDate ? new Date(item.purchaseDate).toLocaleDateString() : '',
      'Total (Tk)': item.grandTotal || 0,
      'Paid (Tk)': item.paidAmount || 0,
      'Due (Tk)': item.dueAmount || 0,
      'Status': item.status || ''
    }));
  }

  async exportPDF(): Promise<void> {
    if (this.filteredItems.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    
    const columns: ExportColumn[] = [
      { key: 'Purchase No', label: 'Purchase No' },
      { key: 'Supplier', label: 'Supplier' },
      { key: 'Date', label: 'Date' },
      { key: 'Total (Tk)', label: 'Total' },
      { key: 'Paid (Tk)', label: 'Paid' },
      { key: 'Due (Tk)', label: 'Due' },
      { key: 'Status', label: 'Status' }
    ];
    
    await this.exportService.exportToPdf(
      this.getExportData(), 
      columns, 
      `Purchase Report (${this.fromDate} - ${this.toDate})`,
      'Purchase_Report'
    );
  }

  async exportExcel(): Promise<void> {
    if (this.filteredItems.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    
    const columns: ExportColumn[] = [
      { key: 'Purchase No', label: 'Purchase No' },
      { key: 'Supplier', label: 'Supplier' },
      { key: 'Date', label: 'Date' },
      { key: 'Total (Tk)', label: 'Total' },
      { key: 'Paid (Tk)', label: 'Paid' },
      { key: 'Due (Tk)', label: 'Due' },
      { key: 'Status', label: 'Status' }
    ];
    
    await this.exportService.exportToExcel(
      this.getExportData(), 
      columns, 
      'Purchase_Report'
    );
  }

  async exportCSV(): Promise<void> {
    if (this.filteredItems.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    
    const columns: ExportColumn[] = [
      { key: 'Purchase No', label: 'Purchase No' },
      { key: 'Supplier', label: 'Supplier' },
      { key: 'Date', label: 'Date' },
      { key: 'Total (Tk)', label: 'Total' },
      { key: 'Paid (Tk)', label: 'Paid' },
      { key: 'Due (Tk)', label: 'Due' },
      { key: 'Status', label: 'Status' }
    ];
    
    this.exportService.exportToCsv(
      this.getExportData(), 
      columns, 
      'Purchase_Report'
    );
  }
}