import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { SaleService } from '../../../core/services/sale-expense.service';
import { ToastService } from '../../../core/services/toast.service';
// ✅ Modal কম্পোনেন্ট ইম্পোর্ট
import { SaleDetailModalComponent } from './sale-detail-modal.component';
import { SaleReturnModalComponent } from '../return/sale-return-modal.component';
import { CustomerPaymentModalComponent } from './customer-payment-modal.component';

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
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatChipsModule
  ],
  templateUrl: './sale-list.component.html',
  styleUrls: ['./sale-list.component.css']
})
export class SaleListComponent implements OnInit {

  allSales: any[] = [];
  filteredSales: any[] = [];
  isLoading = false;
  errorMessage = '';

  search = '';
  statusFilter = 'all';
  fromDate: string = '';
  toDate: string = '';

  displayedColumns = ['invoiceNo', 'saleDate', 'customerName', 'grandTotal', 'paidAmount', 'dueAmount', 'status', 'actions'];

  constructor(
    private saleService: SaleService,
    private toast: ToastService,
    private dialog: MatDialog   // ✅ MatDialog ইনজেক্ট
  ) {}

  ngOnInit(): void {
    this.loadSales();
  }

  loadSales(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.saleService.getAll().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        let rawData = res?.data;
        if (!Array.isArray(rawData)) {
          rawData = rawData?.sales ?? rawData?.items ?? [];
        }

        this.allSales = rawData.map((item: any) => ({
          saleId: item.saleId ?? item.id,
          invoiceNo: item.invoiceNo ?? `INV-${item.saleId || item.id}`,
          saleDate: item.saleDate ?? new Date(),
          customerId: item.customerId ?? null,
          customerName: item.customerName ?? 'Walk-in',
          grandTotal: item.grandTotal ?? 0,
          paidAmount: item.paidAmount ?? (item.grandTotal - item.dueAmount),
          dueAmount: item.dueAmount ?? 0,
          saleStatus: item.saleStatus ?? 0,
        }));

        this.applyFilters();
        this.toast.success(`Loaded ${this.allSales.length} sales.`);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = 'Failed to load sales. Check API server.';
        this.toast.error(this.errorMessage);
        console.error('Sale load error:', err);
      }
    });
  }

  applyFilters(): void {
    let result = [...this.allSales];

    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      result = result.filter(s =>
        (s.invoiceNo?.toLowerCase().includes(kw) ?? false) ||
        (s.customerName?.toLowerCase().includes(kw) ?? false)
      );
    }

    if (this.statusFilter !== 'all') {
      const statusMap: { [key: string]: number } = { completed: 1, pending: 0 };
      const statusValue = statusMap[this.statusFilter];
      if (statusValue !== undefined) {
        result = result.filter(s => s.saleStatus === statusValue);
      }
    }

    if (this.fromDate) {
      const from = new Date(this.fromDate);
      from.setHours(0, 0, 0, 0);
      result = result.filter(s => new Date(s.saleDate) >= from);
    }
    if (this.toDate) {
      const to = new Date(this.toDate);
      to.setHours(23, 59, 59, 999);
      result = result.filter(s => new Date(s.saleDate) <= to);
    }

    this.filteredSales = result;
  }

  resetFilters(): void {
    this.search = '';
    this.statusFilter = 'all';
    this.fromDate = '';
    this.toDate = '';
    this.applyFilters();
  }

  // ─── Summary Stats ──────────────────────────────────
  get totalSales(): number { return this.allSales.length; }
  get totalRevenue(): number { return this.allSales.reduce((s, i) => s + (i.grandTotal || 0), 0); }
  get totalPaid(): number { return this.allSales.reduce((s, i) => s + (i.paidAmount || 0), 0); }
  get totalDue(): number { return this.allSales.reduce((s, i) => s + (i.dueAmount || 0), 0); }
  get pendingCount(): number { return this.allSales.filter(s => s.saleStatus === 0).length; }

  // ─── Helpers ──────────────────────────────────────
  getStatusLabel(status: number): string {
    return status === 1 ? 'Completed' : 'Pending';
  }

  getStatusClass(status: number): string {
    return status === 1 ? 'status-completed' : 'status-pending';
  }

  trackBySale(index: number, sale: any): number {
    return sale.saleId || index;
  }

  // ✅ Action বাটনে ক্লিক করলে Modal খুলবে
  viewDetails(sale: any): void {
  console.log('✅ View Details Clicked!', sale); // 👈 এই লাইনটি যোগ করুন
  this.dialog.open(SaleDetailModalComponent, {
    width: '540px',
    maxHeight: '90vh',
    disableClose: true,
    data: sale
  });
}

  // ✅ Return বাটনে ক্লিক করলে Return Modal খুলবে
  openReturn(sale: any): void {
    const ref = this.dialog.open(SaleReturnModalComponent, {
      width: '520px',
      maxHeight: '90vh',
      disableClose: true,
      data: { saleId: sale.saleId, invoiceNo: sale.invoiceNo }
    });

    ref.afterClosed().subscribe((success: boolean) => {
      if (success) this.loadSales();   // return সফল হলে list refresh
    });
  }

  // ✅ Collect Due বাটনে ক্লিক করলে Payment Modal খুলবে
  collectDue(sale: any): void {
    const ref = this.dialog.open(CustomerPaymentModalComponent, {
      width: '400px',
      disableClose: true,
      data: { sale }
    });

    ref.afterClosed().subscribe((success: boolean) => {
      if (success) this.loadSales();
    });
  }
}