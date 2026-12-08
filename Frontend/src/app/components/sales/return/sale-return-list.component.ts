// src/app/components/sales/return/sale-return-list.component.ts

import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterModule } from '@angular/router';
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
import { SaleReturnService } from '../../../core/services/sale-expense.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';
import { ReturnStatus } from '../../../models/sale.model';
import { RefundModalComponent } from '../refund/refund-modal.component';
import { SaleReturnModalComponent } from './sale-return-modal.component';
import { SaleDetailModalComponent } from '../list/sale-detail-modal.component';

@Component({
  selector: 'app-sale-return-list',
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
  templateUrl: './sale-return-list.component.html',
  styleUrls: ['./sale-return-list.component.css']
})
export class SaleReturnListComponent implements OnInit, AfterViewInit {
  displayedColumns = ['returnNumber', 'invoiceNo', 'customerName', 'returnDate', 'totalReturnAmount', 'status', 'actions'];
  dataSource = new MatTableDataSource<any>([]);
  allReturns: any[] = [];
  filteredReturns: any[] = [];

  loading = true;
  searchTerm = '';
  selectedStatus = '';
  ReturnStatus = ReturnStatus;

  totalReturns = 0;
  pendingCount = 0;
  approvedCount = 0;
  completedCount = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private saleReturnService: SaleReturnService,
    public authService: AuthService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private exportService: ExportService,
    private dialog: MatDialog,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.loadReturns();
    if (this.route.snapshot.queryParams['open'] === 'new') {
      this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
      setTimeout(() => this.openNewReturn(), 150);
    }
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  get canApprove(): boolean {
    return this.authService.hasAnyRole(['Admin', 'Manager']);
  }

