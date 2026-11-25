// src/app/components/reports/sales/sales-report.component.ts

import { Component, OnInit } from '@angular/core';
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
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { 
  ReportService, 
  DailySalesReportDto,
  MonthlySalesReportDto,
  YearlySalesReportDto,
  SalesSummaryDto,
  // ✅ Other Report DTOs
  PurchaseReportDto,
  SupplierDueReportDto,
  CustomerDueReportDto,
  StockReportDto,
  ExpenseReportDto,
  ProfitLossReportDto
} from '../../../core/services/report.service';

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
export class SalesReportComponent implements OnInit {

  // ─── Global Loading ─────────────────────────────────────
  loading = false;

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
  monthlyInvoiceDetails: any[] = [];
  monthlyInvoiceColumns = ['date', 'invoiceNo', 'customer', 'total', 'paid', 'due', 'status'];
  monthlyInvoiceDataSource = new MatTableDataSource<any>([]);

  // ─── Yearly ─────────────────────────────────────────
  yearlyYear: number = new Date().getFullYear();
  yearlyData: YearlySalesReportDto | null = null;
  yearlyLoading = false;
  yearlyInvoiceDetails: any[] = [];
  yearlyInvoiceColumns = ['month', 'invoiceNo', 'date', 'customer', 'total', 'paid', 'due'];
  yearlyInvoiceDataSource = new MatTableDataSource<any>([]);

  // ─── Range ──────────────────────────────────────────
  fromDate: string = '';
  toDate: string = '';
  rangeData: SalesSummaryDto[] = [];
  rangeLoading = false;
  rangeTotalRevenue = 0;
  rangeTotalOrders = 0;
  rangeTotalPaid = 0;
  rangeTotalDue = 0;
  rangeInvoiceDetails: any[] = [];
  rangeInvoiceColumns = ['date', 'invoiceNo', 'customer', 'total', 'discount', 'netTotal', 'paid', 'due', 'status'];
  rangeInvoiceDataSource = new MatTableDataSource<any>([]);

  // ─── Purchase Report ──────────────────────────────────────
  purchaseFromDate: string = '';
  purchaseToDate: string = '';
  purchaseData: PurchaseReportDto | null = null;
  purchaseLoading = false;
  purchaseInvoiceColumns = ['purchaseNo', 'supplierName', 'purchaseDate', 'grandTotal', 'paidAmount', 'dueAmount', 'status'];
  purchaseInvoiceDataSource = new MatTableDataSource<any>([]);

  // ─── Supplier Due Report ──────────────────────────────────
  supplierDueData: SupplierDueReportDto[] = [];
  supplierDueLoading = false;
  supplierDueColumns = ['supplierName', 'phone', 'openingDue', 'totalPurchase', 'totalPaid', 'currentDue'];

  // ─── Customer Due Report ──────────────────────────────────
  customerDueData: CustomerDueReportDto[] = [];
  customerDueLoading = false;
  customerDueColumns = ['customerName', 'phone', 'openingDue', 'totalSale', 'totalPaid', 'currentDue'];

  // ─── Stock Report ─────────────────────────────────────────
  stockData: StockReportDto[] = [];
  stockLoading = false;
  stockColumns = ['productName', 'categoryName', 'currentStock', 'reorderLevel', 'stockValue', 'status'];

  // ─── Expense Report ───────────────────────────────────────
  expenseFromDate: string = '';
  expenseToDate: string = '';
  expenseData: ExpenseReportDto | null = null;
  expenseLoading = false;
  expenseColumns = ['expenseNo', 'categoryName', 'title', 'amount', 'expenseDate', 'paymentMethod'];

  // ─── Profit & Loss Report ─────────────────────────────────
  plFromDate: string = '';
  plToDate: string = '';
  plData: ProfitLossReportDto | null = null;
  plLoading = false;

  // ─── Active Tab ─────────────────────────────────────
  activeTab: 'daily' | 'monthly' | 'yearly' | 'range' | 'purchase' | 'supplier-due' | 'customer-due' | 'stock' | 'expense' | 'profit-loss' = 'daily';

  // ─── Table Columns ──────────────────────────────────
  displayedColumns = ['label', 'totalInvoices', 'grandTotal', 'paidAmount', 'dueAmount'];
  yearlyColumns = ['monthName', 'totalOrders', 'totalSales', 'totalProfit'];
  dailyHourlyColumns = ['hourLabel', 'invoices', 'amount'];
  dailyProductColumns = ['productName', 'qty', 'amount'];

  // ─── Years for Dropdown ─────────────────────────────
  years: number[] = [];

  // ─── Report Types for Dropdown ────────────────────────────
  reportTypes = [
    { value: 'sales', label: 'Sales Report' },
    { value: 'purchase', label: 'Purchase Report' },
    { value: 'stock', label: 'Stock Report' },
    { value: 'expense', label: 'Expense Report' },
    { value: 'profit-loss', label: 'Profit & Loss' },
    { value: 'customer-due', label: 'Customer Due' },
    { value: 'supplier-due', label: 'Supplier Due' }
  ];

