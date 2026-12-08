// src/app/components/confirm-dialog/confirm-dialog.component.ts

import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

export interface ConfirmDialogData {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  showCancel?: boolean;
  type: 'info' | 'warning' | 'danger' | 'success';
}

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule],
  template: `
    <div class="swal-dialog">
      <div class="swal-icon-ring" [ngClass]="'ring-' + data.type">
        <div class="swal-icon-inner">
          <mat-icon>{{ getIcon() }}</mat-icon>
        </div>
      </div>

      <h2 class="swal-title">{{ data.title }}</h2>
      <p class="swal-message">{{ data.message }}</p>

      <div class="swal-actions">
        <button *ngIf="data.showCancel !== false"
                type="button"
                mat-stroked-button
                class="swal-btn-cancel"
                (click)="onCancel()">
          {{ data.cancelText }}
        </button>

        <button type="button"
                mat-flat-button
                class="swal-btn-confirm"
                [ngClass]="'btn-' + data.type"
                (click)="onConfirm()"
                cdkFocusInitial>
          {{ data.confirmText }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .swal-dialog {
      padding: 28px 26px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      background: #ffffff;
      color: #0f172a;
    }

    .swal-icon-ring {
      width: 78px;
      height: 78px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 18px;
    }

    .swal-icon-inner {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .swal-icon-inner mat-icon {
      font-size: 32px;
      width: 32px;
      height: 32px;
    }

    .ring-info { background: rgba(59, 130, 246, 0.12); }
    .ring-info .swal-icon-inner { background: rgba(59, 130, 246, 0.18); color: #2563eb; }

    .ring-warning { background: rgba(245, 158, 11, 0.14); }
    .ring-warning .swal-icon-inner { background: rgba(245, 158, 11, 0.2); color: #d97706; }

    .ring-danger { background: rgba(239, 68, 68, 0.13); }
    .ring-danger .swal-icon-inner { background: rgba(239, 68, 68, 0.2); color: #dc2626; }

    .ring-success { background: rgba(16, 185, 129, 0.14); }
    .ring-success .swal-icon-inner { background: rgba(16, 185, 129, 0.2); color: #059669; }

    .swal-title {
      margin: 0 0 8px;
      font-size: 21px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
    }

    .swal-message {
      margin: 0 0 24px;
      font-size: 14.5px;
      line-height: 1.55;
      color: #475569;
      max-width: 360px;
    }

    .swal-actions {
      display: flex;
      justify-content: center;
      gap: 12px;
      width: 100%;
    }

    .swal-btn-cancel,
    .swal-btn-confirm {
      min-width: 118px;
      height: 42px;
      border-radius: 10px !important;
      font-weight: 600 !important;
      font-size: 14px !important;
      padding: 0 20px !important;
    }

    .swal-btn-cancel {
      border-color: #cbd5e1 !important;
      color: #475569 !important;
      background: #f8fafc !important;
    }

    .swal-btn-cancel:hover {
      background: #e2e8f0 !important;
    }

    .swal-btn-confirm {
      color: #ffffff !important;
      box-shadow: 0 6px 16px rgba(15, 23, 42, 0.16);
    }

    .swal-btn-confirm.btn-info    { background: linear-gradient(135deg, #2563eb, #4f46e5) !important; }
    .swal-btn-confirm.btn-warning { background: linear-gradient(135deg, #f59e0b, #d97706) !important; }
    .swal-btn-confirm.btn-danger  { background: linear-gradient(135deg, #ef4444, #dc2626) !important; }
    .swal-btn-confirm.btn-success { background: linear-gradient(135deg, #10b981, #059669) !important; }

    :host-context(.dark-mode) .swal-dialog {
      background: #1e293b;
      color: #f8fafc;
    }

    :host-context(.dark-mode) .swal-title {
      color: #f8fafc;
    }

    :host-context(.dark-mode) .swal-message {
      color: #cbd5e1;
    }

    :host-context(.dark-mode) .swal-btn-cancel {
      background: #0f172a !important;
      border-color: #475569 !important;
      color: #e2e8f0 !important;
    }

    :host-context(.dark-mode) .swal-btn-cancel:hover {
      background: #334155 !important;
    }
  `]
})
export class ConfirmDialogComponent {
  constructor(
    @Inject(MAT_DIALOG_DATA) public data: ConfirmDialogData,
    private dialogRef: MatDialogRef<ConfirmDialogComponent>
  ) {}

  getIcon(): string {
    switch (this.data.type) {
      case 'warning': return 'priority_high';
      case 'danger':  return 'delete_forever';
      case 'success': return 'check';
      default:        return 'help_outline';
    }
  }

  onConfirm(): void {
    this.dialogRef.close(true);
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
