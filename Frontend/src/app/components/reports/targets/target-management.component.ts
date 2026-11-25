// src/app/components/reports/targets/target-management.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ReportService, TargetDto, CreateTargetDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-target-management',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatDividerModule, MatTooltipModule
  ],
  template: `
    <div class="target-container">
      <!-- Header -->
      <div class="target-header">
        <div class="header-left">
          <h2>🎯 Target Management</h2>
          <span class="badge" *ngIf="targets.length > 0">{{ targets.length }} Targets</span>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="loadTargets()" [disabled]="loading">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
          <button mat-raised-button color="primary" (click)="showAddForm = !showAddForm">
            <mat-icon>add</mat-icon> New Target
          </button>
        </div>
      </div>

      <!-- Add Target Form -->
      <mat-card *ngIf="showAddForm" class="add-form">
        <mat-card-header>
          <mat-card-title>📝 Create New Target</mat-card-title>
          <mat-card-subtitle>Set business goals and track progress</mat-card-subtitle>
        </mat-card-header>
        <mat-divider></mat-divider>
        <mat-card-content>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Target Name *</mat-label>
              <input matInput [(ngModel)]="newTarget.targetName" placeholder="e.g. Monthly Sales Target">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Description</mat-label>
              <input matInput [(ngModel)]="newTarget.description" placeholder="Optional description">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Target Value *</mat-label>
              <input matInput type="number" [(ngModel)]="newTarget.targetValue" placeholder="0">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Period *</mat-label>
              <mat-select [(ngModel)]="newTarget.period">
                <mat-option value="Daily">Daily</mat-option>
                <mat-option value="Weekly">Weekly</mat-option>
                <mat-option value="Monthly">Monthly</mat-option>
                <mat-option value="Quarterly">Quarterly</mat-option>
                <mat-option value="Yearly">Yearly</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Category *</mat-label>
              <mat-select [(ngModel)]="newTarget.category">
                <mat-option value="Sales">Sales</mat-option>
                <mat-option value="Profit">Profit</mat-option>
                <mat-option value="Customers">Customers</mat-option>
                <mat-option value="Products">Products</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Priority</mat-label>
              <mat-select [(ngModel)]="newTarget.priority">
                <mat-option value="Low">Low</mat-option>
                <mat-option value="Medium">Medium</mat-option>
                <mat-option value="High">High</mat-option>
                <mat-option value="Critical">Critical</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Target Date *</mat-label>
              <input matInput type="date" [(ngModel)]="newTarget.targetDate">
            </mat-form-field>
          </div>
        </mat-card-content>
        <mat-divider></mat-divider>
        <mat-card-actions>
          <button mat-button (click)="showAddForm = false">Cancel</button>
          <button mat-raised-button color="primary" (click)="createTarget()" [disabled]="!canCreateTarget()">
            <mat-icon>save</mat-icon> Create Target
          </button>
        </mat-card-actions>
      </mat-card>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading targets...</p>
      </div>

      <!-- Targets Grid -->
      <div *ngIf="!loading && targets.length === 0" class="empty-state">
        <div class="empty-icon">
          <mat-icon>target</mat-icon>
        </div>
        <h3>No Targets</h3>
        <p>Create your first target to start tracking business goals.</p>
        <button mat-raised-button color="primary" (click)="showAddForm = true">
          <mat-icon>add</mat-icon> Create Target
        </button>
      </div>

      <div *ngIf="!loading && targets.length > 0" class="target-grid">
        <mat-card class="target-card" *ngFor="let target of targets">
          <mat-card-header>
            <div class="card-header-left">
              <mat-card-title>{{ target.targetName }}</mat-card-title>
              <mat-card-subtitle>{{ target.category }} · {{ target.period }}</mat-card-subtitle>
            </div>
            <span class="priority-badge" [class]="target.priority.toLowerCase()">
              {{ target.priority }}
            </span>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="target-progress">
              <div class="progress-info">
                <div class="progress-values">
                  <span>🎯 Target: <strong>৳{{ target.targetValue | number }}</strong></span>
                  <span>✅ Achieved: <strong>৳{{ target.achievedValue | number }}</strong></span>
                </div>
                <span class="percent">{{ target.achievementPercent }}%</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" 
                     [style.width]="Math.min(target.achievementPercent, 100) + '%'"
                     [class.exceeded]="target.achievementPercent >= 100"
                     [class.near-complete]="target.achievementPercent >= 70 && target.achievementPercent < 100">
                </div>
              </div>
              <div class="target-status">
                <span class="status-badge" [class]="target.status.toLowerCase().replace(' ', '-')">
                  {{ target.status }}
                </span>
                <span class="target-date">📅 {{ target.targetDate | date:'mediumDate' }}</span>
              </div>
              <div class="target-description" *ngIf="target.description">
                {{ target.description }}
              </div>
            </div>
          </mat-card-content>
        </mat-card>
      </div>
    </div>
  `,
  styles: [`
    .target-container { padding: 20px; }
    
    .target-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 24px;
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .header-left h2 { margin: 0; font-size: 22px; font-weight: 600; color: #0f172a; }
    .header-left .badge {
      background: #eef2ff;
      color: #1a237e;
      padding: 2px 10px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
    }
    .header-actions { display: flex; gap: 12px; }

    .add-form { margin-bottom: 24px; border-radius: 12px; }
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      padding: 16px 0;
    }
    .full-width { grid-column: span 2; }
    mat-card-actions { padding: 12px 16px; display: flex; justify-content: flex-end; gap: 12px; }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px;
      background: white;
      border-radius: 12px;
    }
    .loading-state p { margin-top: 12px; color: #94a3b8; }

    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 20px;
      background: white;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }
    .empty-icon mat-icon { font-size: 64px; width: 64px; height: 64px; color: #cbd5e1; }
    .empty-state h3 { font-size: 20px; color: #0f172a; margin: 16px 0 8px; }
    .empty-state p { font-size: 14px; color: #64748b; margin: 0 0 20px; }

    .target-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px;
    }
    .target-card { border-radius: 12px; transition: all 0.2s ease; }
    .target-card:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0,0,0,0.08); }

    .card-header-left { flex: 1; }

    .priority-badge {
      padding: 2px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
    }
    .priority-badge.low { background: #22c55e; }
    .priority-badge.medium { background: #f59e0b; }
    .priority-badge.high { background: #f97316; }
    .priority-badge.critical { background: #ef4444; }

    .target-progress { padding: 12px 0 4px; }
    .progress-info {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .progress-values { display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: #64748b; }
    .progress-values strong { color: #0f172a; }
    .percent { font-size: 18px; font-weight: 700; color: #0f172a; }

    .progress-bar {
      height: 8px;
      background: #f1f5f9;
      border-radius: 4px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: #3b82f6;
      border-radius: 4px;
      transition: width 0.5s ease;
    }
    .progress-fill.exceeded { background: #22c55e; }
    .progress-fill.near-complete { background: #f59e0b; }

    .target-status {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 10px;
      flex-wrap: wrap;
      gap: 4px;
    }
    .status-badge {
      padding: 2px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }
    .status-badge.achieved { background: #dcfce7; color: #22c55e; }
    .status-badge.in-progress { background: #dbeafe; color: #3b82f6; }
    .status-badge.not-started { background: #f1f5f9; color: #64748b; }
    .status-badge.failed { background: #fee2e2; color: #ef4444; }
    .target-date { font-size: 12px; color: #94a3b8; }
    .target-description { font-size: 13px; color: #64748b; margin-top: 8px; padding: 8px 12px; background: #f8fafc; border-radius: 6px; }

    @media (max-width: 768px) {
      .form-grid { grid-template-columns: 1fr; }
      .full-width { grid-column: span 1; }
      mat-card-actions { flex-direction: column; }
      mat-card-actions button { width: 100%; }
      .target-header { flex-direction: column; align-items: stretch; gap: 12px; }
      .header-actions { flex-direction: column; }
      .header-actions button { width: 100%; }
      .target-grid { grid-template-columns: 1fr; }
      .progress-values { font-size: 12px; }
      .percent { font-size: 16px; }
    }
  `]
})
export class TargetManagementComponent implements OnInit {
  targets: TargetDto[] = [];
  loading = false;
  showAddForm = false;
  Math = Math;

