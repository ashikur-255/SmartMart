// src/app/components/audit/audit-detail/audit-detail.component.ts

import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AuditLog } from '../../models/audit.model';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-audit-detail',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatDividerModule,
    MatTooltipModule
  ],
  template: `
    <div class="audit-detail-container">
      <!-- Header -->
      <div class="detail-header">
        <div class="header-left">
          <mat-icon>receipt_long</mat-icon>
          <h2>Audit Log Details</h2>
        </div>
        <button mat-icon-button (click)="close()" matTooltip="Close">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- Content -->
      <div class="detail-content">
        <!-- ID -->
        <div class="detail-row">
          <span class="label">Log ID</span>
          <span class="value">#{{ data.auditLogId }}</span>
        </div>

        <!-- Entity -->
        <div class="detail-row">
          <span class="label">Entity</span>
          <span class="value">
            <mat-icon class="entity-icon">{{ getEntityIcon(data.entityType) }}</mat-icon>
            {{ getEntityName(data.entityType) }}
            <span class="entity-id">#{{ data.entityId }}</span>
          </span>
        </div>

        <!-- Action -->
        <div class="detail-row">
          <span class="label">Action</span>
          <span class="value">
            <span class="action-badge" [style.background]="getActionColor(data.action)">
              <mat-icon class="action-icon">{{ getActionIcon(data.action) }}</mat-icon>
              {{ getActionName(data.action) }}
            </span>
          </span>
        </div>

        <!-- User -->
        <div class="detail-row">
          <span class="label">User</span>
          <span class="value">{{ data.performedBy || 'System' }}</span>
        </div>

        <!-- IP Address -->
        <div class="detail-row">
          <span class="label">IP Address</span>
          <span class="value">{{ data.ipAddress || '—' }}</span>
        </div>

        <!-- User Agent -->
        <div class="detail-row" *ngIf="data.userAgent">
          <span class="label">Device</span>
          <span class="value device-info">{{ data.userAgent }}</span>
        </div>

        <!-- Changes -->
        <div class="detail-row full-width">
          <span class="label">Changes</span>
          <span class="value changes-text">{{ data.changedFields || 'No changes' }}</span>
        </div>

        <!-- Additional Info -->
        <div class="detail-row full-width" *ngIf="data.additionalInfo">
          <span class="label">Additional Info</span>
          <span class="value additional-info">{{ data.additionalInfo }}</span>
        </div>

        <!-- Time -->
        <div class="detail-row">
          <span class="label">Created At</span>
          <span class="value">{{ data.createdAt | date:'full' }}</span>
        </div>
      </div>

      <mat-divider></mat-divider>

      <!-- Actions -->
      <div class="detail-actions">
        <button mat-button (click)="close()">Close</button>
        <button mat-raised-button color="primary" (click)="copyToClipboard()">
          <mat-icon>content_copy</mat-icon> Copy
        </button>
      </div>
    </div>
  `,
  styles: [`
    .audit-detail-container {
      max-width: 700px;
      max-height: 90vh;
      overflow-y: auto;
      padding: 20px;
      background: white;
      border-radius: 12px;
    }

    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .header-left mat-icon {
      color: #1a237e;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-left h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: #0f172a;
    }

    .detail-content {
      padding: 16px 0;
    }

    .detail-row {
      display: flex;
      padding: 10px 0;
      border-bottom: 1px solid #f1f5f9;
    }

    .detail-row:last-child {
      border-bottom: none;
    }

    .detail-row.full-width {
      flex-direction: column;
      gap: 6px;
    }

    .detail-row .label {
      min-width: 130px;
      font-size: 13px;
      font-weight: 600;
      color: #64748b;
    }

    .detail-row .value {
      font-size: 14px;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      flex-wrap: wrap;
    }

    .entity-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .entity-id {
      color: #94a3b8;
      font-size: 12px;
      background: #f1f5f9;
      padding: 2px 10px;
      border-radius: 12px;
    }

    .action-badge {
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      color: white;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .action-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    .device-info {
      font-size: 12px;
      color: #64748b;
      word-break: break-all;
    }

    .changes-text {
      background: #f8fafc;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 13px;
      color: #0f172a;
      width: 100%;
    }

    .additional-info {
      background: #f0f4ff;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 13px;
      color: #1a237e;
      width: 100%;
    }

    .detail-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 16px;
      padding-top: 12px;
    }

    .detail-actions button {
      padding: 0 20px;
      height: 40px;
    }

    @media (max-width: 600px) {
      .audit-detail-container {
        padding: 14px;
      }
      
      .detail-row {
        flex-direction: column;
        gap: 4px;
      }
      
      .detail-row .label {
        min-width: unset;
      }
    }

    :host-context(.dark-mode) .audit-detail-container {
      background: #1e293b;
      color: #f1f5f9;
    }
    :host-context(.dark-mode) .detail-header h2,
    :host-context(.dark-mode) .detail-row .value {
      color: #f8fafc;
    }
    :host-context(.dark-mode) .detail-row .label {
      color: #94a3b8;
    }
    :host-context(.dark-mode) .detail-row {
      border-bottom-color: #334155;
    }
    :host-context(.dark-mode) .additional-info {
      background: #0f172a;
      color: #93c5fd;
    }
  `]
})
export class AuditDetailComponent {
  constructor(
    public dialogRef: MatDialogRef<AuditDetailComponent>,
    @Inject(MAT_DIALOG_DATA) public data: AuditLog,
    private toast: ToastService
  ) {}

