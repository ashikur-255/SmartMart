// src/app/components/reports/sales/sales-report.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { Chart, registerables } from 'chart.js';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import {
  ReportService,
  DailySalesReportDto,
  MonthlySalesReportDto,
  YearlySalesReportDto,
  SalesSummaryDto,
  ProductSalesReportDto,
  PaymentMethodReportDto
} from '../../../core/services/report.service';

Chart.register(...registerables);

@Component({
  selector: 'app-sales-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDatepickerModule, MatNativeDateModule,
    MatTableModule, MatProgressSpinnerModule,
    MatTabsModule, MatDividerModule, MatTooltipModule, MatChipsModule
  ],
  templateUrl: './sales-report.component.html',
  styleUrls: ['./sales-report.component.css']
})
export class SalesReportComponent implements OnInit, OnDestroy {
  @ViewChild('monthlyChartCanvas') monthlyChartCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('yearlyChartCanvas') yearlyChartCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('rangeChartCanvas') rangeChartCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('paymentChartCanvas') paymentChartCanvas?: ElementRef<HTMLCanvasElement>;

  private monthlyChart: Chart | null = null;
  private yearlyChart: Chart | null = null;
  private rangeChart: Chart | null = null;
  private paymentChart: Chart | null = null;

  loading = false;
  isExporting = false;

  // ─── Daily ──────────────────────────────────────────
  dailyDate: string = '';
  dailyData: DailySalesReportDto | null = null;
  dailyLoading = false;
  dailyInvoiceDetails: any[] = [];
  dailyInvoiceColumns = ['invoiceNo', 'time', 'customer', 'total', 'discount', 'netTotal', 'paid', 'due', 'status'];
  dailyInvoiceDataSource = new MatTableDataSource<any>([]);

  // ─── Monthly ────────────────────────────────────────
  monthlyYear: number = new Date().getFullYear();
  monthlyMonth: number = new Date().getMonth() + 1;
  monthlyData: MonthlySalesReportDto | null = null;
  monthlyLoading = false;

  // ─── Yearly ─────────────────────────────────────────
  yearlyYear: number = new Date().getFullYear();
  yearlyData: YearlySalesReportDto | null = null;
  yearlyLoading = false;

  // ─── Range ──────────────────────────────────────────
  fromDate: string = '';
  toDate: string = '';
  rangePreset: 'today' | 'week' | 'month' | 'lastMonth' | 'custom' = 'month';
  rangeData: SalesSummaryDto[] = [];
  rangeLoading = false;
  rangeTotalRevenue = 0;
  rangeTotalOrders = 0;
  rangeTotalPaid = 0;
  rangeTotalDue = 0;

  // ─── Product Wise ───────────────────────────────────
  productFromDate: string = '';
  productToDate: string = '';
  productSearch: string = '';
  productSalesData: ProductSalesReportDto[] = [];
  filteredProductSales: ProductSalesReportDto[] = [];
  productLoading = false;
  productColumns = ['productName', 'categoryName', 'totalQty', 'totalSales', 'totalCOGS', 'grossProfit', 'profitMargin'];

  // ─── Payment Wise ───────────────────────────────────
  paymentFromDate: string = '';
  paymentToDate: string = '';
  paymentData: PaymentMethodReportDto[] = [];
  paymentLoading = false;
  paymentColumns = ['paymentMethodName', 'totalTransactions', 'totalAmount', 'percentage'];

  activeTab: 'daily' | 'monthly' | 'yearly' | 'range' | 'by-product' | 'by-payment' = 'daily';

