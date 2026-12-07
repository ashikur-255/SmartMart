// src/app/components/master/supplier/supplier.component.ts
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
import { Supplier } from '../../../models/master.model';

@Component({
  selector: 'app-supplier',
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
  templateUrl: './supplier.component.html',
  styleUrls: ['../master-shared.css', './supplier.component.css']
})
export class SupplierComponent implements OnInit {
  suppliers: Supplier[] = [];
  filtered: Supplier[] = [];
  dataSource = new MatTableDataSource<Supplier>([]);
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';
  dueFilter: 'all' | 'due' | 'clear' = 'all';

  form: FormGroup;
  displayedColumns = ['supplierName', 'contact', 'openingDue', 'currentDue', 'actions'];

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
      supplierName: ['', Validators.required],
      phone: [''],
      email: ['', Validators.email],
      address: [''],
      openingDue: [0, Validators.min(0)]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.masterSvc.getSuppliers().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.suppliers = r.data || [];
          this.applyFilter();
          if (showToast) this.toast.info('Supplier list refreshed.');
        } else {
          this.suppliers = [];
          this.applyFilter();
          this.toast.error(r.message || 'Failed to load suppliers.');
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load suppliers.');
      }
    });
  }

  setDueFilter(mode: 'all' | 'due' | 'clear'): void {
    this.dueFilter = mode;
    this.applyFilter();
  }

  applyFilter(): void {
    let result = [...this.suppliers];

    if (this.dueFilter === 'due') result = result.filter(s => (s.currentDue || 0) > 0);
    else if (this.dueFilter === 'clear') result = result.filter(s => (s.currentDue || 0) <= 0);

    if (this.search.trim()) {
      const kw = this.search.trim().toLowerCase();
      result = result.filter(s =>
        s.supplierName.toLowerCase().includes(kw) ||
        (s.phone?.toLowerCase().includes(kw) ?? false) ||
        (s.email?.toLowerCase().includes(kw) ?? false) ||
        (s.address?.toLowerCase().includes(kw) ?? false)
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

  get totalSuppliers(): number {
    return this.suppliers.length;
  }

  get totalDue(): number {
    return this.suppliers.reduce((sum, s) => sum + (s.currentDue || 0), 0);
  }

  get totalOpeningDue(): number {
    return this.suppliers.reduce((sum, s) => sum + (s.openingDue || 0), 0);
  }

  get suppliersWithDue(): number {
    return this.suppliers.filter(s => (s.currentDue || 0) > 0).length;
  }

  getInitials(name: string): string {
    const parts = (name || 'S').trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  openNew(): void {
    this.editId = null;
    this.form.reset({
      supplierName: '',
      phone: '',
      email: '',
      address: '',
      openingDue: 0
    });
    this.showForm = true;
  }

  openEdit(s: Supplier): void {
    this.editId = s.supplierId;
    this.form.patchValue({
      supplierName: s.supplierName,
      phone: s.phone || '',
      email: s.email || '',
      address: s.address || '',
      openingDue: s.openingDue || 0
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
      supplierName: this.form.value.supplierName.trim(),
      phone: this.form.value.phone?.trim() || '',
      email: this.form.value.email?.trim() || '',
      address: this.form.value.address?.trim() || '',
      openingDue: Number(this.form.value.openingDue) || 0
    };

    const obs = this.editId
      ? this.masterSvc.updateSupplier(this.editId, payload)
      : this.masterSvc.createSupplier(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Supplier updated successfully.' : 'Supplier created successfully.');
          this.showForm = false;
          this.load();
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to save supplier.');
      }
    });
  }

  async delete(s: Supplier): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Delete "${s.supplierName}"?`,
      message: 'This supplier will be deleted permanently if there are no linked purchase records.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (!confirmed) return;

    this.masterSvc.deleteSupplier(s.supplierId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Supplier deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Failed to delete supplier.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to delete supplier.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  async exportPDF(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.suppliers;
    if (data.length === 0) {
      this.toast.warning('No suppliers to export.');
      return;
    }
    const columns = [
      { key: 'supplierName', label: 'Supplier Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Address' },
      { key: 'openingDue', label: 'Opening Due' },
      { key: 'currentDue', label: 'Current Due' }
    ];
    await this.exportService.exportToPdf(data, columns, 'Supplier List', 'SupplierList');
  }

  async exportExcel(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.suppliers;
    if (data.length === 0) {
      this.toast.warning('No suppliers to export.');
      return;
    }
    const columns = [
      { key: 'supplierName', label: 'Supplier Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'address', label: 'Address' },
      { key: 'openingDue', label: 'Opening Due (Tk)' },
      { key: 'currentDue', label: 'Current Due (Tk)' }
    ];
    await this.exportService.exportToExcel(data, columns, 'SupplierList');
  }
}