  newTarget = {
    targetName: '',
    description: '',
    targetValue: 0,
    period: 'Monthly',
    category: 'Sales',
    priority: 'Medium',
    targetDate: ''
  };

  constructor(
    private reportService: ReportService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.loadTargets();
  }

  loadTargets(): void {
    this.loading = true;
    this.reportService.getTargets().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.targets = res.data;
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load targets.');
      }
    });
  }

  canCreateTarget(): boolean {
    return !!(
      this.newTarget.targetName &&
      this.newTarget.targetValue > 0 &&
      this.newTarget.targetDate
    );
  }

  // ✅ Fixed createTarget method
  createTarget(): void {
    if (!this.canCreateTarget()) {
      this.toast.warning('Please fill all required fields.');
      return;
    }

    // ✅ Create payload without assigneeId
    const payload: CreateTargetDto = {
      targetName: this.newTarget.targetName,
      description: this.newTarget.description || 'No description',
      targetValue: this.newTarget.targetValue,
      period: this.newTarget.period,
      category: this.newTarget.category,
      priority: this.newTarget.priority || 'Medium',
      targetDate: this.newTarget.targetDate
      // ✅ assigneeId excluded (optional)
    };

    this.loading = true;
    this.reportService.createTarget(payload).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.toast.success('Target created successfully!');
          this.showAddForm = false;
          this.loadTargets();
          this.resetForm();
        } else {
          this.toast.error(res.message || 'Failed to create target.');
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Create target error:', err);
        this.toast.error('Failed to create target. Please try again.');
      }
    });
  }

  resetForm(): void {
    this.newTarget = {
      targetName: '',
      description: '',
      targetValue: 0,
      period: 'Monthly',
      category: 'Sales',
      priority: 'Medium',
      targetDate: ''
    };
  }
}