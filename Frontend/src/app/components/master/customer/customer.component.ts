// src/app/components/master/customer/customer.component.ts
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';
import { Customer } from '../../../models/master.model';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './customer.component.html',
  styleUrls: ['../master-shared.css', './customer.component.css']
})
export class CustomerComponent implements OnInit {
  customers: Customer[] = [];
  filtered: Customer[] = [];
  dataSource = new MatTableDataSource<Customer>([]);
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';
  dueFilter: 'all' | 'due' | 'clear' = 'all';

  form: FormGroup;
  displayedColumns = ['customerName', 'contact', 'currentDue', 'actions'];

  @ViewChild(MatPaginator) set paginator(p: MatPaginator) {
    if (p) this.dataSource.paginator = p;
  }
  @ViewChild(MatSort) set sort(s: MatSort) {
    if (s) this.dataSource.sort = s;
  }

  constructor(
    private masterSvc: MasterService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private fb: FormBuilder,
    private exportService: ExportService
  ) {
    this.form = this.fb.group({
      customerName: ['', Validators.required],
      phone: [''],
      email: ['', Validators.email],
      address: ['']
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.masterSvc.getCustomers().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.customers = r.data || [];
          this.applyFilter();
          if (showToast) this.toast.info('Customer list refreshed.');
        } else {
          this.customers = [];
          this.applyFilter();
          this.toast.error(r.message || 'Failed to load customers.');
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load customers.');
      }
    });
  }

  setDueFilter(mode: 'all' | 'due' | 'clear'): void {
    this.dueFilter = mode;
    this.applyFilter();
  }

  applyFilter(): void {
    let result = [...this.customers];

    if (this.dueFilter === 'due') result = result.filter(c => (c.currentDue || 0) > 0);
    else if (this.dueFilter === 'clear') result = result.filter(c => (c.currentDue || 0) <= 0);

    if (this.search.trim()) {
      const kw = this.search.trim().toLowerCase();
      result = result.filter(c =>
        c.customerName.toLowerCase().includes(kw) ||
        (c.phone?.toLowerCase().includes(kw) ?? false) ||
        (c.email?.toLowerCase().includes(kw) ?? false) ||
        (c.address?.toLowerCase().includes(kw) ?? false)
      );
    }

    this.filtered = result;
    this.dataSource.data = result;
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  resetFilters(): void {
    this.search = '';
    this.dueFilter = 'all';
    this.applyFilter();
  }

  get totalCustomers(): number {
    return this.customers.length;
  }

  get totalDue(): number {
    return this.customers.reduce((sum, c) => sum + (c.currentDue || 0), 0);
  }

  get customersWithDue(): number {
    return this.customers.filter(c => (c.currentDue || 0) > 0).length;
  }

  get clearCustomers(): number {
    return this.customers.filter(c => (c.currentDue || 0) <= 0).length;
  }

  getInitials(name: string): string {
    const parts = (name || 'C').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  openNew(): void {
    this.editId = null;
    this.form.reset({
      customerName: '',
      phone: '',
      email: '',
      address: ''
    });
    this.showForm = true;
  }

  openEdit(c: Customer): void {
    this.editId = c.customerId;
    this.form.patchValue({
      customerName: c.customerName,
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || ''
    });
    this.showForm = true;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Please fill all required fields correctly.');
      return;
    }

    this.saving = true;
    const payload = {
      customerName: this.form.value.customerName.trim(),
      phone: this.form.value.phone?.trim() || '',
      email: this.form.value.email?.trim() || '',
      address: this.form.value.address?.trim() || ''
    };

    const obs = this.editId
      ? this.masterSvc.updateCustomer(this.editId, payload)
      : this.masterSvc.createCustomer(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Customer updated successfully.' : 'Customer created successfully.');
          this.showForm = false;
          this.load();
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to save customer.');
      }
    });
  }

  async delete(c: Customer): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Delete "${c.customerName}"?`,
      message: 'This customer will be deleted permanently if there are no associated sales records.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (!confirmed) return;

    this.masterSvc.deleteCustomer(c.customerId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Customer deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Failed to delete customer.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to delete customer.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  async exportPDF(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.customers;
    if (data.length === 0) {
      this.toast.warning('No customers to export.');
      return;
    }
    const columns = [
      { key: 'customerName', label: 'Customer Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Address' },
      { key: 'currentDue', label: 'Due Amount' }
    ];
    await this.exportService.exportToPdf(data, columns, 'Customer List', 'CustomerList');
  }

  async exportExcel(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.customers;
    if (data.length === 0) {
      this.toast.warning('No customers to export.');
      return;
    }
    const columns = [
      { key: 'customerName', label: 'Customer Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Address' },
      { key: 'currentDue', label: 'Due Amount (Tk)' }
    ];
    await this.exportService.exportToExcel(data, columns, 'CustomerList');
  }
}
