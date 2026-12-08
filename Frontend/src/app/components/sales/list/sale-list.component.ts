// src/app/components/sales/list/sale-list.component.ts

import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { SaleService } from '../../../core/services/sale-expense.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';
import { AuthService } from '../../../core/services/auth.service';
import { Sale } from '../../../models/sale.model';
import { SaleDetailModalComponent } from './sale-detail-modal.component';
import { CustomerPaymentModalComponent } from './customer-payment-modal.component';
import { SaleReturnModalComponent } from '../return/sale-return-modal.component';

@Component({
  selector: 'app-sale-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDialogModule
  ],
  templateUrl: './sale-list.component.html',
  styleUrls: ['./sale-list.component.css']
})
export class SaleListComponent implements OnInit, AfterViewInit {
  allSales: Sale[] = [];
  filteredSales: Sale[] = [];
  dataSource = new MatTableDataSource<Sale>([]);
  displayedColumns = ['invoiceNo', 'saleDate', 'customerName', 'grandTotal', 'paidAmount', 'dueAmount', 'saleStatus', 'actions'];

  loading = true;
  search = '';
  statusFilter = 'all';
  fromDate = '';
  toDate = '';

  totalSales = 0;
  totalRevenue = 0;
  totalPaid = 0;
  totalDue = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private saleService: SaleService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private exportService: ExportService,
    public authService: AuthService,
    private dialog: MatDialog,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSales();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  get canManageSales(): boolean {
    return this.authService.hasAnyRole(['Admin', 'Manager']);
  }

