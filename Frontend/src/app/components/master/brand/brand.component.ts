// src/app/components/master/brand/brand.component.ts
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
import { Brand } from '../../../models/master.model';

@Component({
  selector: 'app-brand',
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
  templateUrl: './brand.component.html',
  styleUrls: ['../master-shared.css', './brand.component.css']
})
export class BrandComponent implements OnInit {
  brands: Brand[] = [];
  filtered: Brand[] = [];
  dataSource = new MatTableDataSource<Brand>([]);
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';

  form: FormGroup;
  displayedColumns = ['brandName', 'description', 'actions'];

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
      brandName: ['', Validators.required],
      description: ['']
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.masterSvc.getBrands().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.brands = r.data || [];
          this.applyFilter();
          if (showToast) this.toast.info('Brand list refreshed.');
        } else {
          this.brands = [];
          this.applyFilter();
          this.toast.error(r.message || 'Failed to load brands.');
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load brands.');
      }
    });
  }

  applyFilter(): void {
    let result = [...this.brands];
    if (this.search.trim()) {
      const kw = this.search.trim().toLowerCase();
      result = result.filter(b =>
        b.brandName.toLowerCase().includes(kw) ||
        (b.description?.toLowerCase().includes(kw) ?? false)
      );
    }
    this.filtered = result;
    this.dataSource.data = result;
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  resetFilters(): void {
    this.search = '';
    this.applyFilter();
  }

  get totalBrands(): number {
    return this.brands.length;
  }

  get brandsWithDescription(): number {
    return this.brands.filter(b => !!b.description?.trim()).length;
  }

  getInitials(name: string): string {
    return (name || 'B').trim().slice(0, 2).toUpperCase();
  }

  openNew(): void {
    this.editId = null;
    this.form.reset({ brandName: '', description: '' });
    this.showForm = true;
  }

  openEdit(b: Brand): void {
    this.editId = b.brandId;
    this.form.patchValue({
      brandName: b.brandName,
      description: b.description || ''
    });
    this.showForm = true;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Please enter a brand name.');
      return;
    }

    this.saving = true;
    const payload = {
      brandName: this.form.value.brandName.trim(),
      description: this.form.value.description?.trim() || ''
    };

    const obs = this.editId
      ? this.masterSvc.updateBrand(this.editId, payload)
      : this.masterSvc.createBrand(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Brand updated successfully.' : 'Brand created successfully.');
          this.showForm = false;
          this.load();
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to save brand.');
      }
    });
  }

  async delete(b: Brand): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Delete "${b.brandName}"?`,
      message: 'This brand will be permanently removed if no products are linked to it.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (!confirmed) return;

    this.masterSvc.deleteBrand(b.brandId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Brand deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Failed to delete brand.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to delete brand.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  async exportPDF(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.brands;
    if (data.length === 0) {
      this.toast.warning('No brands to export.');
      return;
    }
    const columns = [
      { key: 'brandName', label: 'Brand Name' },
      { key: 'description', label: 'Description' }
    ];
    await this.exportService.exportToPdf(data, columns, 'Brand List', 'BrandList');
  }

  async exportExcel(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.brands;
    if (data.length === 0) {
      this.toast.warning('No brands to export.');
      return;
    }
    const columns = [
      { key: 'brandName', label: 'Brand Name' },
      { key: 'description', label: 'Description' }
    ];
    await this.exportService.exportToExcel(data, columns, 'BrandList');
  }
}
