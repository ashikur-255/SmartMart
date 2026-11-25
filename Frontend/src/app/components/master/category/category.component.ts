// category.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';
import { Category } from '../../../models/master.model';
import { ExportService } from '../../../core/services/export.service';

@Component({
  selector: 'app-category',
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
    MatSelectModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './category.component.html',
  styleUrls: ['./category.component.css']
})
export class CategoryComponent implements OnInit {

  categories: Category[] = [];
  filtered: Category[] = [];
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';

  form: FormGroup;
  displayedColumns = ['name', 'parent', 'status', 'actions'];

  constructor(
    private masterSvc: MasterService,
    private toast: ToastService,
    private fb: FormBuilder,
    private exportService: ExportService
  ) {
    this.form = this.fb.group({
      categoryName: ['', Validators.required],
      parentCategoryId: [null],
      description: [''],
      isActive: [true]
    });
  }

  ngOnInit(): void { 
    this.load(); 
  }

  load(): void {
    this.loading = true;
    this.masterSvc.getCategories().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.categories = r.data;
          this.applyFilter();
          this.toast.success(`Loaded ${this.categories.length} categories.`);
        } else {
          this.categories = [];
          this.toast.error(r.message || 'Failed to load categories.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load categories.');
      }
    });
  }

  applyFilter(): void {
    let result = [...this.categories];
    if (this.search.trim()) {
      const kw = this.search.toLowerCase();
      result = result.filter(c =>
        c.categoryName.toLowerCase().includes(kw) ||
        (c.parentCategoryName?.toLowerCase().includes(kw) ?? false) ||
        (c.description?.toLowerCase().includes(kw) ?? false)
      );
    }
    this.filtered = result;
  }

  resetFilters(): void {
    this.search = '';
    this.applyFilter();
  }

  // ─── Summary Stats ──────────────────────────────────────────
  get totalCategories(): number {
    return this.categories.length;
  }

  get activeCategories(): number {
    return this.categories.filter(c => c.isActive).length;
  }

  get inactiveCategories(): number {
    return this.categories.filter(c => !c.isActive).length;
  }

  get rootCategories(): Category[] {
    return this.categories.filter(c => !c.parentCategoryId);
  }

  get subCategories(): Category[] {
    return this.categories.filter(c => c.parentCategoryId);
  }

  // ─── Form Actions ────────────────────────────────────────────
  openNew(): void {
    this.editId = null;
    this.form.reset({ 
      categoryName: '',
      parentCategoryId: null,
      description: '',
      isActive: true 
    });
    this.showForm = true;
  }

  openEdit(c: Category): void {
    this.editId = c.categoryId;
    this.form.patchValue({
      categoryName: c.categoryName,
      parentCategoryId: c.parentCategoryId || null,
      description: c.description || '',
      isActive: c.isActive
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
      categoryName: this.form.value.categoryName,
      parentCategoryId: this.form.value.parentCategoryId || null,
      description: this.form.value.description || '',
      isActive: this.form.value.isActive
    };

    const obs = this.editId
      ? this.masterSvc.updateCategory(this.editId, payload)
      : this.masterSvc.createCategory(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Category updated successfully.' : 'Category added successfully.');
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

  delete(c: Category): void {
    if (!confirm(`Are you sure you want to delete "${c.categoryName}"?`)) return;
    this.masterSvc.deleteCategory(c.categoryId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Category deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Delete failed.');
        }
      },
      error: () => {
        this.toast.error('Something went wrong.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  // ─── Export Methods ──────────────────────────────────────────
  async exportPDF(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.categories;
    if (data.length === 0) {
      this.toast.warning('No categories to export.');
      return;
    }
    const columns = [
      { key: 'categoryName', label: 'Category Name' },
      { key: 'parentCategoryName', label: 'Parent Category' },
      { key: 'description', label: 'Description' },
      { key: 'isActive', label: 'Status' }
    ];
    const mappedData = data.map(c => ({
      ...c,
      isActive: c.isActive ? 'Active' : 'Inactive'
    }));
    await this.exportService.exportToPdf(mappedData, columns, 'Category List', 'CategoryList');
  }

  async exportExcel(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.categories;
    if (data.length === 0) {
      this.toast.warning('No categories to export.');
      return;
    }
    const columns = [
      { key: 'categoryName', label: 'Category Name' },
      { key: 'parentCategoryName', label: 'Parent Category' },
      { key: 'description', label: 'Description' },
      { key: 'isActive', label: 'Status' }
    ];
    const mappedData = data.map(c => ({
      ...c,
      isActive: c.isActive ? 'Active' : 'Inactive'
    }));
    await this.exportService.exportToExcel(mappedData, columns, 'CategoryList');
  }

  trackByCategory(index: number, item: Category): number {
    return item.categoryId || index;
  }
}