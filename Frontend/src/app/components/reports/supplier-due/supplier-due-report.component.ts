// src/app/components/reports/supplier-due/supplier-due-report.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { SupplierDueReportDto } from '../../../models/report.model';

@Component({
  selector: 'app-supplier-due-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatProgressSpinnerModule, MatTableModule,
    MatPaginatorModule, MatTooltipModule
  ],
  templateUrl: './supplier-due-report.component.html',
  styleUrls: ['./supplier-due-report.component.css']
})
export class SupplierDueReportComponent implements OnInit {
  data: SupplierDueReportDto[] = [];
  filtered: SupplierDueReportDto[] = [];
  paginatedData: SupplierDueReportDto[] = [];
  loading = false;
  search = '';
  dueFilter: 'all' | 'has-due' | 'cleared' = 'all';
  sortBy: 'supplierName' | 'currentDue' | 'totalPurchase' = 'currentDue';
  sortDir: 'asc' | 'desc' = 'desc';

  pageSize = 10;
  currentPage = 0;

  displayedColumns = ['sl', 'supplierName', 'phone', 'openingDue', 'totalPurchase', 'totalPaid', 'currentDue', 'status'];

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.reportService.getSupplierDueReport().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success && res.data) {
          this.data = res.data;
          this.applyFilter();
        } else {
          this.data = [];
          this.applyFilter();
          this.toast.error(res.message || 'Failed to load supplier due report.');
        }
      },
      error: () => {
        this.loading = false;
        this.data = [];
        this.applyFilter();
        this.toast.error('Failed to load supplier due report.');
      }
    });
  }

  setFilter(filter: 'all' | 'has-due' | 'cleared'): void {
    this.dueFilter = filter;
    this.currentPage = 0;
    this.applyFilter();
  }

  toggleSort(col: 'supplierName' | 'currentDue' | 'totalPurchase'): void {
    if (this.sortBy === col) {
      this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = col;
      this.sortDir = col === 'supplierName' ? 'asc' : 'desc';
    }
    this.applyFilter();
  }

  applyFilter(): void {
    let rows = [...this.data];

    if (this.dueFilter === 'has-due') {
      rows = rows.filter(r => (r.currentDue || 0) > 0);
    } else if (this.dueFilter === 'cleared') {
      rows = rows.filter(r => (r.currentDue || 0) <= 0);
    }

    if (this.search.trim()) {
      const kw = this.search.toLowerCase().trim();
      rows = rows.filter(p =>
        (p.supplierName || '').toLowerCase().includes(kw) ||
        (p.phone || '').toLowerCase().includes(kw) ||
        (p.email || '').toLowerCase().includes(kw)
      );
    }

    rows.sort((a, b) => {
      let va: any = a[this.sortBy] ?? '';
      let vb: any = b[this.sortBy] ?? '';
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return this.sortDir === 'asc' ? -1 : 1;
      if (va > vb) return this.sortDir === 'asc' ? 1 : -1;
      return 0;
    });

    this.filtered = rows;
    this.updatePage();
  }

  updatePage(): void {
    const start = this.currentPage * this.pageSize;
    this.paginatedData = this.filtered.slice(start, start + this.pageSize);
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updatePage();
  }

  get suppliersWithDueCount(): number {
    return this.data.filter(s => (s.currentDue || 0) > 0).length;
  }

  get clearedCount(): number {
    return this.data.filter(s => (s.currentDue || 0) <= 0).length;
  }

  get totalOpeningDue(): number {
    return this.data.reduce((sum, p) => sum + (p.openingDue || 0), 0);
  }

  get totalPurchase(): number {
    return this.data.reduce((sum, p) => sum + (p.totalPurchase || 0), 0);
  }

  get totalPaid(): number {
    return this.data.reduce((sum, p) => sum + (p.totalPaid || 0), 0);
  }

  get totalCurrentDue(): number {
    return this.data.reduce((sum, p) => sum + (p.currentDue || 0), 0);
  }

  get paymentRate(): number {
    return this.totalPurchase > 0 ? Math.round((this.totalPaid / this.totalPurchase) * 100) : 0;
  }

  getStatus(due: number): { label: string; cls: string } {
    if (due <= 0) return { label: 'Cleared', cls: 'cleared' };
    if (due < 10000) return { label: 'Active Due', cls: 'moderate' };
    return { label: 'High Due', cls: 'high' };
  }

  private getColumns(): ExportColumn[] {
    return [
      { key: 'supplierName', label: 'Supplier' },
      { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' },
      { key: 'totalPurchase', label: 'Total Purchase' },
      { key: 'totalPaid', label: 'Total Paid' },
      { key: 'currentDue', label: 'Current Due' }
    ];
  }

  async exportPDF(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    await this.exportService.exportToPdf(this.filtered, this.getColumns(), 'Supplier Due Report', 'Supplier_Due_Report');
  }

  async exportExcel(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    await this.exportService.exportToExcel(this.filtered, this.getColumns(), 'Supplier_Due_Report');
  }

  exportCSV(): void {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    this.exportService.exportToCsv(this.filtered, this.getColumns(), 'Supplier_Due_Report');
  }
}
