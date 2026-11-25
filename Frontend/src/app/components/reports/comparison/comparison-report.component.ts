// src/app/components/reports/comparison/comparison-report.component.ts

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
import { ReportService, ComparisonReportDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';

interface PeriodOption {
  value: number;
  label: string;
  description: string;
}

@Component({
  selector: 'app-comparison-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatDividerModule, MatTooltipModule
  ],
  template: `
    <div class="comparison-container">
      <!-- Header -->
      <div class="comparison-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>compare_arrows</mat-icon>
          </div>
          <div>
            <h2>Comparison Report</h2>
            <p class="header-subtitle">Compare performance across different periods</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-stroked-button (click)="loadComparison()" [disabled]="loading">
            <mat-icon>refresh</mat-icon> Refresh
          </button>
        </div>
      </div>

      <!-- Filters -->
      <mat-card class="filter-card">
        <mat-card-content>
          <div class="filter-grid">
            <!-- Compare Type -->
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>📅 Compare Type</mat-label>
              <mat-select [(ngModel)]="compareType" (selectionChange)="updatePeriodOptions()">
                <mat-option value="month">📆 Month vs Month</mat-option>
                <mat-option value="week">📅 Week vs Week</mat-option>
                <mat-option value="year">📊 Year vs Year</mat-option>
              </mat-select>
              <mat-hint>Choose what you want to compare</mat-hint>
            </mat-form-field>

            <!-- Period 1 -->
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>📌 Period 1 (Newer)</mat-label>
              <mat-select [(ngModel)]="period1">
                <mat-option *ngFor="let option of periodOptions" [value]="option.value">
                  {{ option.label }}
                  <span class="option-desc">- {{ option.description }}</span>
                </mat-option>
              </mat-select>
              <mat-hint>Select the first period to compare</mat-hint>
            </mat-form-field>

            <!-- Period 2 -->
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>📌 Period 2 (Older)</mat-label>
              <mat-select [(ngModel)]="period2">
                <mat-option *ngFor="let option of periodOptions" [value]="option.value">
                  {{ option.label }}
                  <span class="option-desc">- {{ option.description }}</span>
                </mat-option>
              </mat-select>
              <mat-hint>Select the second period to compare</mat-hint>
            </mat-form-field>

            <button mat-raised-button color="primary" (click)="loadComparison()" [disabled]="loading || !isValid()">
              <mat-icon>compare_arrows</mat-icon>
              {{ loading ? 'Comparing...' : 'Compare Now' }}
            </button>
          </div>

          <!-- Selection Preview -->
          <div class="selection-preview" *ngIf="isValid()">
            <div class="preview-box">
              <span class="preview-label">📊 Comparing:</span>
              <span class="preview-value">
                <strong>{{ getPeriodLabel(period1) }}</strong>
                <mat-icon>arrow_forward</mat-icon>
                <strong>{{ getPeriodLabel(period2) }}</strong>
              </span>
              <span class="preview-hint">({{ compareType === 'month' ? 'Month' : compareType === 'week' ? 'Week' : 'Year' }} comparison)</span>
            </div>
          </div>

          <!-- Error Message -->
          <div class="filter-hint" *ngIf="!isValid() && period1 === period2">
            <mat-icon>warning</mat-icon>
            <span>⚠️ Please select two different periods for comparison</span>
          </div>
        </mat-card-content>
      </mat-card>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Comparing data...</p>
      </div>

      <!-- Data -->
      <div *ngIf="!loading && data">
        <!-- Summary Card -->
        <mat-card class="summary-card">
          <mat-card-header>
            <mat-card-title>📊 Comparison Summary</mat-card-title>
            <mat-card-subtitle>
              {{ data.period1Label }} vs {{ data.period2Label }}
            </mat-card-subtitle>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="comparison-summary">
              <div class="period-box period-1">
                <div class="period-header">
                  <span class="period-badge">📌 Period 1</span>
                  <span class="period-label">{{ data.period1Label }}</span>
                </div>
                <span class="period-value">৳{{ data.period1Value | number:'1.0-0' }}</span>
                <span class="period-sub">Total Sales</span>
              </div>

              <div class="vs-section">
                <div class="vs-circle">
                  <span class="vs-text">VS</span>
                </div>
                <div class="growth-container">
                  <span class="growth" [class.positive]="data.isPositive" [class.negative]="!data.isPositive">
                    {{ data.growthPercent > 0 ? '+' : '' }}{{ data.growthPercent }}%
                  </span>
                  <span class="trend-label">
                    <mat-icon [class.positive]="data.isPositive" [class.negative]="!data.isPositive">
                      {{ data.isPositive ? 'trending_up' : 'trending_down' }}
                    </mat-icon>
                    {{ data.trend }}
                  </span>
                  <span class="difference">Difference: ৳{{ data.difference | number:'1.0-0' }}</span>
                </div>
              </div>

              <div class="period-box period-2">
                <div class="period-header">
                  <span class="period-badge">📌 Period 2</span>
                  <span class="period-label">{{ data.period2Label }}</span>
                </div>
                <span class="period-value">৳{{ data.period2Value | number:'1.0-0' }}</span>
                <span class="period-sub">Total Sales</span>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Summary Metrics -->
        <mat-card class="metrics-card">
          <mat-card-header>
            <mat-card-title>📈 Key Metrics Comparison</mat-card-title>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="metrics-grid">
              <div class="metric-item" *ngFor="let summary of data.summaries">
                <div class="metric-icon">{{ summary.icon }}</div>
                <div class="metric-content">
                  <span class="metric-name">{{ summary.metric }}</span>
                  <div class="metric-values">
                    <span class="metric-period1">P1: {{ summary.period1Value | number:'1.0-0' }}</span>
                    <span class="metric-period2">P2: {{ summary.period2Value | number:'1.0-0' }}</span>
                  </div>
                  <span class="metric-change" [class.positive]="summary.status === 'Better'" 
                                           [class.negative]="summary.status === 'Worse'">
                    {{ summary.growthPercent > 0 ? '+' : '' }}{{ summary.growthPercent }}%
                    <span class="metric-status">{{ summary.status }}</span>
                  </span>
                </div>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Detailed Comparison -->
        <mat-card class="details-card">
          <mat-card-header>
            <mat-card-title>📋 Detailed Category Comparison</mat-card-title>
            <mat-card-subtitle>Category-wise performance breakdown</mat-card-subtitle>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="details-list">
              <div class="detail-header">
                <span class="col-category">Category</span>
                <span class="col-period1">Period 1</span>
                <span class="col-period2">Period 2</span>
                <span class="col-change">Change</span>
                <span class="col-status">Status</span>
              </div>
              <div class="detail-item" *ngFor="let detail of data.details">
                <span class="col-category">{{ detail.itemName }}</span>
                <span class="col-period1">৳{{ detail.period1Value | number:'1.0-0' }}</span>
                <span class="col-period2">৳{{ detail.period2Value | number:'1.0-0' }}</span>
                <span class="col-change" [class.positive]="detail.isPositive" [class.negative]="!detail.isPositive">
                  {{ detail.growthPercent > 0 ? '+' : '' }}{{ detail.growthPercent }}%
                </span>
                <span class="col-status">
                  <span class="status-badge" [class.positive]="detail.isPositive" [class.negative]="!detail.isPositive">
                    {{ detail.isPositive ? '↑ Better' : '↓ Worse' }}
                  </span>
                </span>
              </div>
            </div>
            <div class="details-footer" *ngIf="data.details.length === 0">
              <p>No category data available for comparison</p>
            </div>
          </mat-card-content>
        </mat-card>
      </div>

      <!-- Empty State -->
      <div *ngIf="!loading && !data" class="empty-state">
        <div class="empty-icon">
          <mat-icon>compare_arrows</mat-icon>
        </div>
        <h3>Ready to Compare!</h3>
        <p>Select two periods above and click "Compare Now" to see results</p>
      </div>
    </div>
  `,
  styles: [`
    .comparison-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .comparison-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 24px;
      border-radius: 12px;
      margin-bottom: 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
      border: 1px solid #e2e8f0;
      flex-wrap: wrap;
      gap: 16px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #1a237e, #283593);
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-icon mat-icon {
      color: white;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-left h2 {
      margin: 0;
      font-size: 24px;
      font-weight: 700;
      color: #0f172a;
    }

    .header-subtitle {
      margin: 4px 0 0;
      font-size: 14px;
      color: #64748b;
    }

    .header-actions {
      display: flex;
      gap: 12px;
    }

    .filter-card {
      border-radius: 12px;
      margin-bottom: 24px;
      border: 1px solid #e2e8f0;
    }

    .filter-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr 0.8fr;
      gap: 16px;
      align-items: center;
    }

    .filter-field {
      width: 100%;
    }

    .filter-field .mat-form-field-wrapper {
      padding-bottom: 0;
    }

    .filter-field .mat-form-field-outline {
      background: #f8fafc;
      border-radius: 8px;
    }

    .filter-field mat-hint {
      font-size: 11px;
      color: #94a3b8;
    }

    .option-desc {
      font-size: 11px;
      color: #94a3b8;
      margin-left: 4px;
    }

    .selection-preview {
      margin-top: 16px;
      padding: 12px 16px;
      background: #eef2ff;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }

    .preview-label {
      font-size: 13px;
      color: #64748b;
    }

    .preview-value {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: #0f172a;
    }

    .preview-value strong {
      color: #1a237e;
    }

    .preview-value mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: #64748b;
    }

    .preview-hint {
      font-size: 12px;
      color: #94a3b8;
    }

    .filter-hint {
      margin-top: 12px;
      padding: 8px 12px;
      background: #fef2f2;
      border-radius: 8px;
      display: flex;
      align-items: center;
      gap: 8px;
      color: #dc2626;
      font-size: 13px;
    }

    .filter-hint mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 80px 20px;
      background: white;
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .loading-state p {
      margin-top: 16px;
      color: #64748b;
      font-weight: 500;
    }

    .summary-card {
      border-radius: 12px;
      margin-bottom: 24px;
      border: 1px solid #e2e8f0;
    }

    .comparison-summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 20px 0;
      gap: 20px;
    }

    .period-box {
      flex: 1;
      text-align: center;
      padding: 16px;
      border-radius: 12px;
      background: #f8fafc;
    }

    .period-box.period-1 {
      border-left: 4px solid #3b82f6;
    }

    .period-box.period-2 {
      border-right: 4px solid #f59e0b;
    }

    .period-header {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 8px;
    }

    .period-badge {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
    }

    .period-1 .period-badge {
      background: #3b82f6;
    }

    .period-2 .period-badge {
      background: #f59e0b;
    }

    .period-label {
      font-size: 13px;
      color: #64748b;
    }

    .period-value {
      font-size: 32px;
      font-weight: 700;
      color: #0f172a;
      display: block;
    }

    .period-sub {
      font-size: 13px;
      color: #94a3b8;
    }

    .vs-section {
      text-align: center;
      padding: 0 16px;
      min-width: 120px;
    }

    .vs-circle {
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #eef2ff;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 8px;
    }

    .vs-text {
      font-weight: 700;
      font-size: 14px;
      color: #1a237e;
    }

    .growth {
      font-size: 24px;
      font-weight: 700;
      display: block;
    }

    .growth.positive {
      color: #22c55e;
    }

    .growth.negative {
      color: #ef4444;
    }

    .trend-label {
      font-size: 14px;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
    }

    .trend-label mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .trend-label mat-icon.positive {
      color: #22c55e;
    }

    .trend-label mat-icon.negative {
      color: #ef4444;
    }

    .difference {
      font-size: 13px;
      color: #94a3b8;
    }

    .metrics-card {
      border-radius: 12px;
      margin-bottom: 24px;
      border: 1px solid #e2e8f0;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      padding: 8px 0;
    }

    .metric-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      background: #f8fafc;
      border-radius: 8px;
    }

    .metric-icon {
      font-size: 28px;
    }

    .metric-content {
      flex: 1;
    }

    .metric-name {
      display: block;
      font-weight: 500;
      color: #0f172a;
      font-size: 14px;
    }

    .metric-values {
      display: flex;
      gap: 12px;
      font-size: 12px;
      color: #64748b;
    }

    .metric-change {
      font-size: 14px;
      font-weight: 600;
    }

    .metric-change.positive {
      color: #22c55e;
    }

    .metric-change.negative {
      color: #ef4444;
    }

    .metric-status {
      font-size: 11px;
      font-weight: 400;
      color: #64748b;
      margin-left: 4px;
    }

    .details-card {
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }

    .details-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .detail-header {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr 1fr;
      gap: 12px;
      padding: 10px 12px;
      background: #f8fafc;
      border-radius: 8px;
      font-weight: 600;
      font-size: 12px;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .detail-item {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr 1fr;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 8px;
      transition: background 0.2s ease;
    }

    .detail-item:hover {
      background: #f8fafc;
    }

    .col-category {
      font-weight: 500;
      color: #0f172a;
    }

    .col-period1 {
      color: #3b82f6;
    }

    .col-period2 {
      color: #f59e0b;
    }

    .col-change {
      font-weight: 600;
    }

    .col-change.positive {
      color: #22c55e;
    }

    .col-change.negative {
      color: #ef4444;
    }

    .status-badge {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
    }

    .status-badge.positive {
      background: #dcfce7;
      color: #22c55e;
    }

    .status-badge.negative {
      background: #fee2e2;
      color: #ef4444;
    }

    .details-footer {
      text-align: center;
      padding: 20px;
      color: #94a3b8;
    }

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

    .empty-icon mat-icon {
      font-size: 64px;
      width: 64px;
      height: 64px;
      color: #cbd5e1;
    }

    .empty-state h3 {
      font-size: 20px;
      color: #0f172a;
      margin: 16px 0 8px;
    }

    .empty-state p {
      font-size: 14px;
      color: #64748b;
      margin: 0 0 20px;
    }

    @media (max-width: 992px) {
      .filter-grid {
        grid-template-columns: 1fr 1fr;
      }
      .filter-grid button {
        grid-column: span 2;
      }
      .metrics-grid {
        grid-template-columns: 1fr 1fr;
      }
    }

    @media (max-width: 768px) {
      .comparison-container {
        padding: 16px;
      }
      .comparison-header {
        flex-direction: column;
        align-items: stretch;
      }
      .filter-grid {
        grid-template-columns: 1fr;
      }
      .filter-grid button {
        grid-column: span 1;
      }
      .comparison-summary {
        flex-direction: column;
        gap: 16px;
      }
      .vs-section {
        padding: 8px 0;
      }
      .metrics-grid {
        grid-template-columns: 1fr;
      }
      .detail-header {
        display: none;
      }
      .detail-item {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 12px;
        padding: 12px;
        border-bottom: 1px solid #f1f5f9;
      }
      .detail-item .col-category {
        width: 100%;
        font-weight: 600;
      }
      .detail-item .col-period1::before {
        content: "P1: ";
        font-weight: 400;
        color: #94a3b8;
      }
      .detail-item .col-period2::before {
        content: "P2: ";
        font-weight: 400;
        color: #94a3b8;
      }
      .detail-item .col-change::before {
        content: "Change: ";
        font-weight: 400;
        color: #94a3b8;
      }
      .detail-item .col-status {
        width: 100%;
      }
      .selection-preview {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    @media (max-width: 480px) {
      .comparison-container {
        padding: 12px;
      }
      .period-value {
        font-size: 24px;
      }
      .growth {
        font-size: 20px;
      }
    }
  `]
})
export class ComparisonReportComponent implements OnInit {
  data: ComparisonReportDto | null = null;
  loading = false;
  compareType: string = 'month';
  period1: number = 1;
  period2: number = 2;

