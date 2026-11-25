// brand.component.ts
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
import { Brand } from '../../../models/master.model';
import { ExportService } from '../../../core/services/export.service';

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
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './brand.component.html',
  styleUrls: ['./brand.component.css']
})
export class BrandComponent implements OnInit {

  brands: Brand[] = [];
  filtered: Brand[] = [];
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';

  form: FormGroup;
  displayedColumns = ['name', 'description', 'actions'];

  constructor(
    private masterSvc: MasterService,
    private toast: ToastService,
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

  load(): void {
    this.loading = true;
    this.masterSvc.getBrands().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.brands = r.data;
          this.applyFilter();
          this.toast.success(`Loaded ${this.brands.length} brands.`);
        } else {
          this.brands = [];
          this.toast.error(r.message || 'Failed to load brands.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load brands.');
      }
    });
  }

  applyFilter(): void {
    let result = [...this.brands];
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      result = result.filter(b =>
        b.brandName.toLowerCase().includes(kw) ||
        (b.description?.toLowerCase().includes(kw) ?? false)
      );
    }
    this.filtered = result;
  }

  resetFilters(): void {
    this.search = '';
    this.applyFilter();
  }

  // ─── Summary Stats ──────────────────────────────────────────
  get totalBrands(): number {
    return this.brands.length;
  }

  // ─── Form Actions ────────────────────────────────────────────
  openNew(): void {
    this.editId = null;
    this.form.reset({ 
      brandName: '',
      description: '' 
    });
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
      this.toast.warning('Please fill all required fields.');
      return;
    }
    this.saving = true;

    const payload = {
      brandName: this.form.value.brandName,
      description: this.form.value.description || ''
    };

    const obs = this.editId
      ? this.masterSvc.updateBrand(this.editId, payload)
      : this.masterSvc.createBrand(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Brand updated successfully.' : 'Brand added successfully.');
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

  trackByBrand(index: number, item: Brand): number {
    return item.brandId || index;
  }
}