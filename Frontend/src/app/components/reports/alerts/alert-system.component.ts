// src/app/components/reports/alerts/alert-system.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { ReportService, AlertDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-alert-system',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatDividerModule
  ],
  template: `
    <div class="alert-container">
      <div class="alert-header">
        <h2>🔔 Alert System</h2>
        <button mat-raised-button color="primary" (click)="generateAlerts()" [disabled]="loading">
          <mat-icon>notifications_active</mat-icon> Generate Alerts
        </button>
      </div>

      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
      </div>

      <div *ngIf="!loading && summary">
        <!-- Alert Summary -->
        <div class="alert-summary">
          <div class="summary-item critical">
            <span class="count">{{ summary.criticalAlerts }}</span>
            <span class="label">Critical</span>
          </div>
          <div class="summary-item high">
            <span class="count">{{ summary.highAlerts }}</span>
            <span class="label">High</span>
          </div>
          <div class="summary-item medium">
            <span class="count">{{ summary.mediumAlerts }}</span>
            <span class="label">Medium</span>
          </div>
          <div class="summary-item low">
            <span class="count">{{ summary.lowAlerts }}</span>
            <span class="label">Low</span>
          </div>
        </div>

        <!-- Alert List -->
        <mat-card class="alert-card">
          <mat-card-header>
            <mat-card-title>Recent Alerts</mat-card-title>
          </mat-card-header>
          <mat-card-content>
            <div class="alert-list">
              <div class="alert-item" *ngFor="let alert of summary.recentAlerts"
                   [class.resolved]="alert.status === 'Resolved'">
                <div class="alert-icon" [class]="alert.severity.toLowerCase()">
                  <mat-icon>warning</mat-icon>
                </div>
                <div class="alert-content">
                  <div class="alert-header">
                    <span class="alert-type">{{ alert.alertType }}</span>
                    <span class="alert-severity" [class]="alert.severity.toLowerCase()">
                      {{ alert.severity }}
                    </span>
                    <span class="alert-status">{{ alert.status }}</span>
                  </div>
                  <p class="alert-message">{{ alert.alertMessage }}</p>
                  <div class="alert-footer">
                    <span class="alert-time">{{ alert.createdAt | date:'medium' }}</span>
                    <button mat-button *ngIf="alert.status === 'New'" 
                            (click)="resolveAlert(alert.alertId)">
                      Resolve
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .alert-container { padding: 20px; }
    .alert-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .alert-header h2 { margin: 0; font-size: 22px; font-weight: 600; }

    .loading-state {
      display: flex;
      justify-content: center;
      padding: 60px;
    }

    .alert-summary {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    .summary-item {
      background: white;
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      border: 1px solid #e2e8f0;
    }
    .summary-item .count { font-size: 28px; font-weight: 700; display: block; }
    .summary-item .label { font-size: 13px; color: #94a3b8; }
    .summary-item.critical .count { color: #ef4444; }
    .summary-item.high .count { color: #f59e0b; }
    .summary-item.medium .count { color: #3b82f6; }
    .summary-item.low .count { color: #22c55e; }

    .alert-card { border-radius: 12px; }
    .alert-list { display: flex; flex-direction: column; gap: 12px; }
    .alert-item {
      display: flex;
      gap: 14px;
      padding: 12px 16px;
      background: #f8fafc;
      border-radius: 8px;
      border-left: 4px solid transparent;
    }
    .alert-item.resolved { opacity: 0.6; }
    .alert-item .alert-icon {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      flex-shrink: 0;
    }
    .alert-item .alert-icon.critical { background: #ef4444; }
    .alert-item .alert-icon.high { background: #f59e0b; }
    .alert-item .alert-icon.medium { background: #3b82f6; }
    .alert-item .alert-icon.low { background: #22c55e; }
    .alert-content { flex: 1; }
    .alert-header {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
      margin-bottom: 4px;
    }
    .alert-type { font-weight: 600; color: #0f172a; }
    .alert-severity {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
    }
    .alert-severity.critical { background: #ef4444; }
    .alert-severity.high { background: #f59e0b; }
    .alert-severity.medium { background: #3b82f6; }
    .alert-severity.low { background: #22c55e; }
    .alert-status {
      font-size: 12px;
      color: #94a3b8;
    }
    .alert-message { margin: 4px 0; font-size: 14px; color: #0f172a; }
    .alert-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 4px;
    }
    .alert-time { font-size: 12px; color: #94a3b8; }

    @media (max-width: 768px) {
      .alert-summary { grid-template-columns: 1fr 1fr; }
      .alert-header { flex-direction: column; align-items: stretch; }
    }
  `]
})
export class AlertSystemComponent implements OnInit {
  summary: any = null;
  loading = false;

  constructor(
    private reportService: ReportService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.loadAlerts();
  }

  loadAlerts(): void {
    this.loading = true;
    this.reportService.getAlerts().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.summary = res.data;
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load alerts.');
      }
    });
  }

  generateAlerts(): void {
    this.loading = true;
    this.reportService.generateAutoAlerts().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.toast.success('Alerts generated successfully!');
          this.loadAlerts();
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to generate alerts.');
      }
    });
  }

// ─── Update resolveAlert method ──────────────────────────────
resolveAlert(id: number): void {
  this.loading = true;
  
  // ✅ Include all required properties
  const payload = {
    alertId: id,
    status: 'Resolved',
    notes: `Resolved by ${localStorage.getItem('userName') || 'System'} on ${new Date().toLocaleString()}`
  };

  this.reportService.updateAlertStatus(payload).subscribe({
    next: (res) => {
      this.loading = false;
      if (res.success) {
        this.toast.success('Alert resolved successfully.');
        this.loadAlerts();
      } else {
        this.toast.error(res.message || 'Failed to resolve alert.');
      }
    },
    error: () => {
      this.loading = false;
      this.toast.error('Network error while resolving alert.');
    }
  });
}}