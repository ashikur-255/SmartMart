// src/app/components/reports/profit-loss/profit-loss.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone } from '@angular/core';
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
import { Chart, registerables } from 'chart.js';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { ProfitLossReportDto } from '../../../models/report.model';

Chart.register(...registerables);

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
export class ProfitLossComponent implements OnInit, OnDestroy {
  @ViewChild('plChartCanvas') plChartCanvas?: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  data: ProfitLossReportDto | null = null;
  loading = false;
  fromDate: string = '';
  toDate: string = '';
  activePreset: 'today' | 'week' | 'month' | 'lastMonth' | 'year' | 'custom' = 'month';
  expenseColumns = ['categoryName', 'amount', 'percentage'];

  totalIncome = 0;
  totalExpense = 0;
  netProfit = 0;
  profitMargin = 0;
  expenseCount = 0;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.setPreset('month');
  }

  ngOnDestroy(): void {
    this.ngZone.runOutsideAngular(() => this.chart?.destroy());
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  setPreset(preset: 'today' | 'week' | 'month' | 'lastMonth' | 'year'): void {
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
    } else if (preset === 'lastMonth') {
      this.fromDate = this.formatDate(new Date(today.getFullYear(), today.getMonth() - 1, 1));
      this.toDate = this.formatDate(new Date(today.getFullYear(), today.getMonth(), 0));
    } else {
      this.fromDate = this.formatDate(new Date(today.getFullYear(), 0, 1));
      this.toDate = this.formatDate(today);
    }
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
          setTimeout(() => this.renderChart(), 60);
        } else {
          this.toast.error(res.message || 'Failed to load Profit & Loss report.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load Profit & Loss report.');
      }
    });
  }

  private renderChart(): void {
    const canvas = this.plChartCanvas?.nativeElement;
    if (!canvas || !this.data) return;
    const d = this.data;

    this.ngZone.runOutsideAngular(() => {
      this.chart?.destroy();
      this.chart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: ['Net Sales', 'COGS', 'Gross Profit', 'Expenses', 'Net Profit'],
          datasets: [{
            label: 'Amount (৳)',
            data: [
              d.netSales,
              d.costOfGoodsSold,
              d.grossProfit,
              d.totalExpenses,
              d.netProfit
            ],
            backgroundColor: [
              '#3b82f6',
              '#f59e0b',
              '#10b981',
              '#ef4444',
              d.netProfit >= 0 ? '#16a34a' : '#dc2626'
            ],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 250 },
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true } }
        }
      });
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
    if (percentage > 50) return '#ef4444';
    if (percentage > 25) return '#f97316';
    if (percentage > 10) return '#f59e0b';
    return '#3b82f6';
  }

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
    this.data.expenseBreakdown?.forEach(e => {
      rows.push({ label: `Expense: ${e.categoryName}`, value: e.amount });
    });
    rows.push({ label: 'Total Expenses', value: this.data.totalExpenses });
    rows.push({ label: 'Net Profit', value: this.data.netProfit });
    rows.push({ label: 'Profit Margin (%)', value: this.data.profitMargin });
    return rows;
  }

  async exportPDF(): Promise<void> {
    if (!this.data) { this.toast.warning('No data to export.'); return; }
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
    if (!this.data) { this.toast.warning('No data to export.'); return; }
    const columns: ExportColumn[] = [
      { key: 'label', label: 'Particulars' },
      { key: 'value', label: 'Amount (Tk)' }
    ];
    await this.exportService.exportToExcel(this.getExportData(), columns, 'Profit_Loss_Report');
  }

  exportCSV(): void {
    if (!this.data) { this.toast.warning('No data to export.'); return; }
    const columns: ExportColumn[] = [
      { key: 'label', label: 'Particulars' },
      { key: 'value', label: 'Amount (Tk)' }
    ];
    this.exportService.exportToCsv(this.getExportData(), columns, 'Profit_Loss_Report');
  }
}