  loadSales(): void {
    this.loading = true;
    this.saleService.getAll().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.allSales = Array.isArray(res.data) ? res.data : [];
          this.applyFilter();
        } else {
          this.allSales = [];
          this.filteredSales = [];
          this.dataSource.data = [];
          this.calcStats();
          this.toast.error(res?.message || 'Failed to load sales.');
        }
      },
      error: (err) => {
        this.loading = false;
        this.allSales = [];
        this.filteredSales = [];
        this.dataSource.data = [];
        this.calcStats();
        this.toast.error(err?.error?.message || 'Failed to load sales.');
      }
    });
  }

  setStatusFilter(status: string): void {
    this.statusFilter = status;
    this.applyFilter();
  }

  applyFilter(): void {
    const q = this.search.trim().toLowerCase();

    this.filteredSales = this.allSales.filter(sale => {
      const matchesSearch = !q ||
        (sale.invoiceNo || '').toLowerCase().includes(q) ||
        (sale.customerName || 'Walk-in Customer').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (this.statusFilter === 'completed' && sale.saleStatus !== 1) return false;
      if (this.statusFilter === 'due' && ((sale.dueAmount || 0) <= 0 || sale.saleStatus === 3)) return false;
      if (this.statusFilter === 'cancelled' && sale.saleStatus !== 3) return false;

      if (this.fromDate) {
        const saleDate = new Date(sale.saleDate);
        const from = new Date(this.fromDate);
        from.setHours(0, 0, 0, 0);
        if (saleDate < from) return false;
      }

      if (this.toDate) {
        const saleDate = new Date(sale.saleDate);
        const to = new Date(this.toDate);
        to.setHours(23, 59, 59, 999);
        if (saleDate > to) return false;
      }

      return true;
    });

    this.dataSource.data = this.filteredSales;
    if (this.paginator) {
      this.dataSource.paginator = this.paginator;
      this.paginator.firstPage();
    }
    if (this.sort) {
      this.dataSource.sort = this.sort;
    }

    this.calcStats();
  }

  resetFilters(): void {
    this.search = '';
    this.statusFilter = 'all';
    this.fromDate = '';
    this.toDate = '';
    this.applyFilter();
  }

  calcStats(): void {
    const activeSales = this.filteredSales.filter(s => s.saleStatus !== 3);
    this.totalSales = this.filteredSales.length;
    this.totalRevenue = activeSales.reduce((sum, s) => sum + (s.grandTotal || 0), 0);
    this.totalPaid = activeSales.reduce((sum, s) => sum + (s.paidAmount || 0), 0);
    this.totalDue = activeSales.reduce((sum, s) => sum + (s.dueAmount || 0), 0);
  }

  getStatusLabel(status: number): string {
    switch (status) {
      case 1: return 'Completed';
      case 2: return 'On Hold';
      case 3: return 'Cancelled';
      default: return 'Pending';
    }
  }

  getStatusClass(status: number): string {
    switch (status) {
      case 1: return 'completed';
      case 2: return 'hold';
      case 3: return 'cancelled';
      default: return 'pending';
    }
  }

  getStatusIcon(status: number): string {
    switch (status) {
      case 1: return 'check_circle';
      case 2: return 'pause_circle';
      case 3: return 'cancel';
      default: return 'schedule';
    }
  }

  goToPos(): void {
    this.router.navigate(['/sales/new']);
  }

  goToReturns(): void {
    this.router.navigate(['/sale-returns']);
  }

  viewDetails(sale: Sale): void {
    this.dialog.open(SaleDetailModalComponent, {
      width: '680px',
      maxWidth: '95vw',
      data: sale,
      panelClass: 'custom-dialog-panel'
    });
  }

  openReturn(sale: Sale): void {
    if (sale.saleStatus === 3) {
      this.toast.warning('Cannot create a return for a cancelled sale.');
      return;
    }

    const dialogRef = this.dialog.open(SaleReturnModalComponent, {
      width: '680px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      data: { saleId: sale.saleId, invoiceNo: sale.invoiceNo },
      panelClass: 'custom-dialog-panel'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadSales();
      }
    });
  }

  collectDue(sale: Sale): void {
    if (!sale.customerId) {
      this.toast.warning('Customer details not found for this sale.');
      return;
    }

    const dialogRef = this.dialog.open(CustomerPaymentModalComponent, {
      width: '500px',
      maxWidth: '95vw',
      data: {
        saleId: sale.saleId,
        customerId: sale.customerId,
        customerName: sale.customerName || 'Walk-in Customer',
        dueAmount: sale.dueAmount,
        invoiceNo: sale.invoiceNo
      },
      panelClass: 'custom-dialog-panel'
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadSales();
      }
    });
  }

  async cancelSale(sale: Sale): Promise<void> {
    if (sale.saleStatus === 3) return;

    const confirmed = await this.confirmService.ask({
      title: 'Cancel Sale Invoice?',
      message: `Are you sure you want to cancel invoice #${sale.invoiceNo}? This will restore product stock and mark the sale as Cancelled.`,
      confirmText: 'Cancel Sale',
      cancelText: 'Keep Sale',
      type: 'danger'
    });

    if (!confirmed) return;

    this.saleService.cancel(sale.saleId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success(res.message || `Invoice #${sale.invoiceNo} cancelled.`);
          this.loadSales();
        } else {
          this.toast.error(res?.message || 'Failed to cancel sale.');
        }
      },
      error: (err) => {
        this.toast.error(err?.error?.message || 'Failed to cancel sale.');
      }
    });
  }

  exportPdf(): void {
    const rows = this.filteredSales.map(s => ({
      invoiceNo: `#${s.invoiceNo}`,
      date: new Date(s.saleDate).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      customer: s.customerName || 'Walk-in Customer',
      grandTotal: `BDT ${(s.grandTotal || 0).toFixed(2)}`,
      paidAmount: `BDT ${(s.paidAmount || 0).toFixed(2)}`,
      dueAmount: `BDT ${(s.dueAmount || 0).toFixed(2)}`,
      status: this.getStatusLabel(s.saleStatus)
    }));

    const cols = [
      { label: 'Invoice', key: 'invoiceNo' },
      { label: 'Date', key: 'date' },
      { label: 'Customer', key: 'customer' },
      { label: 'Total', key: 'grandTotal' },
      { label: 'Paid', key: 'paidAmount' },
      { label: 'Due', key: 'dueAmount' },
      { label: 'Status', key: 'status' }
    ];

    this.exportService.exportToPdf(rows, cols, 'Sales Report', 'sales-report');
  }

  exportExcel(): void {
    const rows = this.filteredSales.map(s => ({
      Invoice: `#${s.invoiceNo}`,
      Date: new Date(s.saleDate).toLocaleString('en-GB'),
      Customer: s.customerName || 'Walk-in Customer',
      Total: s.grandTotal || 0,
      Paid: s.paidAmount || 0,
      Due: s.dueAmount || 0,
      Status: this.getStatusLabel(s.saleStatus)
    }));

    const cols = [
      { label: 'Invoice', key: 'Invoice' },
      { label: 'Date', key: 'Date' },
      { label: 'Customer', key: 'Customer' },
      { label: 'Total', key: 'Total' },
      { label: 'Paid', key: 'Paid' },
      { label: 'Due', key: 'Due' },
      { label: 'Status', key: 'Status' }
    ];

    this.exportService.exportToExcel(rows, cols, 'sales-report');
  }
}
