// customer.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';
import { Customer } from '../../../models/master.model';
import { ExportService } from '../../../core/services/export.service';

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
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './customer.component.html',
  styleUrls: ['./customer.component.css']
})
export class CustomerComponent implements OnInit {

  customers: Customer[] = [];
  filtered: Customer[] = [];
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';

  form: FormGroup;
  displayedColumns = ['name', 'phone', 'due', 'actions'];

  constructor(
    private masterSvc: MasterService,
    private toast: ToastService,
    private fb: FormBuilder,
    private exportService: ExportService
  ) {
    this.form = this.fb.group({
      customerName: ['', Validators.required],
      phone: [''],
      email: [''],
      address: ['']
      // ❌ Removed openingDue - Customer model এ নেই
    });
  }

  ngOnInit(): void { 
    this.load(); 
  }

  load(): void {
    this.loading = true;
    this.masterSvc.getCustomers().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.customers = r.data;
          this.applyFilter();
          this.toast.success(`Loaded ${this.customers.length} customers.`);
        } else {
          this.customers = [];
          this.toast.error(r.message || 'Failed to load customers.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load customers.');
      }
    });
  }

  applyFilter(): void {
    let result = [...this.customers];
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      result = result.filter(c =>
        c.customerName.toLowerCase().includes(kw) ||
        (c.phone?.toLowerCase().includes(kw) ?? false) ||
        (c.email?.toLowerCase().includes(kw) ?? false)
      );
    }
    this.filtered = result;
  }

  resetFilters(): void {
    this.search = '';
    this.applyFilter();
  }

  // ─── Summary Stats ──────────────────────────────────────────
  get totalCustomers(): number {
    return this.customers.length;
  }

  get totalDue(): number {
    return this.customers.reduce((s, c) => s + (c.currentDue || 0), 0);
  }

  get customersWithDue(): number {
    return this.customers.filter(c => (c.currentDue || 0) > 0).length;
  }

  // ─── Form Actions ────────────────────────────────────────────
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
      this.toast.warning('Please fill all required fields.');
      return;
    }
    this.saving = true;

    const payload = {
      customerName: this.form.value.customerName,
      phone: this.form.value.phone || '',
      email: this.form.value.email || '',
      address: this.form.value.address || ''
    };

    const obs = this.editId
      ? this.masterSvc.updateCustomer(this.editId, payload)
      : this.masterSvc.createCustomer(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Customer updated successfully.' : 'Customer added successfully.');
          this.showForm = false;
          this.load();
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: () => {
        this.saving = false;
        this.toast.error('Something went wrong.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  // ─── Export Methods ──────────────────────────────────────────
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

  trackByCustomer(index: number, item: Customer): number {
    return item.customerId || index;
  }
}