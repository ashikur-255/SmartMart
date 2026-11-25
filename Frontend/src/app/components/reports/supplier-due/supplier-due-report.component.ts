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
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService } from '../../../core/services/export.service';
import { SupplierDueReportDto } from '../../../models/report.model';

@Component({
  selector: 'app-supplier-due-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatProgressSpinnerModule, MatTableModule
  ],
  templateUrl: './supplier-due-report.component.html',
  styleUrls: ['./supplier-due-report.component.css']
})
export class SupplierDueReportComponent implements OnInit {
  data: SupplierDueReportDto[] = [];
  filtered: SupplierDueReportDto[] = [];
  loading = false;
  search = '';
  displayedColumns = ['supplierName', 'phone', 'openingDue', 'totalPurchase', 'totalPaid', 'currentDue'];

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
        if (res.success) {
          this.data = res.data;
          this.applyFilter();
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

  applyFilter(): void {
    let data = [...this.data];
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      data = data.filter(p =>
        p.supplierName.toLowerCase().includes(kw) ||
        (p.phone && p.phone.toLowerCase().includes(kw))
      );
    }
    this.filtered = data;
  }

  get totalOpeningDue(): number {
    return this.data.reduce((sum, p) => sum + p.openingDue, 0);
  }

  get totalPurchase(): number {
    return this.data.reduce((sum, p) => sum + p.totalPurchase, 0);
  }

  get totalPaid(): number {
    return this.data.reduce((sum, p) => sum + p.totalPaid, 0);
  }

  get totalCurrentDue(): number {
    return this.data.reduce((sum, p) => sum + p.currentDue, 0);
  }

  // ─── Export Methods ──────────────────────────────────────
  async exportPDF(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns = [
      { key: 'supplierName', label: 'Supplier' },
      { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' },
      { key: 'totalPurchase', label: 'Total Purchase' },
      { key: 'totalPaid', label: 'Total Paid' },
      { key: 'currentDue', label: 'Current Due' }
    ];
    await this.exportService.exportToPdf(this.filtered, columns, 'Supplier Due Report', 'SupplierDue');
  }

  async exportExcel(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns = [
      { key: 'supplierName', label: 'Supplier' },
      { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due (Tk)' },
      { key: 'totalPurchase', label: 'Total Purchase (Tk)' },
      { key: 'totalPaid', label: 'Total Paid (Tk)' },
      { key: 'currentDue', label: 'Current Due (Tk)' }
    ];
    await this.exportService.exportToExcel(this.filtered, columns, 'SupplierDue');
  }
}