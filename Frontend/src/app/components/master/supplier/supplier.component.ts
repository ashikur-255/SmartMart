// supplier.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';
import { Supplier } from '../../../models/master.model';
import { ExportService } from '../../../core/services/export.service';

@Component({
  selector: 'app-supplier',
  standalone: true,
  imports: [
    CommonModule, 
    ReactiveFormsModule,
    FormsModule,  // ✅ Added FormsModule
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './supplier.component.html',
  styleUrls: ['./supplier.component.css']
})
export class SupplierComponent implements OnInit {

  suppliers: Supplier[] = [];
  filtered: Supplier[] = [];
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';

  form: FormGroup;
  displayedColumns = ['name', 'phone', 'opening', 'due', 'actions'];

  constructor(
    private masterSvc: MasterService,
    private toast: ToastService,
    private fb: FormBuilder,
    private exportService: ExportService
  ) {
    this.form = this.fb.group({
      supplierName: ['', Validators.required],
      phone: [''],
      email: [''],
      address: [''],
      openingDue: [0]
    });
  }

  ngOnInit(): void { 
    this.load(); 
  }

  load(): void {
    this.loading = true;
    this.masterSvc.getSuppliers().subscribe({
      next: r => {
        this.loading = false;
        this.suppliers = r.success ? r.data : [];
        this.applyFilter();
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load suppliers.');
      }
    });
  }

  applyFilter(): void {
    let result = [...this.suppliers];
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      result = result.filter(s =>
        s.supplierName.toLowerCase().includes(kw) ||
        (s.phone?.toLowerCase().includes(kw) ?? false) ||
        (s.email?.toLowerCase().includes(kw) ?? false)
      );
    }
    this.filtered = result;
  }

  resetFilters(): void {
    this.search = '';
    this.applyFilter();
  }

  // ─── Summary Stats ──────────────────────────────────────────
  get totalSuppliers(): number {
    return this.suppliers.length;
  }

  get totalDue(): number {
    return this.suppliers.reduce((s, x) => s + (x.currentDue || 0), 0);
  }

  get totalOpeningDue(): number {
    return this.suppliers.reduce((s, x) => s + (x.openingDue || 0), 0);
  }

  get suppliersWithDue(): number {
    return this.suppliers.filter(s => (s.currentDue || 0) > 0).length;
  }

  // ─── Form Actions ────────────────────────────────────────────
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
      phone: s.phone,
      email: s.email,
      address: s.address,
      openingDue: s.openingDue || 0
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

    const obs = this.editId
      ? this.masterSvc.updateSupplier(this.editId, this.form.value)
      : this.masterSvc.createSupplier(this.form.value);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Supplier updated successfully.' : 'Supplier added successfully.');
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

  trackBySupplier(index: number, item: Supplier): number {
    return item.supplierId || index;
  }
}