  displayedColumns = ['label', 'totalInvoices', 'grandTotal', 'paidAmount', 'dueAmount'];
  yearlyColumns = ['monthName', 'totalOrders', 'totalSales', 'totalProfit'];
  dailyProductColumns = ['productName', 'qty', 'amount'];
  years: number[] = [];

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService,
    private ngZone: NgZone
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 5; i <= currentYear + 1; i++) {
      this.years.push(i);
    }
  }

  ngOnInit(): void {
    const today = new Date();
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    this.dailyDate = this.formatDate(today);
    this.fromDate = this.formatDate(monthStart);
    this.toDate = this.formatDate(today);
    this.productFromDate = this.formatDate(monthStart);
    this.productToDate = this.formatDate(today);
    this.paymentFromDate = this.formatDate(monthStart);
    this.paymentToDate = this.formatDate(today);
    this.loadDaily();
  }

  ngOnDestroy(): void {
    this.ngZone.runOutsideAngular(() => {
      this.monthlyChart?.destroy();
      this.yearlyChart?.destroy();
      this.rangeChart?.destroy();
      this.paymentChart?.destroy();
    });
  }

  private formatDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  }

  setRangePreset(preset: 'today' | 'week' | 'month' | 'lastMonth'): void {
    this.rangePreset = preset;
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
      this.fromDate = this.formatDate(new Date(today.getFullYear(), today.getMonth() - 1, 1));
      this.toDate = this.formatDate(new Date(today.getFullYear(), today.getMonth(), 0));
    }
    this.loadRange();
  }

  getMonthName(month: number): string {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return monthNames[month - 1] || '';
  }

  // ─── Hourly Helpers ──────────────────────────────────
  getPeakHour(): string {
    if (!this.dailyData?.hourlySales || this.dailyData.hourlySales.length === 0) return '';
    const peak = this.dailyData.hourlySales.reduce((max, item) => item.amount > max.amount ? item : max);
    return peak.amount > 0 ? peak.hourLabel : '';
  }

  getBarHeight(amount: number): number {
    if (!this.dailyData?.hourlySales || this.dailyData.hourlySales.length === 0) return 0;
    const max = Math.max(...this.dailyData.hourlySales.map(h => h.amount));
    if (max === 0) return 0;
    return Math.max((amount / max) * 100, 5);
  }

  getBarColor(amount: number): string {
    if (amount === 0 || !this.dailyData?.hourlySales?.length) return '#e2e8f0';
    const max = Math.max(...this.dailyData.hourlySales.map(h => h.amount));
    if (max === 0) return '#e2e8f0';
    const ratio = amount / max;
    if (ratio > 0.7) return '#312e81';
    if (ratio > 0.4) return '#4f46e5';
    if (ratio > 0.2) return '#6366f1';
    return '#a5b4fc';
  }

  getAvgHourlySales(): number {
    if (!this.dailyData?.hourlySales?.length) return 0;
    const active = this.dailyData.hourlySales.filter(h => h.amount > 0);
    if (active.length === 0) return 0;
    return active.reduce((sum, h) => sum + h.amount, 0) / active.length;
  }

  getActiveHours(): number {
    return this.dailyData?.hourlySales?.filter(h => h.amount > 0).length || 0;
  }

  // ─── Tab & Data Loading ─────────────────────────────
  loadData(): void {
    switch (this.activeTab) {
      case 'daily': this.loadDaily(); break;
      case 'monthly': this.loadMonthly(); break;
      case 'yearly': this.loadYearly(); break;
      case 'range': this.loadRange(); break;
      case 'by-product': this.loadByProduct(); break;
      case 'by-payment': this.loadByPayment(); break;
    }
  }

  onTabChange(index: number): void {
    const tabs: typeof this.activeTab[] = ['daily', 'monthly', 'yearly', 'range', 'by-product', 'by-payment'];
    this.activeTab = tabs[index] || 'daily';

    if (this.activeTab === 'daily' && !this.dailyData) this.loadDaily();
    else if (this.activeTab === 'monthly' && !this.monthlyData) this.loadMonthly();
    else if (this.activeTab === 'yearly' && !this.yearlyData) this.loadYearly();
    else if (this.activeTab === 'range' && this.rangeData.length === 0) this.loadRange();
    else if (this.activeTab === 'by-product' && this.productSalesData.length === 0) this.loadByProduct();
    else if (this.activeTab === 'by-payment' && this.paymentData.length === 0) this.loadByPayment();
  }

  loadDaily(): void {
    if (!this.dailyDate) return;
    this.dailyLoading = true;
    this.loading = true;
    this.reportService.getDailySales(this.dailyDate).subscribe({
      next: (res) => {
        this.dailyLoading = false;
        this.loading = false;
        if (res.success && res.data) {
          this.dailyData = res.data;
          this.buildDailyInvoices();
        } else {
          this.toast.error(res.message || 'Failed to load daily report.');
        }
      },
      error: () => {
        this.dailyLoading = false;
        this.loading = false;
        this.toast.error('Failed to load daily report.');
      }
    });
  }

  private buildDailyInvoices(): void {
    const invoices = (this.dailyData as any)?.invoices || [];
    this.dailyInvoiceDetails = invoices.map((inv: any) => ({
      invoiceNo: inv.invoiceNo || 'N/A',
      time: inv.saleDate ? new Date(inv.saleDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
      customer: inv.customerName || 'Walk-in',
      total: inv.subTotal ?? inv.grandTotal ?? 0,
      discount: inv.discountAmount || 0,
      netTotal: inv.grandTotal || 0,
      paid: inv.paidAmount || 0,
      due: inv.dueAmount || 0,
      status: (inv.dueAmount || 0) > 0 ? 'Due' : 'Completed'
    }));
    this.dailyInvoiceDataSource.data = this.dailyInvoiceDetails;
  }

  loadMonthly(): void {
    this.monthlyLoading = true;
    this.loading = true;
    this.reportService.getMonthlySales(this.monthlyYear, this.monthlyMonth).subscribe({
      next: (res) => {
        this.monthlyLoading = false;
        this.loading = false;
        if (res.success && res.data) {
          this.monthlyData = res.data;
          setTimeout(() => this.renderMonthlyChart(), 60);
        } else {
          this.toast.error(res.message || 'Failed to load monthly report.');
        }
      },
      error: () => {
        this.monthlyLoading = false;
        this.loading = false;
        this.toast.error('Failed to load monthly report.');
      }
    });
  }

  private renderMonthlyChart(): void {
    const canvas = this.monthlyChartCanvas?.nativeElement;
    if (!canvas || !this.monthlyData?.dailySales?.length) return;
    const daily = this.monthlyData.dailySales;
    this.ngZone.runOutsideAngular(() => {
      this.monthlyChart?.destroy();
      this.monthlyChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: daily.map(d => d.label),
          datasets: [{
            label: 'Daily Sales (৳)',
            data: daily.map(d => d.grandTotal),
            backgroundColor: '#4f46e5',
            borderRadius: 4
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

  loadYearly(): void {
    this.yearlyLoading = true;
    this.loading = true;
    this.reportService.getYearlySales(this.yearlyYear).subscribe({
      next: (res) => {
        this.yearlyLoading = false;
        this.loading = false;
        if (res.success && res.data) {
          this.yearlyData = res.data;
          setTimeout(() => this.renderYearlyChart(), 60);
        } else {
          this.toast.error(res.message || 'Failed to load yearly report.');
        }
      },
      error: () => {
        this.yearlyLoading = false;
        this.loading = false;
        this.toast.error('Failed to load yearly report.');
      }
    });
  }

  private renderYearlyChart(): void {
    const canvas = this.yearlyChartCanvas?.nativeElement;
    if (!canvas || !this.yearlyData?.monthlySales?.length) return;
    const monthly = this.yearlyData.monthlySales;
    this.ngZone.runOutsideAngular(() => {
      this.yearlyChart?.destroy();
      this.yearlyChart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: monthly.map(m => m.monthName.slice(0, 3)),
          datasets: [
            {
              label: 'Sales (৳)',
              data: monthly.map(m => m.totalSales),
              backgroundColor: '#4f46e5',
              borderRadius: 5
            },
            {
              label: 'Gross Profit (৳)',
              data: monthly.map(m => m.totalProfit),
              backgroundColor: '#10b981',
              borderRadius: 5
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 250 },
          scales: { y: { beginAtZero: true } }
        }
      });
    });
  }

  loadRange(): void {
    if (!this.fromDate || !this.toDate) {
      this.toast.warning('Please select both dates.');
      return;
    }
    this.rangeLoading = true;
    this.loading = true;
    this.reportService.getSalesByRange(this.fromDate, this.toDate).subscribe({
      next: (res) => {
        this.rangeLoading = false;
        this.loading = false;
        if (res.success) {
          this.rangeData = res.data || [];
          this.rangeTotalOrders = this.rangeData.reduce((s, d) => s + d.totalInvoices, 0);
          this.rangeTotalRevenue = this.rangeData.reduce((s, d) => s + d.grandTotal, 0);
          this.rangeTotalPaid = this.rangeData.reduce((s, d) => s + d.paidAmount, 0);
          this.rangeTotalDue = this.rangeData.reduce((s, d) => s + d.dueAmount, 0);
          setTimeout(() => this.renderRangeChart(), 60);
        } else {
          this.toast.error(res.message || 'Failed to load range report.');
        }
      },
      error: () => {
        this.rangeLoading = false;
        this.loading = false;
        this.toast.error('Failed to load range report.');
      }
    });
  }

  private renderRangeChart(): void {
    const canvas = this.rangeChartCanvas?.nativeElement;
    if (!canvas || this.rangeData.length === 0) return;
    const range = this.rangeData;
    this.ngZone.runOutsideAngular(() => {
      this.rangeChart?.destroy();
      this.rangeChart = new Chart(canvas, {
        type: 'line',
        data: {
          labels: range.map(d => d.label),
          datasets: [{
            label: 'Revenue (৳)',
            data: range.map(d => d.grandTotal),
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.12)',
            fill: true,
            tension: 0.35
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

  loadByProduct(): void {
    if (!this.productFromDate || !this.productToDate) {
      this.toast.warning('Please select both dates.');
      return;
    }
    this.productLoading = true;
    this.loading = true;
    this.reportService.getSalesByProduct(this.productFromDate, this.productToDate).subscribe({
      next: (res) => {
        this.productLoading = false;
        this.loading = false;
        if (res.success) {
          this.productSalesData = res.data || [];
          this.filterProducts();
        } else {
          this.toast.error(res.message || 'Failed to load product sales.');
        }
      },
      error: () => {
        this.productLoading = false;
        this.loading = false;
        this.toast.error('Failed to load product sales.');
      }
    });
  }

  filterProducts(): void {
    const kw = this.productSearch.toLowerCase().trim();
    if (!kw) {
      this.filteredProductSales = [...this.productSalesData];
      return;
    }
    this.filteredProductSales = this.productSalesData.filter(p =>
      p.productName.toLowerCase().includes(kw) ||
      p.categoryName.toLowerCase().includes(kw)
    );
  }

  get productTotalRevenue(): number {
    return this.filteredProductSales.reduce((s, p) => s + p.totalSales, 0);
  }

  get productTotalProfit(): number {
    return this.filteredProductSales.reduce((s, p) => s + p.grossProfit, 0);
  }

  get productTotalQty(): number {
    return this.filteredProductSales.reduce((s, p) => s + p.totalQty, 0);
  }

  loadByPayment(): void {
    if (!this.paymentFromDate || !this.paymentToDate) {
      this.toast.warning('Please select both dates.');
      return;
    }
    this.paymentLoading = true;
    this.loading = true;
    this.reportService.getSalesByPayment(this.paymentFromDate, this.paymentToDate).subscribe({
      next: (res) => {
        this.paymentLoading = false;
        this.loading = false;
        if (res.success) {
          this.paymentData = res.data || [];
          setTimeout(() => this.renderPaymentChart(), 60);
        } else {
          this.toast.error(res.message || 'Failed to load payment breakdown.');
        }
      },
      error: () => {
        this.paymentLoading = false;
        this.loading = false;
        this.toast.error('Failed to load payment breakdown.');
      }
    });
  }

  private renderPaymentChart(): void {
    const canvas = this.paymentChartCanvas?.nativeElement;
    if (!canvas || this.paymentData.length === 0) return;
    const pay = this.paymentData;
    this.ngZone.runOutsideAngular(() => {
      this.paymentChart?.destroy();
      this.paymentChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: pay.map(p => p.paymentMethodName),
          datasets: [{
            data: pay.map(p => p.totalAmount),
            backgroundColor: ['#4f46e5', '#10b981', '#ec4899', '#f59e0b', '#0ea5e9', '#64748b'],
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 250 },
          cutout: '62%'
        }
      });
    });
  }

  get paymentTotalAmount(): number {
    return this.paymentData.reduce((s, p) => s + p.totalAmount, 0);
  }

  get paymentTotalTransactions(): number {
    return this.paymentData.reduce((s, p) => s + p.totalTransactions, 0);
  }

  // ─── Exports ─────────────────────────────────────────
  private getExportPayload(): { data: any[]; cols: ExportColumn[]; title: string; file: string } | null {
    switch (this.activeTab) {
      case 'daily':
        if (!this.dailyData) return null;
        return {
          data: this.dailyInvoiceDetails.length > 0 ? this.dailyInvoiceDetails : [this.dailyData],
          cols: [
            { key: 'invoiceNo', label: 'Invoice' }, { key: 'time', label: 'Time' },
            { key: 'customer', label: 'Customer' }, { key: 'netTotal', label: 'Net Total' },
            { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
          ],
          title: `Daily Sales - ${this.dailyDate}`,
          file: `Daily_Sales_${this.dailyDate}`
        };
      case 'monthly':
        if (!this.monthlyData) return null;
        return {
          data: this.monthlyData.dailySales || [],
          cols: [
            { key: 'label', label: 'Date' }, { key: 'totalInvoices', label: 'Invoices' },
            { key: 'grandTotal', label: 'Grand Total' }, { key: 'paidAmount', label: 'Paid' }, { key: 'dueAmount', label: 'Due' }
          ],
          title: `Monthly Sales - ${this.monthlyData.monthName}`,
          file: `Monthly_Sales_${this.monthlyYear}_${this.monthlyMonth}`
        };
      case 'yearly':
        if (!this.yearlyData) return null;
        return {
          data: this.yearlyData.monthlySales || [],
          cols: [
            { key: 'monthName', label: 'Month' }, { key: 'totalOrders', label: 'Orders' },
            { key: 'totalSales', label: 'Total Sales' }, { key: 'totalProfit', label: 'Profit' }
          ],
          title: `Yearly Sales - ${this.yearlyYear}`,
          file: `Yearly_Sales_${this.yearlyYear}`
        };
      case 'range':
        if (this.rangeData.length === 0) return null;
        return {
          data: this.rangeData,
          cols: [
            { key: 'label', label: 'Date' }, { key: 'totalInvoices', label: 'Invoices' },
            { key: 'grandTotal', label: 'Grand Total' }, { key: 'paidAmount', label: 'Paid' }, { key: 'dueAmount', label: 'Due' }
          ],
          title: `Sales Report (${this.fromDate} to ${this.toDate})`,
          file: `Sales_Range_${this.fromDate}_to_${this.toDate}`
        };
      case 'by-product':
        if (this.filteredProductSales.length === 0) return null;
        return {
          data: this.filteredProductSales,
          cols: [
            { key: 'productName', label: 'Product' }, { key: 'categoryName', label: 'Category' },
            { key: 'totalQty', label: 'Qty' }, { key: 'totalSales', label: 'Sales' },
            { key: 'grossProfit', label: 'Profit' }, { key: 'profitMargin', label: 'Margin (%)' }
          ],
          title: `Product Sales (${this.productFromDate} to ${this.productToDate})`,
          file: `Sales_By_Product_${this.productFromDate}`
        };
      case 'by-payment':
        if (this.paymentData.length === 0) return null;
        return {
          data: this.paymentData,
          cols: [
            { key: 'paymentMethodName', label: 'Method' }, { key: 'totalTransactions', label: 'Transactions' },
            { key: 'totalAmount', label: 'Amount' }, { key: 'percentage', label: 'Share (%)' }
          ],
          title: `Payment Method Report (${this.paymentFromDate} to ${this.paymentToDate})`,
          file: `Sales_By_Payment_${this.paymentFromDate}`
        };
    }
  }

  async exportPDF(): Promise<void> {
    const p = this.getExportPayload();
    if (!p) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToPdf(p.data, p.cols, p.title, p.file);
  }

  async exportExcel(): Promise<void> {
    const p = this.getExportPayload();
    if (!p) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToExcel(p.data, p.cols, p.file);
  }

  exportCSV(): void {
    const p = this.getExportPayload();
    if (!p) { this.toast.warning('No data to export.'); return; }
    this.exportService.exportToCsv(p.data, p.cols, p.file);
  }
}
