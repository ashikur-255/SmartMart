// src/app/components/sales/return/sale-return-list.component.ts

import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { ToastService } from '../../../core/services/toast.service';
import {
  RefundMethod,
  ReturnStatus,
  ReturnType,
  SaleReturnList,
} from '../../../models/sale.model';
import { SaleReturnService } from '../../../core/services/sale-expense.service';
import { SaleReturnModalComponent } from './sale-return-modal.component';
import { AuthService } from '../../../core/services/auth.service';
import { RefundModalComponent } from '../refund/refund-modal.component';

@Component({
  selector: 'app-sale-return-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatButtonModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './sale-return-list.component.html',
  styleUrls: ['./sale-return-list.component.css']
})
export class SaleReturnListComponent implements OnInit {

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  dataSource = new MatTableDataSource<SaleReturnList>([]);
  displayedColumns: string[] = [
    'returnNumber',
    'returnDate',
    'customerName',
    'returnType',
    'totalReturnAmount',
    'status',
    'refundStatus',
    'actions'
  ];

  isLoading = false;
  totalCount = 0;
  pageSize = 10;
  pageIndex = 0;
  isAdmin = false;

  pendingCount = 0;
  approvedCount = 0;
  completedCount = 0;
  rejectedCount = 0;
  cancelledCount = 0;

  selectedStatus: ReturnStatus | string = '';
  searchTerm = '';
  statusOptions = [
    { value: '', label: 'All Status' },
    { value: ReturnStatus.Pending, label: 'Pending' },
    { value: ReturnStatus.Approved, label: 'Approved' },
    { value: ReturnStatus.Rejected, label: 'Rejected' },
    { value: ReturnStatus.Completed, label: 'Completed' },
    { value: ReturnStatus.Cancelled, label: 'Cancelled' }
  ];

  ReturnStatus = ReturnStatus;
  ReturnType = ReturnType;
  RefundMethod = RefundMethod;

  constructor(
    private saleReturnService: SaleReturnService,
    private toast: ToastService,
    private dialog: MatDialog,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.authService.isAdmin();
    this.load();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    
    this.dataSource.filterPredicate = (data: SaleReturnList, filter: string) => {
      if (!isNaN(Number(filter)) && filter !== '') {
        return data.status === Number(filter);
      }
      const searchTerm = filter.toLowerCase();
      return data.returnNumber.toLowerCase().includes(searchTerm) ||
             data.customerName.toLowerCase().includes(searchTerm);
    };
  }

  load(): void {
    this.isLoading = true;
    this.saleReturnService.getAll().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res?.success) {
          const data = res.data || [];
          this.dataSource.data = data;
          this.totalCount = data.length;
          this.calculateStatusCounts(data);
        }
      },
      error: () => {
        this.isLoading = false;
        this.toast.error('Failed to load sale returns');
      }
    });
  }

  calculateStatusCounts(data: any[]): void {
    this.pendingCount = data.filter(r => r.status === 1).length;
    this.approvedCount = data.filter(r => r.status === 2).length;
    this.completedCount = data.filter(r => r.status === 4).length;
    this.rejectedCount = data.filter(r => r.status === 3).length;
    this.cancelledCount = data.filter(r => r.status === 5).length;
  }

  getStatusCount(status: string): number {
    const countMap: { [key: string]: number } = {
      'Pending': this.pendingCount,
      'Approved': this.approvedCount,
      'Completed': this.completedCount,
      'Rejected': this.rejectedCount,
      'Cancelled': this.cancelledCount
    };
    return countMap[status] || 0;
  }

  statusLabel(status: ReturnStatus): string {
    const statusMap: { [key: number]: string } = {
      [ReturnStatus.Pending]: 'Pending',
      [ReturnStatus.Approved]: 'Approved',
      [ReturnStatus.Rejected]: 'Rejected',
      [ReturnStatus.Completed]: 'Completed',
      [ReturnStatus.Cancelled]: 'Cancelled',
      [ReturnStatus.Returned]: 'Returned'
    };
    return statusMap[status] || 'Unknown';
  }

  statusColor(status: ReturnStatus): string {
    const colorMap: { [key: number]: string } = {
      [ReturnStatus.Pending]: 'warn',
      [ReturnStatus.Approved]: 'primary',
      [ReturnStatus.Rejected]: 'warn',
      [ReturnStatus.Completed]: 'primary',
      [ReturnStatus.Cancelled]: 'default',
      [ReturnStatus.Returned]: 'accent'
    };
    return colorMap[status] || 'default';
  }

  returnTypeLabel(type: ReturnType): string {
    const labels: { [key: number]: string } = {
      [ReturnType.Full]: 'Full',
      [ReturnType.Partial]: 'Partial'
    };
    return labels[type] || 'Unknown';
  }

  refundLabel(method: RefundMethod): string {
    const labels: { [key: number]: string } = {
      [RefundMethod.Cash]: 'Cash Refund',
      [RefundMethod.Bkash]: 'bKash',
      [RefundMethod.Nagad]: 'Nagad',
      [RefundMethod.Rocket]: 'Rocket',
      [RefundMethod.BankTransfer]: 'Bank Transfer',
      [RefundMethod.StoreCredit]: 'Store Credit'
    };
    return labels[method] || 'Unknown';
  }

  isRefundable(status: ReturnStatus, isRefundProcessed?: boolean): boolean {
    return status === ReturnStatus.Approved && !isRefundProcessed;
  }

  // ✅ Approve Return
  approveReturn(returnItem: SaleReturnList): void {
    this.saleReturnService.updateStatus(returnItem.saleReturnId, ReturnStatus.Approved, 'Approved by admin').subscribe({
      next: (res: any) => {
        if (res?.success) {
          this.toast.success(`Return ${returnItem.returnNumber} approved! You can now process refund.`);
          this.load();
        } else {
          this.toast.error(res?.message || 'Failed to approve return');
        }
      },
      error: (err) => {
        console.error('Approve error:', err);
        this.toast.error(err?.error?.message || 'Failed to approve return');
      }
    });
  }

  // ✅ Open Refund Modal
  openRefundModal(returnItem: SaleReturnList): void {
    const ref = this.dialog.open(RefundModalComponent, {
      width: '500px',
      maxWidth: '95vw',
      disableClose: true,
      data: {
        saleReturnId: returnItem.saleReturnId,
        returnNumber: returnItem.returnNumber,
        customerName: returnItem.customerName,
        totalReturnAmount: returnItem.totalReturnAmount,
        refundAmount: returnItem.refundAmount
      }
    });

    ref.afterClosed().subscribe((result) => {
      if (result) {
        this.load();
        this.toast.success('Refund processed successfully!');
      }
    });
  }

  openReturnModal(saleId: number, invoiceNo: string): void {
    const ref = this.dialog.open(SaleReturnModalComponent, {
      width: '550px',
      maxWidth: '95vw',
      disableClose: true,
      data: { saleId, invoiceNo }
    });

    ref.afterClosed().subscribe((success) => {
      if (success) {
        this.load();
        this.toast.success('Return created successfully');
      }
    });
  }

  viewDetails(returnId: number): void {
    this.router.navigate(['/sale-return', returnId]);
  }

  applyStatusFilter(): void {
    if (this.selectedStatus) {
      this.dataSource.filter = this.selectedStatus.toString();
    } else {
      this.dataSource.filter = '';
    }
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSource.filter = filterValue.trim().toLowerCase();
    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  refresh(): void {
    this.load();
    this.toast.info('Refreshing...');
  }
}