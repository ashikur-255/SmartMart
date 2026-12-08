// expense-list.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ExpenseService } from '../../../core/services/sale-expense.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ExportService } from '../../../core/services/export.service';

const PAYMENT_LABELS: Record<number, string> = {
  1: 'Cash', 2: 'Card', 3: 'bKash', 4: 'Nagad', 5: 'Rocket', 6: 'Bank Transfer'
};

@Component({
  selector: 'app-expense-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatTableModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatProgressSpinnerModule,
    MatTooltipModule, MatDividerModule,
    MatDatepickerModule, MatNativeDateModule
  ],
  templateUrl: './expense-list.component.html',
  styleUrls: ['./expense-list.component.css']
})
export class ExpenseListComponent implements OnInit {

  expenses: any[] = [];
  categories: any[] = [];
  loading = true;
  saving = false;
  editId: number | null = null;
  showForm = false;
  
  filterFrom = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString().split('T')[0];
  filterTo = new Date().toISOString().split('T')[0];

  form: FormGroup;
  cols = ['expenseNo', 'category', 'title', 'amount', 'date', 'payment', 'actions'];

  paymentMethods = [
    { value: 1, label: 'Cash' },
    { value: 2, label: 'Card' },
    { value: 3, label: 'bKash' },
    { value: 4, label: 'Nagad' },
    { value: 5, label: 'Rocket' },
    { value: 6, label: 'Bank Transfer' }
  ];

