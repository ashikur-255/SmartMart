// src/app/components/reports/profit-loss/profit-loss.component.ts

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
import { MatDividerModule } from '@angular/material/divider';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { ProfitLossReportDto } from '../../../models/report.model';

@Component({
  selector: 'app-profit-loss',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule,
    MatProgressSpinnerModule, MatDividerModule,
    MatTableModule, MatChipsModule, MatTooltipModule
  ],
  templateUrl: './profit-loss.component.html',
  styleUrls: ['./profit-loss.component.css']
})
export class ProfitLossComponent implements OnInit {
[x: string]: any;

  // ─── Data ────────────────────────────────────────────────────
  data: ProfitLossReportDto | null = null;
  loading = false;
  fromDate: string = '';
  toDate: string = '';
  expenseColumns = ['categoryName', 'amount', 'percentage'];

  // ─── Summary Stats ──────────────────────────────────────────
  totalIncome = 0;
  totalExpense = 0;
  netProfit = 0;
  profitMargin = 0;
  expenseCount = 0;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    this.fromDate = firstDay.toISOString().split('T')[0];
    this.toDate = today.toISOString().split('T')[0];
    this.loadReport();
  }

  loadReport(): void {
    if (!this.fromDate || !this.toDate) {
      this.toast.warning('Please select both dates.');
      return;
    }

    this.loading = true;
    this.reportService.getProfitLoss(this.fromDate, this.toDate).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res.success && res.data) {
          this.data = res.data;
          this.calculateStats();
          this.toast.success('Profit & Loss loaded.');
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

  calculateStats(): void {
    if (!this.data) return;
    
    this.totalIncome = this.data.netSales || 0;
    this.totalExpense = this.data.totalExpenses || 0;
    this.netProfit = this.data.netProfit || 0;
    this.profitMargin = this.data.profitMargin || 0;
    this.expenseCount = this.data.expenseBreakdown?.length || 0;
  }

  getProfitStatus(): string {
    if (this.netProfit > 0) return 'profit';
    if (this.netProfit < 0) return 'loss';
    return 'break-even';
  }

  getProfitIcon(): string {
    if (this.netProfit > 0) return 'trending_up';
    if (this.netProfit < 0) return 'trending_down';
    return 'remove';
  }

  getProfitColor(): string {
    if (this.netProfit > 0) return '#22c55e';
    if (this.netProfit < 0) return '#ef4444';
    return '#f59e0b';
  }
  getBarColor(percentage: number): string {
  if (percentage > 50) return '#22c55e'; // green
  if (percentage > 25) return '#f59e0b'; // amber
  if (percentage > 10) return '#f97316'; // orange
  return '#ef4444'; // red
}

  // ─── Export Methods ──────────────────────────────────────────

  getExportData(): any[] {
    if (!this.data) return [];
    
    const rows = [
      { label: 'Gross Sales', value: this.data.grossSales },
      { label: 'Sales Discount', value: this.data.salesDiscount },
      { label: 'Sales Return', value: this.data.salesReturn },
      { label: 'Net Sales', value: this.data.netSales },
      { label: 'Cost of Goods Sold', value: this.data.costOfGoodsSold },
      { label: 'Gross Profit', value: this.data.grossProfit }
    ];
    
    // Add expenses
    this.data.expenseBreakdown?.forEach(e => {
      rows.push({ label: `Expense: ${e.categoryName}`, value: e.amount });
    });
    
    // Add totals
    rows.push({ label: 'Total Expenses', value: this.data.totalExpenses });
    rows.push({ label: 'Net Profit', value: this.data.netProfit });
    rows.push({ label: 'Profit Margin (%)', value: this.data.profitMargin });
    
    return rows;
  }

  async exportPDF(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    
    const columns: ExportColumn[] = [
      { key: 'label', label: 'Particulars' },
      { key: 'value', label: 'Amount (Tk)' }
    ];
    
    await this.exportService.exportToPdf(
      this.getExportData(), 
      columns, 
      `Profit & Loss Report (${this.fromDate} - ${this.toDate})`,
      'Profit_Loss_Report'
    );
  }

  async exportExcel(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    
    const columns: ExportColumn[] = [
      { key: 'label', label: 'Particulars' },
      { key: 'value', label: 'Amount (Tk)' }
    ];
    
    await this.exportService.exportToExcel(
      this.getExportData(), 
      columns, 
      'Profit_Loss_Report'
    );
  }

  async exportCSV(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    
    const columns: ExportColumn[] = [
      { key: 'label', label: 'Particulars' },
      { key: 'value', label: 'Amount (Tk)' }
    ];
    
    this.exportService.exportToCsv(
      this.getExportData(), 
      columns, 
      'Profit_Loss_Report'
    );
  }
}