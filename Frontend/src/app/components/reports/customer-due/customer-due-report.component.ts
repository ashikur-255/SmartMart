// src/app/components/reports/customer-due/customer-due-report.component.ts

import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatSortModule } from '@angular/material/sort';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { ReportService } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService } from '../../../core/services/export.service';
import { CustomerDueReportDto } from '../../../models/report.model';
import { ApiResponse } from '../../../models/auth.model';

@Component({
  selector: 'app-customer-due-report',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule,
    MatCardModule, 
    MatButtonModule, 
    MatIconModule,
    MatFormFieldModule, 
    MatInputModule,
    MatProgressSpinnerModule, 
    MatTableModule,
    MatSortModule, 
    MatPaginatorModule,
    MatChipsModule, 
    MatTooltipModule,
    MatMenuModule, 
    MatBadgeModule, 
    MatTabsModule,
    MatDividerModule
  ],
  templateUrl: './customer-due-report.component.html',
  styleUrls: ['./customer-due-report.component.css']
})
export class CustomerDueReportComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  
  // Data
  data: CustomerDueReportDto[] = [];
  filtered: CustomerDueReportDto[] = [];
  paginatedData: CustomerDueReportDto[] = [];
  loading = false;
  search = '';
  
  // Filters
  dueFilter: 'all' | 'has-due' | 'no-due' | 'overdue' = 'all';
  sortBy: 'customerName' | 'currentDue' | 'totalSale' | 'openingDue' = 'customerName';
  sortDirection: 'asc' | 'desc' = 'asc';
  
  // Pagination
  pageSize = 10;
  pageSizeOptions = [5, 10, 25, 50, 100];
  currentPage = 0;
  
  // Display columns - Matched with your backend DTO
  displayedColumns = ['sl', 'customerName', 'phone', 'openingDue', 'totalSale', 'totalPaid', 'currentDue', 'status', 'actions'];
  
  // Statistics
  stats = {
    totalCustomers: 0,
    totalOpeningDue: 0,
    totalSales: 0,
    totalPaid: 0,
    totalDiscount: 0,
    totalCurrentDue: 0,
    averageDue: 0,
    maxDue: 0,
    customersWithDue: 0,
    overdueCustomers: 0,
    collectionRate: 0
  };

  // For template
  currentDate = new Date();

  // Selected customer for details
  selectedCustomer: CustomerDueReportDto | null = null;
  showCustomerDetails = false;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService,
    private router: Router,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadReport();
  }

  loadReport(): void {
    this.loading = true;
    this.reportService.getCustomerDueReport().pipe(
      tap((res) => {
        console.log('📊 Customer Due Report Response:', res);
      }),
      catchError((error: any) => {
        console.error('❌ Load report error:', error);
        this.toast.error('Failed to load report. Please try again.');
        this.loading = false;
        return of({ success: false, data: [], message: 'Error' } as unknown as ApiResponse<CustomerDueReportDto[]>);
      })
    ).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res.success && res.data) {
          this.data = res.data;
          console.log(`✅ Loaded ${this.data.length} customers with due`);
          this.calculateStats();
          this.applyFilters();
          this.toast.success(`Customer due report loaded successfully. (${this.data.length} customers)`);
        } else {
          this.toast.error(res.message || 'Failed to load report.');
          this.data = [];
        }
      },
      error: (err: any) => {
        this.loading = false;
        console.error('❌ Error loading report:', err);
        this.toast.error('Network error. Please try again.');
      }
    });
  }

  calculateStats(): void {
    if (!this.data || this.data.length === 0) {
      this.resetStats();
      return;
    }

    const totalCustomers = this.data.length;
    const totalOpeningDue = this.data.reduce((sum, p) => sum + (p.openingDue || 0), 0);
    const totalSales = this.data.reduce((sum, p) => sum + (p.totalSale || 0), 0);
    const totalPaid = this.data.reduce((sum, p) => sum + (p.totalPaid || 0), 0);
    const totalCurrentDue = this.data.reduce((sum, p) => sum + (p.currentDue || 0), 0);
    const maxDue = Math.max(...this.data.map(p => p.currentDue || 0), 0);
    const customersWithDue = this.data.filter(p => (p.currentDue || 0) > 0).length;
    const overdueCustomers = this.data.filter(p => (p.currentDue || 0) > 10000).length;
    const averageDue = totalCustomers > 0 ? totalCurrentDue / totalCustomers : 0;
    const collectionRate = totalSales > 0 ? ((totalPaid / totalSales) * 100) : 0;

    this.stats = {
      totalCustomers,
      totalOpeningDue,
      totalSales,
      totalPaid,
      totalDiscount: 0, // Your backend doesn't have discount yet
      totalCurrentDue,
      averageDue,
      maxDue,
      customersWithDue,
      overdueCustomers,
      collectionRate
    };
  }

  resetStats(): void {
    this.stats = {
      totalCustomers: 0,
      totalOpeningDue: 0,
      totalSales: 0,
      totalPaid: 0,
      totalDiscount: 0,
      totalCurrentDue: 0,
      averageDue: 0,
      maxDue: 0,
      customersWithDue: 0,
      overdueCustomers: 0,
      collectionRate: 0
    };
  }

  applyFilters(): void {
    let filtered = [...this.data];

    if (this.search.trim()) {
      const keyword = this.search.toLowerCase().trim();
      filtered = filtered.filter(customer =>
        customer.customerName.toLowerCase().includes(keyword) ||
        (customer.phone && customer.phone.toLowerCase().includes(keyword))
      );
    }

    switch (this.dueFilter) {
      case 'has-due':
        filtered = filtered.filter(c => (c.currentDue || 0) > 0);
        break;
      case 'no-due':
        filtered = filtered.filter(c => (c.currentDue || 0) === 0);
        break;
      case 'overdue':
        filtered = filtered.filter(c => (c.currentDue || 0) > 10000);
        break;
      default:
        break;
    }

    filtered.sort((a, b) => {
      let aVal: any = a[this.sortBy as keyof CustomerDueReportDto] || 0;
      let bVal: any = b[this.sortBy as keyof CustomerDueReportDto] || 0;
      
      if (typeof aVal === 'string') {
        aVal = aVal.toLowerCase();
        bVal = bVal.toLowerCase();
      }
      
      if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    this.filtered = filtered;
    this.updatePaginatedData();
  }

  updatePaginatedData(): void {
    const start = this.currentPage * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedData = this.filtered.slice(start, end);
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updatePaginatedData();
  }

  changeDueFilter(filter: 'all' | 'has-due' | 'no-due' | 'overdue'): void {
    this.dueFilter = filter;
    this.currentPage = 0;
    this.applyFilters();
  }

  sortData(column: string): void {
    if (this.sortBy === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = column as any;
      this.sortDirection = 'asc';
    }
    this.applyFilters();
  }

  // ─── Helper Methods ──────────────────────────────────────

  getCustomersWithDueCount(): number {
    return this.data.filter(c => (c.currentDue || 0) > 0).length;
  }

  getCustomersWithoutDueCount(): number {
    return this.data.filter(c => (c.currentDue || 0) === 0).length;
  }

  getOverdueCustomersCount(): number {
    return this.data.filter(c => (c.currentDue || 0) > 10000).length;
  }

  getDueStatus(currentDue: number): { label: string; class: string; icon: string } {
    if (currentDue === 0) {
      return { label: 'Clear', class: 'clear', icon: 'check_circle' };
    } else if (currentDue < 5000) {
      return { label: 'Low', class: 'low', icon: 'info' };
    } else if (currentDue < 10000) {
      return { label: 'Medium', class: 'medium', icon: 'warning' };
    } else if (currentDue < 20000) {
      return { label: 'High', class: 'high', icon: 'error' };
    } else {
      return { label: 'Critical', class: 'critical', icon: 'dangerous' };
    }
  }

  getDueColor(currentDue: number): string {
    if (currentDue === 0) return '#22c55e';
    if (currentDue < 5000) return '#f59e0b';
    if (currentDue < 10000) return '#f97316';
    if (currentDue < 20000) return '#ef4444';
    return '#dc2626';
  }

  getTotalDuePercentage(): number {
    return this.stats.totalSales > 0 
      ? (this.stats.totalCurrentDue / this.stats.totalSales) * 100 
      : 0;
  }

  getCustomerCategory(due: number): string {
    if (due === 0) return 'Good Customer';
    if (due < 5000) return 'Low Risk';
    if (due < 10000) return 'Medium Risk';
    if (due < 20000) return 'High Risk';
    return 'Critical Risk';
  }

  // ─── Get Single Customer Data ─────────────────────────────
  
  getCustomerById(customerId: number): CustomerDueReportDto | undefined {
    return this.data.find(c => c.customerId === customerId);
  }

  // ─── Export Methods ──────────────────────────────────────
  
  async exportPDF(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns = [
      { key: 'customerName', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' },
      { key: 'totalSale', label: 'Total Sale' },
      { key: 'totalPaid', label: 'Total Paid' },
      { key: 'currentDue', label: 'Current Due' }
    ];
    await this.exportService.exportToPdf(
      this.filtered, 
      columns, 
      `Customer Due Report (${this.currentDate.toLocaleDateString()})`,
      'Customer_Due_Report'
    );
  }

  async exportExcel(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns = [
      { key: 'customerName', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due (Tk)' },
      { key: 'totalSale', label: 'Total Sale (Tk)' },
      { key: 'totalPaid', label: 'Total Paid (Tk)' },
      { key: 'currentDue', label: 'Current Due (Tk)' }
    ];
    await this.exportService.exportToExcel(
      this.filtered, 
      columns, 
      'Customer_Due_Report'
    );
  }

  async exportCSV(): Promise<void> {
    if (this.filtered.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns = [
      { key: 'customerName', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'currentDue', label: 'Current Due (Tk)' }
    ];
    this.exportService.exportToCsv(
      this.filtered, 
      columns, 
      'Customer_Due_Report'
    );
  }

  // ─── Export Single Customer Data ──────────────────────────
  
  async exportSingleCustomerPDF(customer: CustomerDueReportDto): Promise<void> {
    const columns = [
      { key: 'customerName', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'openingDue', label: 'Opening Due' },
      { key: 'totalSale', label: 'Total Sale' },
      { key: 'totalPaid', label: 'Total Paid' },
      { key: 'currentDue', label: 'Current Due' }
    ];
    
    await this.exportService.exportToPdf(
      [customer], 
      columns, 
      `${customer.customerName} - Due Report`,
      `Customer_${customer.customerName}_Report`
    );
  }

  // ─── Action Methods ──────────────────────────────────────
  
  viewCustomerDetails(customer: CustomerDueReportDto): void {
    if (!customer.customerId) {
      this.toast.warning('Customer ID not found.');
      return;
    }
    
    this.selectedCustomer = customer;
    this.showCustomerDetails = true;
    this.toast.info(`📋 Viewing details for ${customer.customerName}`);
    
    this.router.navigate(['/master/customer'], { 
      queryParams: { 
        id: customer.customerId,
        view: 'details',
        name: customer.customerName
      }
    });
  }

  // ─── ✅ Fixed: Send Reminder ──────────────────────────────────────
  sendReminder(customer: CustomerDueReportDto): void {
    if (!customer.customerId) {
      this.toast.warning('Customer ID not found.');
      return;
    }

    if ((customer.currentDue || 0) <= 0) {
      this.toast.info(`✅ ${customer.customerName} has no pending dues.`);
      return;
    }
    
    if (!customer.phone) {
      this.toast.warning(`No phone number found for ${customer.customerName}`);
      return;
    }
    
    const message = `📨 Send payment reminder to ${customer.customerName}?
      
      📊 Customer Details:
      • Customer: ${customer.customerName}
      • Phone: ${customer.phone || 'N/A'}
      • Total Sale: ৳${(customer.totalSale || 0).toFixed(2)}
      • Total Paid: ৳${(customer.totalPaid || 0).toFixed(2)}
      • Current Due: ৳${(customer.currentDue || 0).toFixed(2)}
      • Due Status: ${this.getDueStatus(customer.currentDue).label}
      
      Send reminder now?`;
    
    if (confirm(message)) {
      this.toast.info(`Sending reminder to ${customer.customerName}...`);
      
      // ✅ Fixed: Add type annotations for response and error
      this.reportService.sendDueReminder(customer.customerId).subscribe({
        next: (response: any) => {
          if (response.success) {
            this.toast.success(`📨 Reminder sent successfully to ${customer.customerName}`);
            console.log('✅ Reminder sent:', {
              customerId: customer.customerId,
              customerName: customer.customerName,
              phone: customer.phone,
              dueAmount: customer.currentDue,
              sentAt: new Date().toISOString()
            });
          } else {
            this.toast.error(response.message || 'Failed to send reminder.');
          }
        },
        error: (error: any) => {
          console.error('Reminder error:', error);
          this.toast.error('Failed to send reminder. Please try again.');
        }
      });
    }
  }

  viewPaymentHistory(customer: CustomerDueReportDto): void {
    if (!customer.customerId) {
      this.toast.warning('Customer ID not found.');
      return;
    }
    
    this.router.navigate(['/sales'], { 
      queryParams: { 
        customerId: customer.customerId,
        customerName: customer.customerName,
        type: 'payment-history'
      }
    }).then((success) => {
      if (success) {
        this.toast.success(`💰 Viewing payment history of ${customer.customerName}`);
      }
    });
  }

  viewAllTransactions(customer: CustomerDueReportDto): void {
    if (!customer.customerId) {
      this.toast.warning('Customer ID not found.');
      return;
    }
    
    this.router.navigate(['/sales'], { 
      queryParams: { 
        customerId: customer.customerId,
        customerName: customer.customerName,
        view: 'all-transactions'
      }
    }).then((success) => {
      if (success) {
        this.toast.success(`📊 Viewing all transactions of ${customer.customerName}`);
      }
    });
  }

  exportSingleReport(customer: CustomerDueReportDto): void {
    this.exportSingleCustomerPDF(customer);
    this.toast.success(`📄 Exporting report for ${customer.customerName}`);
  }

  goToDashboard(): void {
    this.router.navigate(['/dashboard']).then((success) => {
      if (success) {
        this.toast.info('🏠 Returning to dashboard');
      }
    }).catch((error) => {
      console.error('Navigation error:', error);
      this.toast.error('Could not navigate to dashboard.');
    });
  }

  goToSalesReport(): void {
    this.router.navigate(['/reports/sales']).then((success) => {
      if (success) {
        console.log('✅ Navigated to sales report');
      }
    }).catch((error) => {
      console.error('Navigation error:', error);
      this.toast.error('Could not navigate to report.');
    });
  }

  printCustomerReport(customer: CustomerDueReportDto): void {
    console.log('🖨️ Printing report for:', {
      customer: customer.customerName,
      due: customer.currentDue,
      sales: customer.totalSale
    });
    
    this.toast.info(`🖨️ Printing report for ${customer.customerName}`);
    window.print();
  }

  closeCustomerDetails(): void {
    this.showCustomerDetails = false;
    this.selectedCustomer = null;
  }
}