  constructor(
    private expenseSvc: ExpenseService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private fb: FormBuilder,
    private exportService: ExportService
  ) {
    this.form = this.fb.group({
      expenseCategoryId: ['', Validators.required],
      title: ['', Validators.required],
      amount: [0, [Validators.required, Validators.min(0.01)]],
      expenseDate: [new Date().toISOString().split('T')[0], Validators.required],
      paymentMethod: [1, Validators.required],
      reference: ['']
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.load();
  }

  loadCategories(): void {
    this.expenseSvc.getCategories().subscribe({
      next: r => {
        if (r.success) this.categories = r.data;
        else {
          // Fallback categories
          this.categories = [
            { expenseCategoryId: 1, categoryName: 'Other Expense' },
            { expenseCategoryId: 2, categoryName: 'Maintenance' },
            { expenseCategoryId: 3, categoryName: 'Salary & Benefits' },
            { expenseCategoryId: 4, categoryName: 'Office Expense' },
            { expenseCategoryId: 5, categoryName: 'Utilities' },
            { expenseCategoryId: 6, categoryName: 'Marketing' },
            { expenseCategoryId: 7, categoryName: 'Transportation' }
          ];
        }
      },
      error: () => {
        // Fallback categories on error
        this.categories = [
          { expenseCategoryId: 1, categoryName: 'Other Expense' },
          { expenseCategoryId: 2, categoryName: 'Maintenance' },
          { expenseCategoryId: 3, categoryName: 'Salary & Benefits' },
          { expenseCategoryId: 4, categoryName: 'Office Expense' },
          { expenseCategoryId: 5, categoryName: 'Utilities' },
          { expenseCategoryId: 6, categoryName: 'Marketing' },
          { expenseCategoryId: 7, categoryName: 'Transportation' }
        ];
      }
    });
  }

  load(): void {
    this.loading = true;
    this.expenseSvc.getAll().subscribe({
      next: r => {
        this.loading = false;
        this.expenses = r.success ? r.data : [];
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load expenses.');
      }
    });
  }

  // ─── Summary Stats ──────────────────────────────────────────
  get totalExpenses(): number {
    return this.expenses.reduce((s, e) => s + (Number(e.amount ?? e.expenseAmount ?? 0) || 0), 0);
  }

  get totalThisMonth(): number {
    const now = new Date();
    return this.expenses.reduce((s, e) => {
      const date = new Date(e.expenseDate || e.date);
      if (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear()) {
        return s + (Number(e.amount ?? e.expenseAmount ?? 0) || 0);
      }
      return s;
    }, 0);
  }

  get totalToday(): number {
    const today = new Date().toISOString().split('T')[0];
    return this.expenses.reduce((s, e) => {
      const date = (e.expenseDate || e.date || '').split('T')[0];
      if (date === today) {
        return s + (Number(e.amount ?? e.expenseAmount ?? 0) || 0);
      }
      return s;
    }, 0);
  }

  getCategoryName(id: number): string {
    return this.categories.find(c => c.expenseCategoryId === id)?.categoryName || '—';
  }

  getPaymentLabel(val: number): string {
    return PAYMENT_LABELS[val] || 'Other';
  }

  // ─── Form Actions ────────────────────────────────────────────
  openNew(): void {
    this.editId = null;
    this.form.reset({
      expenseDate: new Date().toISOString().split('T')[0],
      paymentMethod: 1,
      amount: 0
    });
    this.showForm = true;
  }

  openEdit(e: any): void {
    this.editId = e.expenseId;
    this.form.patchValue({
      expenseCategoryId: e.expenseCategoryId,
      title: e.title,
      amount: e.amount,
      expenseDate: e.expenseDate?.split('T')[0],
      paymentMethod: e.paymentMethod,
      reference: e.reference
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
      ? this.expenseSvc.update(this.editId, this.form.value)
      : this.expenseSvc.create(this.form.value);

    obs.subscribe({
      next: r => {
        this.saving = false;
        if (r.success) {
          this.toast.success(this.editId ? 'Expense updated.' : 'Expense added.');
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

  async delete(e: any): Promise<void> {
    const ok = await this.confirmService.ask({
      title: 'Delete Expense?',
      message: `Are you sure you want to delete "${e.title}"?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger'
    });
    if (!ok) return;
    this.expenseSvc.delete(e.expenseId).subscribe({
      next: r => {
        if (r.success) {
          this.toast.success('Expense deleted successfully.');
          this.load();
        } else {
          this.toast.error(r.message);
        }
      },
      error: () => {
        this.toast.error('Failed to delete expense.');
      }
    });
  }

  cancel(): void {
    this.showForm = false;
  }

  // ─── Export Methods ──────────────────────────────────────────
  async exportPDF(): Promise<void> {
    if (this.expenses.length === 0) {
      this.toast.warning('No expenses to export.');
      return;
    }
    const columns = [
      { key: 'expenseNo', label: 'Expense No' },
      { key: 'categoryName', label: 'Category' },
      { key: 'title', label: 'Title' },
      { key: 'amount', label: 'Amount' },
      { key: 'expenseDate', label: 'Date' },
      { key: 'paymentMethod', label: 'Payment Method' },
      { key: 'reference', label: 'Reference' }
    ];
    const data = this.expenses.map(e => ({
      ...e,
      categoryName: this.getCategoryName(e.expenseCategoryId),
      paymentMethod: this.getPaymentLabel(e.paymentMethod),
      expenseDate: e.expenseDate ? new Date(e.expenseDate).toLocaleDateString('en-GB') : ''
    }));
    await this.exportService.exportToPdf(data, columns, 'Expense Report', 'ExpenseReport');
  }

  async exportExcel(): Promise<void> {
    if (this.expenses.length === 0) {
      this.toast.warning('No expenses to export.');
      return;
    }
    const columns = [
      { key: 'expenseNo', label: 'Expense No' },
      { key: 'categoryName', label: 'Category' },
      { key: 'title', label: 'Title' },
      { key: 'amount', label: 'Amount (Tk)' },
      { key: 'expenseDate', label: 'Date' },
      { key: 'paymentMethod', label: 'Payment Method' },
      { key: 'reference', label: 'Reference' }
    ];
    const data = this.expenses.map(e => ({
      ...e,
      categoryName: this.getCategoryName(e.expenseCategoryId),
      paymentMethod: this.getPaymentLabel(e.paymentMethod),
      expenseDate: e.expenseDate ? new Date(e.expenseDate).toLocaleDateString('en-GB') : ''
    }));
    await this.exportService.exportToExcel(data, columns, 'ExpenseReport');
  }

  trackByExpense(index: number, item: any): number {
    return item.expenseId || index;
  }
}