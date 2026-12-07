// src/app/components/master/category/category.component.ts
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
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MasterService } from '../../../core/services/master.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';
import { Category } from '../../../models/master.model';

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
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './category.component.html',
  styleUrls: ['../master-shared.css', './category.component.css']
})
export class CategoryComponent implements OnInit {
  categories: Category[] = [];
  filtered: Category[] = [];
  dataSource = new MatTableDataSource<Category>([]);
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';
  filterMode: 'all' | 'root' | 'sub' | 'active' | 'inactive' = 'all';

  form: FormGroup;
  displayedColumns = ['categoryName', 'parentCategoryName', 'isActive', 'actions'];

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
      categoryName: ['', Validators.required],
      parentCategoryId: [null],
      description: [''],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.masterSvc.getCategories().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.categories = r.data || [];
          this.applyFilter();
          if (showToast) this.toast.info('Category list refreshed.');
        } else {
          this.categories = [];
          this.applyFilter();
          this.toast.error(r.message || 'Failed to load categories.');
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load categories.');
      }
    });
  }

  setFilterMode(mode: 'all' | 'root' | 'sub' | 'active' | 'inactive'): void {
    this.filterMode = mode;
    this.applyFilter();
  }

  applyFilter(): void {
    let result = [...this.categories];

    if (this.filterMode === 'root') result = result.filter(c => !c.parentCategoryId);
    else if (this.filterMode === 'sub') result = result.filter(c => !!c.parentCategoryId);
    else if (this.filterMode === 'active') result = result.filter(c => c.isActive);
    else if (this.filterMode === 'inactive') result = result.filter(c => !c.isActive);

    if (this.search.trim()) {
      const kw = this.search.trim().toLowerCase();
      result = result.filter(c =>
        c.categoryName.toLowerCase().includes(kw) ||
        (c.parentCategoryName?.toLowerCase().includes(kw) ?? false) ||
        (c.description?.toLowerCase().includes(kw) ?? false)
      );
    }

    this.filtered = result;
    this.dataSource.data = result;
    if (this.dataSource.paginator) this.dataSource.paginator.firstPage();
  }

  resetFilters(): void {
    this.search = '';
    this.filterMode = 'all';
    this.applyFilter();
  }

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
    return this.categories.filter(c => !c.parentCategoryId && c.categoryId !== this.editId);
  }

  get subCategories(): Category[] {
    return this.categories.filter(c => !!c.parentCategoryId);
  }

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
      categoryName: this.form.value.categoryName.trim(),
      parentCategoryId: this.form.value.parentCategoryId || null,
      description: this.form.value.description?.trim() || '',
      isActive: this.form.value.isActive
    };

    const obs = this.editId
      ? this.masterSvc.updateCategory(this.editId, payload)
      : this.masterSvc.createCategory(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Category updated successfully.' : 'Category created successfully.');
          this.showForm = false;
          this.load();
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to save category.');
      }
    });
  }

  async toggleCategoryStatus(c: Category): Promise<void> {
    const nextState = !c.isActive;
    const actionLabel = nextState ? 'Activate' : 'Deactivate';
    const confirmed = await this.confirmService.ask({
      title: `${actionLabel} "${c.categoryName}"?`,
      message: `Change category status to ${nextState ? 'Active' : 'Inactive'}?`,
      confirmText: actionLabel,
      cancelText: 'Cancel',
      type: nextState ? 'success' : 'warning'
    });

    if (!confirmed) return;

    this.masterSvc.updateCategory(c.categoryId, {
      categoryName: c.categoryName,
      parentCategoryId: c.parentCategoryId || null,
      description: c.description || '',
      isActive: nextState
    }).subscribe({
      next: r => {
        if (r.success) {
          c.isActive = nextState;
          this.applyFilter();
          this.toast.success(`Category ${nextState ? 'activated' : 'deactivated'}.`);
        } else {
          this.toast.error(r.message || 'Failed to update status.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to update status.');
      }
    });
  }

  async delete(c: Category): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Delete "${c.categoryName}"?`,
      message: 'This category will be permanently deleted if no products depend on it.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (!confirmed) return;

    this.masterSvc.deleteCategory(c.categoryId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Category deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Failed to delete category.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to delete category.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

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
      { key: 'statusText', label: 'Status' }
    ];
    const mappedData = data.map(c => ({
      ...c,
      parentCategoryName: c.parentCategoryName || 'Root',
      statusText: c.isActive ? 'Active' : 'Inactive'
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
      { key: 'statusText', label: 'Status' }
    ];
    const mappedData = data.map(c => ({
      ...c,
      parentCategoryName: c.parentCategoryName || 'Root',
      statusText: c.isActive ? 'Active' : 'Inactive'
    }));
    await this.exportService.exportToExcel(mappedData, columns, 'CategoryList');
  }
}