  // ─── Export Buttons ─────────────────────────────────
  isExporting = false;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {
    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 5; i <= currentYear + 1; i++) {
      this.years.push(i);
    }
  }

  ngOnInit(): void {
    const today = new Date();
    this.dailyDate = this.formatDate(today);
    this.fromDate = this.formatDate(today);
    this.toDate = this.formatDate(today);
    this.purchaseFromDate = this.formatDate(today);
    this.purchaseToDate = this.formatDate(today);
    this.expenseFromDate = this.formatDate(today);
    this.expenseToDate = this.formatDate(today);
    this.plFromDate = this.formatDate(today);
    this.plToDate = this.formatDate(today);
    this.loadDaily();
  }

  // ─── Helper: Date Format ──────────────────────────────
  private formatDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  }

  public formatDateDisplay(dateStr: string): string {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  public getMonthName(month: number): string {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return monthNames[month - 1] || '';
  }

  public getHourLabel(hour: number): string {
    if (hour === 0) return '12:00 AM';
    if (hour < 12) return `${hour}:00 AM`;
    if (hour === 12) return '12:00 PM';
    return `${hour - 12}:00 PM`;
  }

  // ─── Hourly Sales Helpers ──────────────────────────────
  getPeakHour(): string {
    if (!this.dailyData?.hourlySales || this.dailyData.hourlySales.length === 0) {
      return '';
    }
    const peak = this.dailyData.hourlySales.reduce((max, item) => 
      item.amount > max.amount ? item : max
    );
    return peak.amount > 0 ? peak.hourLabel : '';
  }

  getBarHeight(amount: number): number {
    if (!this.dailyData?.hourlySales || this.dailyData.hourlySales.length === 0) {
      return 0;
    }
    const max = Math.max(...this.dailyData.hourlySales.map(h => h.amount));
    if (max === 0) return 0;
    return Math.max((amount / max) * 100, 5);
  }

  getBarColor(amount: number): string {
    if (amount === 0) return '#e2e8f0';
    if (!this.dailyData?.hourlySales || this.dailyData.hourlySales.length === 0) {
      return '#e2e8f0';
    }
    const max = Math.max(...this.dailyData.hourlySales.map(h => h.amount));
    if (max === 0) return '#e2e8f0';
    const ratio = amount / max;
    if (ratio > 0.7) return '#1a237e';
    if (ratio > 0.4) return '#283593';
    if (ratio > 0.2) return '#5c6bc0';
    return '#9fa8da';
  }

  getAvgHourlySales(): number {
    if (!this.dailyData?.hourlySales || this.dailyData.hourlySales.length === 0) {
      return 0;
    }
    const total = this.dailyData.hourlySales.reduce((sum, h) => sum + h.amount, 0);
    return total / this.dailyData.hourlySales.length;
  }

  getActiveHours(): number {
    if (!this.dailyData?.hourlySales) return 0;
    return this.dailyData.hourlySales.filter(h => h.amount > 0).length;
  }

  // ─── Load Data ──────────────────────────────────────────
  loadData(): void {
    switch (this.activeTab) {
      case 'daily':
        this.loadDaily();
        break;
      case 'monthly':
        this.loadMonthly();
        break;
      case 'yearly':
        this.loadYearly();
        break;
      case 'range':
        this.loadRange();
        break;
      case 'purchase':
        this.loadPurchaseReport();
        break;
      case 'supplier-due':
        this.loadSupplierDue();
        break;
      case 'customer-due':
        this.loadCustomerDue();
        break;
      case 'stock':
        this.loadStockReport();
        break;
      case 'expense':
        this.loadExpenseReport();
        break;
      case 'profit-loss':
        this.loadProfitLoss();
        break;
    }
  }

  // ─── Tab Change ──────────────────────────────────────
  onTabChange(index: number): void {
    const tabs = ['daily', 'monthly', 'yearly', 'range', 'purchase', 'supplier-due', 'customer-due', 'stock', 'expense', 'profit-loss'];
    this.activeTab = tabs[index] as any;
    
    switch (this.activeTab) {
      case 'daily':
        if (!this.dailyData) this.loadDaily();
        break;
      case 'monthly':
        if (!this.monthlyData) this.loadMonthly();
        break;
      case 'yearly':
        if (!this.yearlyData) this.loadYearly();
        break;
      case 'range':
        if (this.rangeData.length === 0) this.loadRange();
        break;
      case 'purchase':
        if (!this.purchaseData) this.loadPurchaseReport();
        break;
      case 'supplier-due':
        if (this.supplierDueData.length === 0) this.loadSupplierDue();
        break;
      case 'customer-due':
        if (this.customerDueData.length === 0) this.loadCustomerDue();
        break;
      case 'stock':
        if (this.stockData.length === 0) this.loadStockReport();
        break;
      case 'expense':
        if (!this.expenseData) this.loadExpenseReport();
        break;
      case 'profit-loss':
        if (!this.plData) this.loadProfitLoss();
        break;
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  📈 SALES REPORTS
  // ═══════════════════════════════════════════════════════════════

  loadDaily(): void {
    if (!this.dailyDate) return;
    this.dailyLoading = true;
    this.loading = true;
    this.reportService.getDailySales(this.dailyDate).subscribe({
      next: (res) => {
        this.dailyLoading = false;
        this.loading = false;
        if (res.success) {
          this.dailyData = res.data;
          this.loadDailyInvoiceDetails();
          this.toast.success('Daily report loaded.');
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

  loadDailyInvoiceDetails(): void {
    if (!this.dailyData) {
      this.dailyInvoiceDetails = [];
      this.dailyInvoiceDataSource.data = [];
      return;
    }
    const invoices = (this.dailyData as any).invoices || [];
    if (invoices.length > 0) {
      this.dailyInvoiceDetails = invoices.map((inv: any) => ({
        invoiceNo: inv.invoiceNo || 'N/A',
        time: inv.time || new Date(inv.saleDate || Date.now()).toLocaleTimeString(),
        customer: inv.customerName || 'Walk-in',
        total: inv.grandTotal || 0,
        discount: inv.discountAmount || 0,
        netTotal: (inv.grandTotal || 0) - (inv.discountAmount || 0),
        paid: inv.paidAmount || 0,
        due: inv.dueAmount || 0,
        status: inv.dueAmount > 0 ? 'Due' : 'Completed'
      }));
      this.dailyInvoiceDataSource.data = this.dailyInvoiceDetails;
    } else {
      this.dailyInvoiceDetails = [{
        invoiceNo: 'SUMMARY',
        time: '',
        customer: 'Total',
        total: this.dailyData.totalSales || 0,
        discount: this.dailyData.totalDiscount || 0,
        netTotal: this.dailyData.netSales || 0,
        paid: this.dailyData.totalPaid || 0,
        due: this.dailyData.totalDue || 0,
        status: this.dailyData.totalDue > 0 ? 'Due' : 'Completed'
      }];
      this.dailyInvoiceDataSource.data = this.dailyInvoiceDetails;
    }
  }

  loadMonthly(): void {
    this.monthlyLoading = true;
    this.loading = true;
    this.reportService.getMonthlySales(this.monthlyYear, this.monthlyMonth).subscribe({
      next: (res) => {
        this.monthlyLoading = false;
        this.loading = false;
        if (res.success) {
          this.monthlyData = res.data;
          this.loadMonthlyInvoiceDetails();
          this.toast.success('Monthly report loaded.');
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

  loadMonthlyInvoiceDetails(): void {
  if (!this.monthlyData) {
    this.monthlyInvoiceDetails = [];
    this.monthlyInvoiceDataSource.data = [];
    return;
  }
  
  const invoices = (this.monthlyData as any).invoices || [];
  
  if (invoices.length > 0) {
    this.monthlyInvoiceDetails = invoices.map((inv: any) => ({
      date: new Date(inv.saleDate || Date.now()).toLocaleDateString(),
      invoiceNo: inv.invoiceNo || inv.invoiceNumber || 'N/A',
      customer: inv.customerName || inv.customer || 'Walk-in',
      total: inv.grandTotal || inv.total || 0,
      paid: inv.paidAmount || inv.paid || 0,
      due: inv.dueAmount || inv.due || 0,
      status: (inv.dueAmount || inv.due || 0) > 0 ? 'Due' : 'Completed'
    }));
    this.monthlyInvoiceDataSource.data = this.monthlyInvoiceDetails;
  } else {
    const dailySales = this.monthlyData.dailySales || [];
    if (dailySales.length > 0) {
      this.monthlyInvoiceDetails = dailySales.map((day: any) => ({
        date: day.label || day.date || 'N/A',
        invoiceNo: 'SUMMARY',
        customer: `${day.totalInvoices || 0} invoices`,
        total: day.grandTotal || day.totalSales || 0,
        paid: day.paidAmount || 0,
        due: day.dueAmount || 0,
        status: (day.dueAmount || 0) > 0 ? 'Due' : 'Completed'
      }));
    } else {
      // ✅ Fix: Use totalSales and safe access with nullish coalescing
      const totalSales = this.monthlyData.totalSales ?? 0;
      const totalPaid = this.monthlyData.totalPaid ?? totalSales;  // ✅ Safe access
      const totalDue = this.monthlyData.totalDue ?? 0;            // ✅ Safe access with default 0
      
      this.monthlyInvoiceDetails = [{
        date: this.getMonthName(this.monthlyMonth),
        invoiceNo: 'SUMMARY',
        customer: 'Total',
        total: totalSales,
        paid: totalPaid,
        due: totalDue,
        status: totalDue > 0 ? 'Due' : 'Completed'  // ✅ Now safe
      }];
    }
    this.monthlyInvoiceDataSource.data = this.monthlyInvoiceDetails;
  }
}

  loadYearly(): void {
    this.yearlyLoading = true;
    this.loading = true;
    this.reportService.getYearlySales(this.yearlyYear).subscribe({
      next: (res) => {
        this.yearlyLoading = false;
        this.loading = false;
        if (res.success) {
          this.yearlyData = res.data;
          this.loadYearlyInvoiceDetails();
          this.toast.success('Yearly report loaded.');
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

  loadYearlyInvoiceDetails(): void {
    if (!this.yearlyData) {
      this.yearlyInvoiceDetails = [];
      this.yearlyInvoiceDataSource.data = [];
      return;
    }
    const invoices = (this.yearlyData as any).invoices || [];
    if (invoices.length > 0) {
      this.yearlyInvoiceDetails = invoices.map((inv: any) => ({
        month: new Date(inv.saleDate || Date.now()).toLocaleString('en', { month: 'short' }),
        invoiceNo: inv.invoiceNo || 'N/A',
        date: new Date(inv.saleDate || Date.now()).toLocaleDateString(),
        customer: inv.customerName || 'Walk-in',
        total: inv.grandTotal || 0,
        paid: inv.paidAmount || 0,
        due: inv.dueAmount || 0
      }));
      this.yearlyInvoiceDataSource.data = this.yearlyInvoiceDetails;
    } else {
      const monthlySales = this.yearlyData.monthlySales || [];
      if (monthlySales.length > 0) {
        this.yearlyInvoiceDetails = monthlySales.map((month: any) => ({
          month: month.monthName || 'N/A',
          invoiceNo: 'SUMMARY',
          date: `${month.totalOrders || 0} orders`,
          customer: 'Total',
          total: month.totalSales || 0,
          paid: 0,
          due: 0
        }));
      } else {
        this.yearlyInvoiceDetails = [{
          month: `Year ${this.yearlyYear}`,
          invoiceNo: 'SUMMARY',
          date: `${this.yearlyData.totalOrders || 0} orders`,
          customer: 'Total',
          total: this.yearlyData.totalSales || 0,
          paid: 0,
          due: 0
        }];
      }
      this.yearlyInvoiceDataSource.data = this.yearlyInvoiceDetails;
    }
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
          this.rangeData = res.data;
          this.calculateRangeTotals();
          this.loadRangeInvoiceDetails();
          this.toast.success('Range report loaded.');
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

  loadRangeInvoiceDetails(): void {
    if (this.rangeData.length === 0) {
      this.rangeInvoiceDetails = [];
      this.rangeInvoiceDataSource.data = [];
      return;
    }
    const allInvoices: any[] = [];
    this.rangeData.forEach((day: any) => {
      const invoices = day.invoices || [];
      if (invoices.length > 0) {
        invoices.forEach((inv: any) => {
          allInvoices.push({
            date: day.label || new Date(inv.saleDate || Date.now()).toLocaleDateString(),
            invoiceNo: inv.invoiceNo || 'N/A',
            customer: inv.customerName || 'Walk-in',
            total: inv.grandTotal || 0,
            discount: inv.discountAmount || 0,
            netTotal: (inv.grandTotal || 0) - (inv.discountAmount || 0),
            paid: inv.paidAmount || 0,
            due: inv.dueAmount || 0,
            status: inv.dueAmount > 0 ? 'Due' : 'Completed'
          });
        });
      } else {
        allInvoices.push({
          date: day.label || 'N/A',
          invoiceNo: 'SUMMARY',
          customer: `${day.totalInvoices || 0} invoices`,
          total: day.grandTotal || 0,
          discount: 0,
          netTotal: day.grandTotal || 0,
          paid: day.paidAmount || 0,
          due: day.dueAmount || 0,
          status: day.dueAmount > 0 ? 'Due' : 'Completed'
        });
      }
    });
    this.rangeInvoiceDetails = allInvoices;
    this.rangeInvoiceDataSource.data = allInvoices;
  }

  private calculateRangeTotals(): void {
    this.rangeTotalOrders = this.rangeData.reduce((sum, d) => sum + d.totalInvoices, 0);
    this.rangeTotalRevenue = this.rangeData.reduce((sum, d) => sum + d.grandTotal, 0);
    this.rangeTotalPaid = this.rangeData.reduce((sum, d) => sum + d.paidAmount, 0);
    this.rangeTotalDue = this.rangeData.reduce((sum, d) => sum + d.dueAmount, 0);
  }

  // ═══════════════════════════════════════════════════════════════
  //  🛒 PURCHASE REPORT
  // ═══════════════════════════════════════════════════════════════

  loadPurchaseReport(): void {
    if (!this.purchaseFromDate || !this.purchaseToDate) {
      this.toast.warning('Please select both dates.');
      return;
    }
    this.purchaseLoading = true;
    this.loading = true;
    this.reportService.getPurchaseReport(this.purchaseFromDate, this.purchaseToDate).subscribe({
      next: (res) => {
        this.purchaseLoading = false;
        this.loading = false;
        if (res.success) {
          this.purchaseData = res.data;
          this.purchaseInvoiceDataSource.data = res.data.items || [];
          this.toast.success('Purchase report loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load purchase report.');
        }
      },
      error: () => {
        this.purchaseLoading = false;
        this.loading = false;
        this.toast.error('Failed to load purchase report.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  👤 SUPPLIER DUE
  // ═══════════════════════════════════════════════════════════════

  loadSupplierDue(): void {
    this.supplierDueLoading = true;
    this.loading = true;
    this.reportService.getSupplierDueReport().subscribe({
      next: (res) => {
        this.supplierDueLoading = false;
        this.loading = false;
        if (res.success) {
          this.supplierDueData = res.data || [];
          this.toast.success('Supplier due report loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load supplier due report.');
        }
      },
      error: () => {
        this.supplierDueLoading = false;
        this.loading = false;
        this.toast.error('Failed to load supplier due report.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  👤 CUSTOMER DUE
  // ═══════════════════════════════════════════════════════════════

  loadCustomerDue(): void {
    this.customerDueLoading = true;
    this.loading = true;
    this.reportService.getCustomerDueReport().subscribe({
      next: (res) => {
        this.customerDueLoading = false;
        this.loading = false;
        if (res.success) {
          this.customerDueData = res.data || [];
          this.toast.success('Customer due report loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load customer due report.');
        }
      },
      error: () => {
        this.customerDueLoading = false;
        this.loading = false;
        this.toast.error('Failed to load customer due report.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  📦 STOCK REPORT
  // ═══════════════════════════════════════════════════════════════

  loadStockReport(): void {
    this.stockLoading = true;
    this.loading = true;
    this.reportService.getStockReport().subscribe({
      next: (res) => {
        this.stockLoading = false;
        this.loading = false;
        if (res.success) {
          this.stockData = res.data || [];
          this.toast.success('Stock report loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load stock report.');
        }
      },
      error: () => {
        this.stockLoading = false;
        this.loading = false;
        this.toast.error('Failed to load stock report.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  💸 EXPENSE REPORT
  // ═══════════════════════════════════════════════════════════════

  loadExpenseReport(): void {
    if (!this.expenseFromDate || !this.expenseToDate) {
      this.toast.warning('Please select both dates.');
      return;
    }
    this.expenseLoading = true;
    this.loading = true;
    this.reportService.getExpenseReport(this.expenseFromDate, this.expenseToDate).subscribe({
      next: (res) => {
        this.expenseLoading = false;
        this.loading = false;
        if (res.success) {
          this.expenseData = res.data;
          this.toast.success('Expense report loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load expense report.');
        }
      },
      error: () => {
        this.expenseLoading = false;
        this.loading = false;
        this.toast.error('Failed to load expense report.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  💰 PROFIT & LOSS
  // ═══════════════════════════════════════════════════════════════

  loadProfitLoss(): void {
    if (!this.plFromDate || !this.plToDate) {
      this.toast.warning('Please select both dates.');
      return;
    }
    this.plLoading = true;
    this.loading = true;
    this.reportService.getProfitLoss(this.plFromDate, this.plToDate).subscribe({
      next: (res) => {
        this.plLoading = false;
        this.loading = false;
        if (res.success) {
          this.plData = res.data;
          this.toast.success('Profit & Loss report loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load profit & loss report.');
        }
      },
      error: () => {
        this.plLoading = false;
        this.loading = false;
        this.toast.error('Failed to load profit & loss report.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  📋 EXPORT FUNCTIONS
  // ═══════════════════════════════════════════════════════════════

  async exportPDF(): Promise<void> {
    switch (this.activeTab) {
      case 'daily':
        await this.exportDailyPDF();
        break;
      case 'monthly':
        await this.exportMonthlyPDF();
        break;
      case 'yearly':
        await this.exportYearlyPDF();
        break;
      case 'range':
        await this.exportRangePDF();
        break;
      case 'purchase':
        await this.exportPurchasePDF();
        break;
      case 'supplier-due':
        await this.exportSupplierDuePDF();
        break;
      case 'customer-due':
        await this.exportCustomerDuePDF();
        break;
      case 'stock':
        await this.exportStockPDF();
        break;
      case 'expense':
        await this.exportExpensePDF();
        break;
      case 'profit-loss':
        await this.exportProfitLossPDF();
        break;
    }
  }

  async exportExcel(): Promise<void> {
    switch (this.activeTab) {
      case 'daily':
        await this.exportDailyExcel();
        break;
      case 'monthly':
        await this.exportMonthlyExcel();
        break;
      case 'yearly':
        await this.exportYearlyExcel();
        break;
      case 'range':
        await this.exportRangeExcel();
        break;
      case 'purchase':
        await this.exportPurchaseExcel();
        break;
      case 'supplier-due':
        await this.exportSupplierDueExcel();
        break;
      case 'customer-due':
        await this.exportCustomerDueExcel();
        break;
      case 'stock':
        await this.exportStockExcel();
        break;
      case 'expense':
        await this.exportExpenseExcel();
        break;
      case 'profit-loss':
        await this.exportProfitLossExcel();
        break;
    }
  }

  async exportCSV(): Promise<void> {
    switch (this.activeTab) {
      case 'daily':
        await this.exportDailyCSV();
        break;
      case 'monthly':
        await this.exportMonthlyCSV();
        break;
      case 'yearly':
        await this.exportYearlyCSV();
        break;
      case 'range':
        await this.exportRangeCSV();
        break;
      case 'purchase':
        await this.exportPurchaseCSV();
        break;
      case 'supplier-due':
        await this.exportSupplierDueCSV();
        break;
      case 'customer-due':
        await this.exportCustomerDueCSV();
        break;
      case 'stock':
        await this.exportStockCSV();
        break;
      case 'expense':
        await this.exportExpenseCSV();
        break;
      case 'profit-loss':
        await this.exportProfitLossCSV();
        break;
    }
  }

  // ─── Daily Export ──────────────────────────────────────────────
  async exportDailyPDF(): Promise<void> {
    if (!this.dailyData) { this.toast.warning('No data to export.'); return; }
    const data = this.dailyInvoiceDetails.length > 0 ? this.dailyInvoiceDetails : [this.dailyData];
    const cols: ExportColumn[] = [
      { key: 'invoiceNo', label: 'Invoice' }, { key: 'time', label: 'Time' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'discount', label: 'Discount' }, { key: 'netTotal', label: 'Net' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToPdf(data, cols, `Daily Sales - ${this.dailyDate}`, `Daily_Sales_${this.dailyDate}`);
  }

  async exportMonthlyPDF(): Promise<void> {
    if (!this.monthlyData) { this.toast.warning('No data to export.'); return; }
    const data = this.monthlyInvoiceDetails.length > 0 ? this.monthlyInvoiceDetails : this.monthlyData.dailySales || [];
    const cols: ExportColumn[] = [
      { key: 'date', label: 'Date' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToPdf(data, cols, `Monthly Sales - ${this.monthlyData.monthName} ${this.monthlyData.year}`, `Monthly_Sales_${this.monthlyYear}_${this.monthlyMonth}`);
  }

  async exportYearlyPDF(): Promise<void> {
    if (!this.yearlyData) { this.toast.warning('No data to export.'); return; }
    const data = this.yearlyInvoiceDetails.length > 0 ? this.yearlyInvoiceDetails : this.yearlyData.monthlySales || [];
    const cols: ExportColumn[] = [
      { key: 'month', label: 'Month' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'date', label: 'Date' }, { key: 'customer', label: 'Customer' },
      { key: 'total', label: 'Total' }, { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }
    ];
    await this.exportService.exportToPdf(data, cols, `Yearly Sales - ${this.yearlyYear}`, `Yearly_Sales_${this.yearlyYear}`);
  }

  async exportRangePDF(): Promise<void> {
    if (this.rangeData.length === 0) { this.toast.warning('No data to export.'); return; }
    const data = this.rangeInvoiceDetails.length > 0 ? this.rangeInvoiceDetails : this.rangeData;
    const cols: ExportColumn[] = [
      { key: 'date', label: 'Date' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'discount', label: 'Discount' }, { key: 'netTotal', label: 'Net' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToPdf(data, cols, `Sales Report ${this.fromDate} to ${this.toDate}`, `Sales_Report_${this.fromDate}_to_${this.toDate}`);
  }

  // ─── Purchase Export ────────────────────────────────────────────
  async exportPurchasePDF(): Promise<void> {
    if (!this.purchaseData) { this.toast.warning('No data to export.'); return; }
    const data = this.purchaseData.items || [];
    const cols: ExportColumn[] = [
      { key: 'purchaseNo', label: 'Purchase' }, { key: 'supplierName', label: 'Supplier' },
      { key: 'purchaseDate', label: 'Date' }, { key: 'grandTotal', label: 'Total' },
      { key: 'paidAmount', label: 'Paid' }, { key: 'dueAmount', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToPdf(data, cols, `Purchase Report ${this.purchaseFromDate} to ${this.purchaseToDate}`, `Purchase_Report_${this.purchaseFromDate}_to_${this.purchaseToDate}`);
  }

  // ─── Supplier Due Export ────────────────────────────────────────
  async exportSupplierDuePDF(): Promise<void> {
    if (this.supplierDueData.length === 0) { this.toast.warning('No data to export.'); return; }
    const cols: ExportColumn[] = [
      { key: 'supplierName', label: 'Supplier' }, { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' }, { key: 'totalPurchase', label: 'Total Purchase' },
      { key: 'totalPaid', label: 'Total Paid' }, { key: 'currentDue', label: 'Current Due' }
    ];
    await this.exportService.exportToPdf(this.supplierDueData, cols, 'Supplier Due Report', 'Supplier_Due_Report');
  }

  // ─── Customer Due Export ────────────────────────────────────────
  async exportCustomerDuePDF(): Promise<void> {
    if (this.customerDueData.length === 0) { this.toast.warning('No data to export.'); return; }
    const cols: ExportColumn[] = [
      { key: 'customerName', label: 'Customer' }, { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' }, { key: 'totalSale', label: 'Total Sale' },
      { key: 'totalPaid', label: 'Total Paid' }, { key: 'currentDue', label: 'Current Due' }
    ];
    await this.exportService.exportToPdf(this.customerDueData, cols, 'Customer Due Report', 'Customer_Due_Report');
  }

  // ─── Stock Export ───────────────────────────────────────────────
  async exportStockPDF(): Promise<void> {
    if (this.stockData.length === 0) { this.toast.warning('No data to export.'); return; }
    const cols: ExportColumn[] = [
      { key: 'productName', label: 'Product' }, { key: 'categoryName', label: 'Category' },
      { key: 'currentStock', label: 'Stock' }, { key: 'reorderLevel', label: 'Reorder' },
      { key: 'stockValue', label: 'Value' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToPdf(this.stockData, cols, 'Stock Report', 'Stock_Report');
  }

  // ─── Expense Export ─────────────────────────────────────────────
  async exportExpensePDF(): Promise<void> {
    if (!this.expenseData) { this.toast.warning('No data to export.'); return; }
    const data = this.expenseData.items || [];
    const cols: ExportColumn[] = [
      { key: 'expenseNo', label: 'Expense' }, { key: 'categoryName', label: 'Category' },
      { key: 'title', label: 'Title' }, { key: 'amount', label: 'Amount' },
      { key: 'expenseDate', label: 'Date' }, { key: 'paymentMethod', label: 'Method' }
    ];
    await this.exportService.exportToPdf(data, cols, `Expense Report ${this.expenseFromDate} to ${this.expenseToDate}`, `Expense_Report_${this.expenseFromDate}_to_${this.expenseToDate}`);
  }

  // ─── Profit & Loss Export ───────────────────────────────────────
  async exportProfitLossPDF(): Promise<void> {
    if (!this.plData) { this.toast.warning('No data to export.'); return; }
    const data = [{
      'Gross Sales': this.plData.grossSales,
      'Sales Discount': this.plData.salesDiscount,
      'Sales Return': this.plData.salesReturn,
      'Net Sales': this.plData.netSales,
      'COGS': this.plData.costOfGoodsSold,
      'Gross Profit': this.plData.grossProfit,
      'Total Expenses': this.plData.totalExpenses,
      'Net Profit': this.plData.netProfit,
      'Profit Margin': this.plData.profitMargin + '%'
    }];
    const cols: ExportColumn[] = [
      { key: 'Gross Sales', label: 'Gross Sales' }, { key: 'Sales Discount', label: 'Sales Discount' },
      { key: 'Sales Return', label: 'Sales Return' }, { key: 'Net Sales', label: 'Net Sales' },
      { key: 'COGS', label: 'COGS' }, { key: 'Gross Profit', label: 'Gross Profit' },
      { key: 'Total Expenses', label: 'Total Expenses' }, { key: 'Net Profit', label: 'Net Profit' },
      { key: 'Profit Margin', label: 'Profit Margin' }
    ];
    await this.exportService.exportToPdf(data, cols, `Profit & Loss ${this.plFromDate} to ${this.plToDate}`, `Profit_Loss_${this.plFromDate}_to_${this.plToDate}`);
  }

  // ─── Excel & CSV Exports ──────────────────────────────────────
  async exportDailyExcel(): Promise<void> {
    if (!this.dailyData) { this.toast.warning('No data to export.'); return; }
    const data = this.dailyInvoiceDetails.length > 0 ? this.dailyInvoiceDetails : [this.dailyData];
    const cols: ExportColumn[] = [
      { key: 'invoiceNo', label: 'Invoice' }, { key: 'time', label: 'Time' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'discount', label: 'Discount' }, { key: 'netTotal', label: 'Net' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToExcel(data, cols, `Daily_Sales_${this.dailyDate}`);
  }

  async exportMonthlyExcel(): Promise<void> {
    if (!this.monthlyData) { this.toast.warning('No data to export.'); return; }
    const data = this.monthlyInvoiceDetails.length > 0 ? this.monthlyInvoiceDetails : this.monthlyData.dailySales || [];
    const cols: ExportColumn[] = [
      { key: 'date', label: 'Date' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToExcel(data, cols, `Monthly_Sales_${this.monthlyYear}_${this.monthlyMonth}`);
  }

  async exportYearlyExcel(): Promise<void> {
    if (!this.yearlyData) { this.toast.warning('No data to export.'); return; }
    const data = this.yearlyInvoiceDetails.length > 0 ? this.yearlyInvoiceDetails : this.yearlyData.monthlySales || [];
    const cols: ExportColumn[] = [
      { key: 'month', label: 'Month' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'date', label: 'Date' }, { key: 'customer', label: 'Customer' },
      { key: 'total', label: 'Total' }, { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }
    ];
    await this.exportService.exportToExcel(data, cols, `Yearly_Sales_${this.yearlyYear}`);
  }

  async exportRangeExcel(): Promise<void> {
    if (this.rangeData.length === 0) { this.toast.warning('No data to export.'); return; }
    const data = this.rangeInvoiceDetails.length > 0 ? this.rangeInvoiceDetails : this.rangeData;
    const cols: ExportColumn[] = [
      { key: 'date', label: 'Date' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'discount', label: 'Discount' }, { key: 'netTotal', label: 'Net' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ];
    await this.exportService.exportToExcel(data, cols, `Sales_Report_${this.fromDate}_to_${this.toDate}`);
  }

  async exportPurchaseExcel(): Promise<void> {
    if (!this.purchaseData) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToExcel(this.purchaseData.items || [], [
      { key: 'purchaseNo', label: 'Purchase' }, { key: 'supplierName', label: 'Supplier' },
      { key: 'purchaseDate', label: 'Date' }, { key: 'grandTotal', label: 'Total' },
      { key: 'paidAmount', label: 'Paid' }, { key: 'dueAmount', label: 'Due' }, { key: 'status', label: 'Status' }
    ], `Purchase_Report_${this.purchaseFromDate}_to_${this.purchaseToDate}`);
  }

  async exportSupplierDueExcel(): Promise<void> {
    if (this.supplierDueData.length === 0) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToExcel(this.supplierDueData, [
      { key: 'supplierName', label: 'Supplier' }, { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' }, { key: 'totalPurchase', label: 'Total Purchase' },
      { key: 'totalPaid', label: 'Total Paid' }, { key: 'currentDue', label: 'Current Due' }
    ], 'Supplier_Due_Report');
  }

  async exportCustomerDueExcel(): Promise<void> {
    if (this.customerDueData.length === 0) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToExcel(this.customerDueData, [
      { key: 'customerName', label: 'Customer' }, { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' }, { key: 'totalSale', label: 'Total Sale' },
      { key: 'totalPaid', label: 'Total Paid' }, { key: 'currentDue', label: 'Current Due' }
    ], 'Customer_Due_Report');
  }

  async exportStockExcel(): Promise<void> {
    if (this.stockData.length === 0) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToExcel(this.stockData, [
      { key: 'productName', label: 'Product' }, { key: 'categoryName', label: 'Category' },
      { key: 'currentStock', label: 'Stock' }, { key: 'reorderLevel', label: 'Reorder' },
      { key: 'stockValue', label: 'Value' }, { key: 'status', label: 'Status' }
    ], 'Stock_Report');
  }

  async exportExpenseExcel(): Promise<void> {
    if (!this.expenseData) { this.toast.warning('No data to export.'); return; }
    await this.exportService.exportToExcel(this.expenseData.items || [], [
      { key: 'expenseNo', label: 'Expense' }, { key: 'categoryName', label: 'Category' },
      { key: 'title', label: 'Title' }, { key: 'amount', label: 'Amount' },
      { key: 'expenseDate', label: 'Date' }, { key: 'paymentMethod', label: 'Method' }
    ], `Expense_Report_${this.expenseFromDate}_to_${this.expenseToDate}`);
  }

  async exportProfitLossExcel(): Promise<void> {
    if (!this.plData) { this.toast.warning('No data to export.'); return; }
    const data = [{
      'Gross Sales': this.plData.grossSales,
      'Sales Discount': this.plData.salesDiscount,
      'Sales Return': this.plData.salesReturn,
      'Net Sales': this.plData.netSales,
      'COGS': this.plData.costOfGoodsSold,
      'Gross Profit': this.plData.grossProfit,
      'Total Expenses': this.plData.totalExpenses,
      'Net Profit': this.plData.netProfit,
      'Profit Margin': this.plData.profitMargin + '%'
    }];
    await this.exportService.exportToExcel(data, [
      { key: 'Gross Sales', label: 'Gross Sales' }, { key: 'Sales Discount', label: 'Sales Discount' },
      { key: 'Sales Return', label: 'Sales Return' }, { key: 'Net Sales', label: 'Net Sales' },
      { key: 'COGS', label: 'COGS' }, { key: 'Gross Profit', label: 'Gross Profit' },
      { key: 'Total Expenses', label: 'Total Expenses' }, { key: 'Net Profit', label: 'Net Profit' },
      { key: 'Profit Margin', label: 'Profit Margin' }
    ], `Profit_Loss_${this.plFromDate}_to_${this.plToDate}`);
  }

  // ─── CSV Exports ──────────────────────────────────────────────
  async exportDailyCSV(): Promise<void> {
    if (!this.dailyData) { this.toast.warning('No data to export.'); return; }
    const data = this.dailyInvoiceDetails.length > 0 ? this.dailyInvoiceDetails : [this.dailyData];
    this.exportService.exportToCsv(data, [
      { key: 'invoiceNo', label: 'Invoice' }, { key: 'time', label: 'Time' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'discount', label: 'Discount' }, { key: 'netTotal', label: 'Net' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ], `Daily_Sales_${this.dailyDate}`);
  }

  async exportMonthlyCSV(): Promise<void> {
    if (!this.monthlyData) { this.toast.warning('No data to export.'); return; }
    const data = this.monthlyInvoiceDetails.length > 0 ? this.monthlyInvoiceDetails : this.monthlyData.dailySales || [];
    this.exportService.exportToCsv(data, [
      { key: 'date', label: 'Date' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ], `Monthly_Sales_${this.monthlyYear}_${this.monthlyMonth}`);
  }

  async exportYearlyCSV(): Promise<void> {
    if (!this.yearlyData) { this.toast.warning('No data to export.'); return; }
    const data = this.yearlyInvoiceDetails.length > 0 ? this.yearlyInvoiceDetails : this.yearlyData.monthlySales || [];
    this.exportService.exportToCsv(data, [
      { key: 'month', label: 'Month' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'date', label: 'Date' }, { key: 'customer', label: 'Customer' },
      { key: 'total', label: 'Total' }, { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }
    ], `Yearly_Sales_${this.yearlyYear}`);
  }

  async exportRangeCSV(): Promise<void> {
    if (this.rangeData.length === 0) { this.toast.warning('No data to export.'); return; }
    const data = this.rangeInvoiceDetails.length > 0 ? this.rangeInvoiceDetails : this.rangeData;
    this.exportService.exportToCsv(data, [
      { key: 'date', label: 'Date' }, { key: 'invoiceNo', label: 'Invoice' },
      { key: 'customer', label: 'Customer' }, { key: 'total', label: 'Total' },
      { key: 'discount', label: 'Discount' }, { key: 'netTotal', label: 'Net' },
      { key: 'paid', label: 'Paid' }, { key: 'due', label: 'Due' }, { key: 'status', label: 'Status' }
    ], `Sales_Report_${this.fromDate}_to_${this.toDate}`);
  }

  async exportPurchaseCSV(): Promise<void> {
    if (!this.purchaseData) { this.toast.warning('No data to export.'); return; }
    this.exportService.exportToCsv(this.purchaseData.items || [], [
      { key: 'purchaseNo', label: 'Purchase' }, { key: 'supplierName', label: 'Supplier' },
      { key: 'purchaseDate', label: 'Date' }, { key: 'grandTotal', label: 'Total' },
      { key: 'paidAmount', label: 'Paid' }, { key: 'dueAmount', label: 'Due' }, { key: 'status', label: 'Status' }
    ], `Purchase_Report_${this.purchaseFromDate}_to_${this.purchaseToDate}`);
  }

  async exportSupplierDueCSV(): Promise<void> {
    if (this.supplierDueData.length === 0) { this.toast.warning('No data to export.'); return; }
    this.exportService.exportToCsv(this.supplierDueData, [
      { key: 'supplierName', label: 'Supplier' }, { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' }, { key: 'totalPurchase', label: 'Total Purchase' },
      { key: 'totalPaid', label: 'Total Paid' }, { key: 'currentDue', label: 'Current Due' }
    ], 'Supplier_Due_Report');
  }

  async exportCustomerDueCSV(): Promise<void> {
    if (this.customerDueData.length === 0) { this.toast.warning('No data to export.'); return; }
    this.exportService.exportToCsv(this.customerDueData, [
      { key: 'customerName', label: 'Customer' }, { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' }, { key: 'totalSale', label: 'Total Sale' },
      { key: 'totalPaid', label: 'Total Paid' }, { key: 'currentDue', label: 'Current Due' }
    ], 'Customer_Due_Report');
  }

  async exportStockCSV(): Promise<void> {
    if (this.stockData.length === 0) { this.toast.warning('No data to export.'); return; }
    this.exportService.exportToCsv(this.stockData, [
      { key: 'productName', label: 'Product' }, { key: 'categoryName', label: 'Category' },
      { key: 'currentStock', label: 'Stock' }, { key: 'reorderLevel', label: 'Reorder' },
      { key: 'stockValue', label: 'Value' }, { key: 'status', label: 'Status' }
    ], 'Stock_Report');
  }

  async exportExpenseCSV(): Promise<void> {
    if (!this.expenseData) { this.toast.warning('No data to export.'); return; }
    this.exportService.exportToCsv(this.expenseData.items || [], [
      { key: 'expenseNo', label: 'Expense' }, { key: 'categoryName', label: 'Category' },
      { key: 'title', label: 'Title' }, { key: 'amount', label: 'Amount' },
      { key: 'expenseDate', label: 'Date' }, { key: 'paymentMethod', label: 'Method' }
    ], `Expense_Report_${this.expenseFromDate}_to_${this.expenseToDate}`);
  }

  async exportProfitLossCSV(): Promise<void> {
    if (!this.plData) { this.toast.warning('No data to export.'); return; }
    const data = [{
      'Gross Sales': this.plData.grossSales,
      'Sales Discount': this.plData.salesDiscount,
      'Sales Return': this.plData.salesReturn,
      'Net Sales': this.plData.netSales,
      'COGS': this.plData.costOfGoodsSold,
      'Gross Profit': this.plData.grossProfit,
      'Total Expenses': this.plData.totalExpenses,
      'Net Profit': this.plData.netProfit,
      'Profit Margin': this.plData.profitMargin + '%'
    }];
    this.exportService.exportToCsv(data, [
      { key: 'Gross Sales', label: 'Gross Sales' }, { key: 'Sales Discount', label: 'Sales Discount' },
      { key: 'Sales Return', label: 'Sales Return' }, { key: 'Net Sales', label: 'Net Sales' },
      { key: 'COGS', label: 'COGS' }, { key: 'Gross Profit', label: 'Gross Profit' },
      { key: 'Total Expenses', label: 'Total Expenses' }, { key: 'Net Profit', label: 'Net Profit' },
      { key: 'Profit Margin', label: 'Profit Margin' }
    ], `Profit_Loss_${this.plFromDate}_to_${this.plToDate}`);
  }
}