  loadReturns(): void {
    this.loading = true;
    this.saleReturnService.getAll().subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success) {
          this.allReturns = Array.isArray(res.data) ? res.data : [];
          this.applyFilter();
        } else {
          this.allReturns = [];
          this.filteredReturns = [];
          this.dataSource.data = [];
          this.calcStats();
          this.toast.error(res?.message || 'Failed to load sale returns.');
        }
      },
      error: (err) => {
        this.loading = false;
        this.allReturns = [];
        this.filteredReturns = [];
        this.dataSource.data = [];
        this.calcStats();
        this.toast.error(err?.error?.message || 'Failed to load sale returns.');
      }
    });
  }

  setStatusFilter(status: string): void {
    this.selectedStatus = status;
    this.applyFilter();
  }

  applyFilter(): void {
    const q = this.searchTerm.trim().toLowerCase();
    const statusNum = this.selectedStatus ? Number(this.selectedStatus) : null;

    this.filteredReturns = this.allReturns.filter(ret => {
      const returnNo = (ret.returnNumber || `RET-${ret.saleReturnId}`).toLowerCase();
      const invoiceNo = (ret.invoiceNo || '').toLowerCase();
      const customer = (ret.customerName || 'Walk-in Customer').toLowerCase();

      const matchesSearch = !q || returnNo.includes(q) || invoiceNo.includes(q) || customer.includes(q);
      if (!matchesSearch) return false;

      if (statusNum !== null && Number(ret.status) !== statusNum) {
        return false;
      }

      return true;
    });

    this.dataSource.data = this.filteredReturns;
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
    this.searchTerm = '';
    this.selectedStatus = '';
    this.applyFilter();
  }

  calcStats(): void {
    this.totalReturns = this.allReturns.length;
    this.pendingCount = this.allReturns.filter(r => r.status === ReturnStatus.Pending).length;
    this.approvedCount = this.allReturns.filter(r => r.status === ReturnStatus.Approved).length;
    this.completedCount = this.allReturns.filter(r => r.status === ReturnStatus.Completed || r.status === ReturnStatus.Returned).length;
  }

  getStatusLabel(status: number): string {
    switch (status) {
      case ReturnStatus.Pending: return 'Pending';
      case ReturnStatus.Approved: return 'Approved';
      case ReturnStatus.Rejected: return 'Rejected';
      case ReturnStatus.Completed: return 'Completed';
      case ReturnStatus.Cancelled: return 'Cancelled';
      case ReturnStatus.Returned: return 'Returned';
      default: return 'Completed';
    }
  }

  getStatusClass(status: number): string {
    switch (status) {
      case ReturnStatus.Pending: return 'pending';
      case ReturnStatus.Approved: return 'approved';
      case ReturnStatus.Rejected:
      case ReturnStatus.Cancelled: return 'rejected';
      case ReturnStatus.Completed:
      case ReturnStatus.Returned:
      default: return 'completed';
    }
  }

  getStatusIcon(status: number): string {
    switch (status) {
      case ReturnStatus.Pending: return 'hourglass_top';
      case ReturnStatus.Approved: return 'verified';
      case ReturnStatus.Rejected:
      case ReturnStatus.Cancelled: return 'cancel';
      default: return 'check_circle';
    }
  }

  async approveReturn(ret: any): Promise<void> {
    const id = ret.saleReturnId;
    const label = ret.returnNumber || `RET-${id}`;
    const confirmed = await this.confirmService.ask({
      title: 'Approve Sale Return?',
      message: `Approve return ${label} for invoice #${ret.invoiceNo || id}?`,
      confirmText: 'Approve Return',
      cancelText: 'Cancel',
      type: 'info'
    });

    if (!confirmed) return;

    this.saleReturnService.updateStatus(id, ReturnStatus.Approved, 'Approved from Sale Returns').subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success(`Return ${label} approved successfully.`);
          this.loadReturns();
        } else {
          this.toast.error(res?.message || 'Failed to approve return.');
        }
      },
      error: (err) => {
        this.toast.error(err?.error?.message || 'Failed to approve return.');
      }
    });
  }

  openRefundModal(ret: any): void {
    const dialogRef = this.dialog.open(RefundModalComponent, {
      width: '500px',
      maxWidth: '95vw',
      data: {
        returnId: ret.saleReturnId,
        returnNumber: ret.returnNumber || `RET-${ret.saleReturnId}`,
        amount: ret.totalReturnAmount ?? ret.refundAmount ?? 0
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadReturns();
      }
    });
  }

  openNewReturn(): void {
    const dialogRef = this.dialog.open(SaleReturnModalComponent, {
      width: '720px',
      maxWidth: '95vw',
      data: {}
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadReturns();
      }
    });
  }

  viewDetails(ret: any): void {
    if (this.authService.isAdmin()) {
      this.router.navigate(['/refunds', ret.saleReturnId]);
      return;
    }

    if (ret.saleId) {
      this.dialog.open(SaleDetailModalComponent, {
        width: '680px',
        maxWidth: '95vw',
        data: { saleId: ret.saleId, invoiceNo: ret.invoiceNo }
      });
      return;
    }

    this.toast.info(`Return ${ret.returnNumber || ret.saleReturnId} is processed.`);
  }

  goToSales(): void {
    this.router.navigate(['/sales']);
  }

  goToRefunds(): void {
    this.router.navigate(['/refunds']);
  }

  exportPdf(): void {
    const rows = this.filteredReturns.map(r => ({
      returnNumber: r.returnNumber || `RET-${r.saleReturnId}`,
      invoiceNo: `#${r.invoiceNo || r.saleId}`,
      customer: r.customerName || 'Walk-in Customer',
      date: new Date(r.returnDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      amount: `BDT ${(r.totalReturnAmount ?? r.refundAmount ?? 0).toFixed(2)}`,
      status: this.getStatusLabel(r.status)
    }));

    const cols = [
      { label: 'Return #', key: 'returnNumber' },
      { label: 'Invoice #', key: 'invoiceNo' },
      { label: 'Customer', key: 'customer' },
      { label: 'Return Date', key: 'date' },
      { label: 'Amount', key: 'amount' },
      { label: 'Status', key: 'status' }
    ];

    this.exportService.exportToPdf(rows, cols, 'Sale Returns Report', 'sale-returns');
  }

  exportExcel(): void {
    const rows = this.filteredReturns.map(r => ({
      'Return #': r.returnNumber || `RET-${r.saleReturnId}`,
      'Invoice #': `#${r.invoiceNo || r.saleId}`,
      Customer: r.customerName || 'Walk-in Customer',
      'Return Date': new Date(r.returnDate).toLocaleString('en-GB'),
      Amount: r.totalReturnAmount ?? r.refundAmount ?? 0,
      Status: this.getStatusLabel(r.status)
    }));

    const cols = [
      { label: 'Return #', key: 'Return #' },
      { label: 'Invoice #', key: 'Invoice #' },
      { label: 'Customer', key: 'Customer' },
      { label: 'Return Date', key: 'Return Date' },
      { label: 'Amount', key: 'Amount' },
      { label: 'Status', key: 'Status' }
    ];

    this.exportService.exportToExcel(rows, cols, 'sale-returns');
  }
}