  // ✅ User-Friendly Period Options
  periodOptions: PeriodOption[] = [];

  constructor(
    private reportService: ReportService,
    private toast: ToastService
  ) {}

  ngOnInit(): void {
    this.updatePeriodOptions();
    this.loadComparison();
  }

  // ✅ Update period options based on comparison type
  updatePeriodOptions(): void {
    const type = this.compareType;
    const labels: Record<string, string> = {
      month: 'Month',
      week: 'Week',
      year: 'Year'
    };

    this.periodOptions = [
      { value: 1, label: `Last ${labels[type]}`, description: `(Most recent)` },
      { value: 2, label: `2 ${labels[type]}s Ago`, description: `(Previous)` },
      { value: 3, label: `3 ${labels[type]}s Ago`, description: `(Older)` },
      { value: 4, label: `4 ${labels[type]}s Ago`, description: `(Even older)` },
      { value: 5, label: `5 ${labels[type]}s Ago`, description: `(Oldest)` }
    ];

    // Reset if values are out of range
    if (this.period1 > 5) this.period1 = 1;
    if (this.period2 > 5) this.period2 = 2;
  }

  // ✅ Get period label for display
  getPeriodLabel(value: number): string {
    const option = this.periodOptions.find(p => p.value === value);
    return option ? option.label : `Period ${value}`;
  }

  // ✅ Check if selection is valid
  isValid(): boolean {
    return this.period1 !== this.period2 && this.period1 > 0 && this.period2 > 0;
  }

  loadComparison(): void {
    if (!this.isValid()) {
      this.toast.warning('Please select two different periods for comparison.');
      return;
    }

    this.loading = true;
    this.reportService.getComparison(this.compareType, this.period1, this.period2).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.data = res.data;
          this.toast.success('Comparison loaded successfully!');
        } else {
          this.toast.error(res.message || 'Failed to load comparison.');
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Comparison error:', err);
        this.toast.error('Failed to load comparison. Please try again.');
      }
    });
  }
}