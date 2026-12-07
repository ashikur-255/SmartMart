// src/app/components/master/unit/unit.component.ts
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
import { UOM } from '../../../models/master.model';

@Component({
  selector: 'app-unit',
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
  templateUrl: './unit.component.html',
  styleUrls: ['../master-shared.css', './unit.component.css']
})
export class UnitComponent implements OnInit {
  units: UOM[] = [];
  filtered: UOM[] = [];
  dataSource = new MatTableDataSource<UOM>([]);
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  search = '';

  form: FormGroup;
  displayedColumns = ['uomName', 'shortName', 'actions'];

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
      uomName: ['', Validators.required],
      shortName: ['', [Validators.required, Validators.maxLength(15)]]
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(showToast = false): void {
    this.loading = true;
    this.masterSvc.getUOMs().subscribe({
      next: r => {
        this.loading = false;
        if (r.success) {
          this.units = r.data || [];
          this.applyFilter();
          if (showToast) this.toast.info('Units list refreshed.');
        } else {
          this.units = [];
          this.applyFilter();
          this.toast.error(r.message || 'Failed to load units.');
        }
      },
      error: err => {
        this.loading = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to load units.');
      }
    });
  }

  applyFilter(): void {
    let result = [...this.units];
    if (this.search.trim()) {
      const kw = this.search.trim().toLowerCase();
      result = result.filter(u =>
        u.uomName.toLowerCase().includes(kw) ||
        u.shortName.toLowerCase().includes(kw)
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

  get totalUnits(): number {
    return this.units.length;
  }

  openNew(): void {
    this.editId = null;
    this.form.reset({ uomName: '', shortName: '' });
    this.showForm = true;
  }

  openEdit(u: UOM): void {
    this.editId = u.uomId;
    this.form.patchValue({
      uomName: u.uomName,
      shortName: u.shortName
    });
    this.showForm = true;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.warning('Please enter both unit name and short code.');
      return;
    }

    this.saving = true;
    const payload = {
      uomName: this.form.value.uomName.trim(),
      shortName: this.form.value.shortName.trim()
    };

    const obs = this.editId
      ? this.masterSvc.updateUOM(this.editId, payload)
      : this.masterSvc.createUOM(payload);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Unit updated successfully.' : 'Unit created successfully.');
          this.showForm = false;
          this.load();
        } else {
          this.toast.error(r.message || 'Operation failed.');
        }
      },
      error: err => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to save unit.');
      }
    });
  }

  async delete(u: UOM): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Delete "${u.uomName}" (${u.shortName})?`,
      message: 'This unit of measure will be permanently removed if no products use it.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (!confirmed) return;

    this.masterSvc.deleteUOM(u.uomId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Unit deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message || 'Failed to delete unit.');
        }
      },
      error: err => {
        this.toast.error(err?.error?.message || err?.message || 'Failed to delete unit.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  async exportPDF(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.units;
    if (data.length === 0) {
      this.toast.warning('No units to export.');
      return;
    }
    const columns = [
      { key: 'uomName', label: 'Unit Name' },
      { key: 'shortName', label: 'Short Code' }
    ];
    await this.exportService.exportToPdf(data, columns, 'Units of Measurement', 'UnitList');
  }

  async exportExcel(): Promise<void> {
    const data = this.filtered.length > 0 ? this.filtered : this.units;
    if (data.length === 0) {
      this.toast.warning('No units to export.');
      return;
    }
    const columns = [
      { key: 'uomName', label: 'Unit Name' },
      { key: 'shortName', label: 'Short Code' }
    ];
    await this.exportService.exportToExcel(data, columns, 'UnitList');
  }
}