  close(): void {
    this.dialogRef.close();
  }

  copyToClipboard(): void {
    const text = `═══════════════════════════════════════
📋 AUDIT LOG DETAILS
═══════════════════════════════════════
Log ID: #${this.data.auditLogId}
Entity: ${this.getEntityName(this.data.entityType)} #${this.data.entityId}
Action: ${this.getActionName(this.data.action)}
User: ${this.data.performedBy || 'System'}
IP: ${this.data.ipAddress || '—'}
Time: ${this.data.createdAt}
Changes: ${this.data.changedFields || 'None'}
${this.data.additionalInfo ? `\nInfo: ${this.data.additionalInfo}` : ''}
═══════════════════════════════════════`;

    navigator.clipboard.writeText(text).then(() => {
      this.toast.success('Copied to clipboard');
    }).catch(() => {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      this.toast.success('Copied to clipboard');
    });
  }

  getEntityName(entityType: number): string {
    const map: Record<number, string> = {
      0: 'Sale', 1: 'Purchase', 2: 'Payment',
      3: 'Sale Return', 4: 'Expense', 5: 'Product',
      6: 'Customer', 7: 'Supplier', 8: 'Stock',
      9: 'Category', 10: 'Brand', 11: 'UOM',
      12: 'User', 13: 'Role', 14: 'Expense Category'
    };
    return map[entityType] || 'Unknown';
  }

  getEntityIcon(entityType: number): string {
    const map: Record<number, string> = {
      0: 'receipt_long', 1: 'shopping_cart', 2: 'payments',
      3: 'undo', 4: 'money_off', 5: 'inventory_2',
      6: 'person', 7: 'business', 8: 'swap_horiz',
      9: 'folder', 10: 'label', 11: 'straighten',
      12: 'person', 13: 'vpn_key', 14: 'category'
    };
    return map[entityType] || 'category';
  }

  getActionName(action: number): string {
    const map: Record<number, string> = {
      0: 'Created', 1: 'Updated', 2: 'Deleted',
      3: 'Status Changed', 4: 'Paid', 5: 'Refunded',
      6: 'Stock Adjusted', 7: 'Approved', 8: 'Rejected',
      9: 'Received', 10: 'Cancelled', 11: 'Hold',
      12: 'Completed'
    };
    return map[action] || 'Unknown';
  }

  getActionColor(action: number): string {
    const map: Record<number, string> = {
      0: '#22c55e', 1: '#3b82f6', 2: '#ef4444',
      3: '#f59e0b', 4: '#22c55e', 5: '#f59e0b',
      6: '#3b82f6', 7: '#22c55e', 8: '#ef4444',
      9: '#06b6d4', 10: '#ef4444', 11: '#f59e0b',
      12: '#22c55e'
    };
    return map[action] || '#64748b';
  }

  getActionIcon(action: number): string {
    const map: Record<number, string> = {
      0: 'add_circle', 1: 'edit', 2: 'delete',
      3: 'swap_horiz', 4: 'payments', 5: 'currency_exchange',
      6: 'inventory', 7: 'check_circle', 8: 'cancel',
      9: 'inbox', 10: 'block', 11: 'pause_circle',
      12: 'done_all'
    };
    return map[action] || 'info';
  }
}