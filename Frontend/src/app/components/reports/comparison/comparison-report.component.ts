// src/app/components/reports/comparison/comparison-report.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone } from '@angular/core';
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
import { Chart, registerables } from 'chart.js';
import { ReportService, ComparisonReportDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';

Chart.register(...registerables);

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
            <p class="header-subtitle">Compare revenue, profit, and category performance across periods</p>
          </div>
        </div>
        <div class="header-actions">
          <button mat-raised-button class="btn-pdf" (click)="exportPDF()" [disabled]="loading || !data">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button class="btn-excel" (click)="exportExcel()" [disabled]="loading || !data">
            <mat-icon>grid_on</mat-icon> Excel
          </button>
          <button mat-raised-button class="btn-csv" (click)="exportCSV()" [disabled]="loading || !data">
            <mat-icon>text_snippet</mat-icon> CSV
          </button>
          <button mat-raised-button class="btn-refresh" (click)="loadComparison()" [disabled]="loading || !isValid()">
            <mat-icon [class.spinning]="loading">refresh</mat-icon>
            {{ loading ? 'Comparing...' : 'Refresh' }}
          </button>
        </div>
      </div>

      <!-- Filters -->
      <mat-card class="filter-card">
        <mat-card-content>
          <div class="filter-grid">
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Compare Type</mat-label>
              <mat-select [(ngModel)]="compareType" (selectionChange)="onTypeChange()">
                <mat-option value="month">Month vs Month</mat-option>
                <mat-option value="week">Week vs Week</mat-option>
                <mat-option value="year">Year vs Year</mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Period 1 (Current / Newer)</mat-label>
              <mat-select [(ngModel)]="period1">
                <mat-option *ngFor="let option of periodOptions" [value]="option.value">
                  {{ option.label }}
                  <span class="option-desc">· {{ option.description }}</span>
                </mat-option>
              </mat-select>
            </mat-form-field>

            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Period 2 (Baseline / Older)</mat-label>
              <mat-select [(ngModel)]="period2">
                <mat-option *ngFor="let option of periodOptions" [value]="option.value">
                  {{ option.label }}
                  <span class="option-desc">· {{ option.description }}</span>
                </mat-option>
              </mat-select>
            </mat-form-field>

            <button mat-raised-button color="primary" class="compare-btn" (click)="loadComparison()" [disabled]="loading || !isValid()">
              <mat-icon>compare_arrows</mat-icon>
              Compare Now
            </button>
          </div>

          <div class="selection-preview" *ngIf="isValid()">
            <span class="preview-label">Comparing:</span>
            <span class="preview-value">
              <strong>{{ getPeriodLabel(period1) }}</strong>
              <mat-icon>arrow_forward</mat-icon>
              <strong>{{ getPeriodLabel(period2) }}</strong>
            </span>
          </div>

          <div class="filter-hint" *ngIf="!isValid()">
            <mat-icon>warning</mat-icon>
            <span>Please select two different periods for comparison.</span>
          </div>
        </mat-card-content>
      </mat-card>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="44"></mat-spinner>
        <p>Analyzing period comparison...</p>
      </div>

      <!-- Data -->
      <div *ngIf="!loading && data">
        <!-- Hero VS Summary Card -->
        <mat-card class="summary-card">
          <mat-card-content>
            <div class="comparison-summary">
              <div class="period-box period-1">
                <span class="period-badge">Period 1</span>
                <span class="period-label">{{ data.period1Label }}</span>
                <span class="period-value">৳{{ data.period1Value | number:'1.2-2' }}</span>
                <span class="period-sub">Total Sales</span>
              </div>

              <div class="vs-section">
                <div class="vs-circle">VS</div>
                <span class="growth" [class.positive]="data.isPositive" [class.negative]="!data.isPositive">
                  {{ data.growthPercent > 0 ? '+' : '' }}{{ data.growthPercent }}%
                </span>
                <span class="trend-label">
                  <mat-icon [class.positive]="data.isPositive" [class.negative]="!data.isPositive">
                    {{ data.isPositive ? 'trending_up' : 'trending_down' }}
                  </mat-icon>
                  {{ data.trend }}
                </span>
                <span class="difference">
                  Diff: {{ data.difference >= 0 ? '+' : '-' }}৳{{ (data.difference < 0 ? -data.difference : data.difference) | number:'1.2-2' }}
                </span>
              </div>

              <div class="period-box period-2">
                <span class="period-badge">Period 2</span>
                <span class="period-label">{{ data.period2Label }}</span>
                <span class="period-value">৳{{ data.period2Value | number:'1.2-2' }}</span>
                <span class="period-sub">Total Sales</span>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Key Metrics Comparison -->
        <mat-card class="metrics-card">
          <mat-card-header>
            <mat-card-title><mat-icon>insights</mat-icon> Key Metrics Breakdown</mat-card-title>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="metrics-grid">
              <div class="metric-item" *ngFor="let summary of data.summaries">
                <div class="metric-icon">{{ summary.icon }}</div>
                <div class="metric-content">
                  <span class="metric-name">{{ summary.metric }}</span>
                  <div class="metric-values">
                    <span class="metric-p1">P1: {{ summary.metric === 'Total Orders' ? (summary.period1Value | number:'1.0-0') : ('৳' + (summary.period1Value | number:'1.0-0')) }}</span>
                    <span class="metric-p2">P2: {{ summary.metric === 'Total Orders' ? (summary.period2Value | number:'1.0-0') : ('৳' + (summary.period2Value | number:'1.0-0')) }}</span>
                  </div>
                  <div class="metric-foot">
                    <span class="metric-change"
                          [class.positive]="summary.status === 'Better'"
                          [class.negative]="summary.status === 'Worse'">
                      {{ summary.growthPercent > 0 ? '+' : '' }}{{ summary.growthPercent }}%
                    </span>
                    <span class="status-pill" [class.better]="summary.status === 'Better'" [class.worse]="summary.status === 'Worse'">
                      {{ summary.status }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Visual Chart -->
        <mat-card class="chart-card" *ngIf="data.details && data.details.length > 0">
          <mat-card-header>
            <mat-card-title><mat-icon>bar_chart</mat-icon> Category Performance Chart</mat-card-title>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="chart-container">
              <canvas #comparisonChartCanvas></canvas>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Detailed Category Comparison -->
        <mat-card class="details-card">
          <mat-card-header>
            <mat-card-title><mat-icon>category</mat-icon> Detailed Category Comparison</mat-card-title>
            <mat-card-subtitle>{{ data.details.length }} categories compared</mat-card-subtitle>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="details-list" *ngIf="data.details && data.details.length > 0">
              <div class="detail-header">
                <span>Category</span>
                <span>{{ data.period1Label }}</span>
                <span>{{ data.period2Label }}</span>
                <span>Variance</span>
                <span>Status</span>
              </div>
              <div class="detail-item" *ngFor="let detail of data.details">
                <span class="col-category">{{ detail.itemName }}</span>
                <span class="col-period1">৳{{ detail.period1Value | number:'1.2-2' }}</span>
                <span class="col-period2">৳{{ detail.period2Value | number:'1.2-2' }}</span>
                <span class="col-change" [class.positive]="detail.isPositive" [class.negative]="!detail.isPositive">
                  {{ detail.growthPercent > 0 ? '+' : '' }}{{ detail.growthPercent }}%
                </span>
                <span class="col-status">
                  <span class="status-badge" [class.positive]="detail.isPositive" [class.negative]="!detail.isPositive">
                    {{ detail.isPositive ? '↑ Better' : '↓ Lower' }}
                  </span>
                </span>
              </div>
            </div>
            <div class="details-footer" *ngIf="!data.details || data.details.length === 0">
              <mat-icon>inventory_2</mat-icon>
              <p>No category sales recorded in the selected periods.</p>
            </div>
          </mat-card-content>
        </mat-card>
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
      display: flex; justify-content: space-between; align-items: center;
      background: white; padding: 20px 24px; border-radius: 16px;
      margin-bottom: 20px; border: 1px solid #e2e8f0;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      flex-wrap: wrap; gap: 14px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #312e81, #4f46e5);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 18px rgba(79, 70, 229, 0.25);
    }
    .header-icon mat-icon { color: white; font-size: 28px; width: 28px; height: 28px; }
    .header-left h2 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .header-subtitle { margin: 4px 0 0; font-size: 13px; color: #64748b; }

    .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .header-actions button { border-radius: 10px !important; font-weight: 600 !important; }
    .btn-pdf { background: #dc2626 !important; color: white !important; }
    .btn-excel { background: #16a34a !important; color: white !important; }
    .btn-csv { background: #2563eb !important; color: white !important; }
    .btn-refresh { background: #1e293b !important; color: white !important; }
    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    .filter-card, .summary-card, .metrics-card, .chart-card, .details-card {
      border-radius: 16px !important;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03) !important;
    }

    mat-card-title {
      display: flex !important; align-items: center; gap: 8px;
      font-size: 16px !important; font-weight: 700 !important;
    }
    mat-card-title mat-icon { color: #4f46e5; }

    .filter-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr auto;
      gap: 14px;
      align-items: center;
    }
    .filter-field { width: 100%; }
    ::ng-deep .filter-grid .mat-mdc-form-field-subscript-wrapper { display: none; }
    .compare-btn { height: 50px !important; border-radius: 10px !important; padding: 0 22px !important; font-weight: 600 !important; }
    .option-desc { font-size: 11px; color: #94a3b8; }

    .selection-preview {
      margin-top: 14px; padding: 10px 16px; background: #eef2ff; border-radius: 10px;
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    }
    .preview-label { font-size: 12px; font-weight: 600; color: #64748b; }
    .preview-value { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #312e81; }
    .preview-value mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .filter-hint {
      margin-top: 12px; padding: 10px 14px; background: #fef2f2; border-radius: 10px;
      display: flex; align-items: center; gap: 8px; color: #dc2626; font-size: 13px;
    }

    .loading-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 72px 20px; background: white; border-radius: 16px; border: 1px solid #e2e8f0;
    }
    .loading-state p { margin-top: 14px; color: #64748b; font-weight: 500; }

    .comparison-summary {
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      gap: 20px;
      padding: 8px 0;
    }
    .period-box {
      padding: 22px; border-radius: 14px; background: #f8fafc; text-align: center;
      display: flex; flex-direction: column; gap: 6px;
    }
    .period-box.period-1 { border-left: 5px solid #4f46e5; }
    .period-box.period-2 { border-right: 5px solid #f59e0b; }
    .period-badge {
      align-self: center; padding: 3px 12px; border-radius: 999px;
      font-size: 11px; font-weight: 700; color: white;
    }
    .period-1 .period-badge { background: #4f46e5; }
    .period-2 .period-badge { background: #f59e0b; }
    .period-label { font-size: 14px; font-weight: 600; color: #475569; }
    .period-value { font-size: 30px; font-weight: 800; color: #0f172a; font-variant-numeric: tabular-nums; }
    .period-sub { font-size: 12px; color: #94a3b8; }

    .vs-section { text-align: center; min-width: 150px; display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .vs-circle {
      width: 48px; height: 48px; border-radius: 50%; background: #eef2ff; color: #312e81;
      display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 14px;
    }
    .growth { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; }
    .growth.positive { color: #10b981; }
    .growth.negative { color: #ef4444; }
    .trend-label { display: flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: #475569; }
    .trend-label mat-icon.positive { color: #10b981; }
    .trend-label mat-icon.negative { color: #ef4444; }
    .difference { font-size: 12px; color: #64748b; font-weight: 500; }

    .metrics-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; padding-top: 14px;
    }
    .metric-item {
      display: flex; align-items: center; gap: 12px; padding: 14px 16px;
      background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;
    }
    .metric-icon { font-size: 26px; }
    .metric-content { flex: 1; display: flex; flex-direction: column; gap: 4px; }
    .metric-name { font-weight: 700; font-size: 13px; color: #0f172a; }
    .metric-values { display: flex; gap: 12px; font-size: 12px; color: #64748b; font-variant-numeric: tabular-nums; }
    .metric-p1 { color: #4f46e5; font-weight: 600; }
    .metric-p2 { color: #d97706; font-weight: 600; }
    .metric-foot { display: flex; align-items: center; gap: 8px; }
    .metric-change { font-size: 13px; font-weight: 700; color: #64748b; }
    .metric-change.positive { color: #10b981; }
    .metric-change.negative { color: #ef4444; }
    .status-pill {
      padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700;
      background: #e2e8f0; color: #475569;
    }
    .status-pill.better { background: #dcfce7; color: #15803d; }
    .status-pill.worse { background: #fee2e2; color: #b91c1c; }

    .chart-container { height: 280px; padding-top: 14px; position: relative; }

    .details-list { display: flex; flex-direction: column; gap: 4px; padding-top: 14px; }
    .detail-header, .detail-item {
      display: grid; grid-template-columns: 2fr 1.2fr 1.2fr 1fr 1fr;
      gap: 12px; padding: 11px 14px; align-items: center;
    }
    .detail-header {
      background: #f8fafc; border-radius: 10px; font-weight: 700; font-size: 11px;
      color: #475569; text-transform: uppercase; letter-spacing: 0.4px;
    }
    .detail-item { border-bottom: 1px solid #f1f5f9; font-size: 13px; font-variant-numeric: tabular-nums; }
    .detail-item:hover { background: #f8fafc; }
    .col-category { font-weight: 600; color: #0f172a; }
    .col-period1 { color: #4f46e5; font-weight: 600; }
    .col-period2 { color: #d97706; font-weight: 600; }
    .col-change.positive { color: #10b981; font-weight: 700; }
    .col-change.negative { color: #ef4444; font-weight: 700; }
    .status-badge { padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .status-badge.positive { background: #dcfce7; color: #15803d; }
    .status-badge.negative { background: #fee2e2; color: #b91c1c; }

    .details-footer { text-align: center; padding: 32px 16px; color: #94a3b8; }
    .details-footer mat-icon { font-size: 40px; width: 40px; height: 40px; color: #cbd5e1; }

    /* Dark Mode */
    :host-context(.dark-mode) .comparison-container { background: #0f172a; }
    :host-context(.dark-mode) .comparison-header,
    :host-context(.dark-mode) .filter-card,
    :host-context(.dark-mode) .summary-card,
    :host-context(.dark-mode) .metrics-card,
    :host-context(.dark-mode) .chart-card,
    :host-context(.dark-mode) .details-card,
    :host-context(.dark-mode) .loading-state { background: #1e293b !important; border-color: #334155 !important; color: #f8fafc; }
    :host-context(.dark-mode) .header-left h2,
    :host-context(.dark-mode) .period-value,
    :host-context(.dark-mode) .metric-name,
    :host-context(.dark-mode) .col-category { color: #f8fafc; }
    :host-context(.dark-mode) .period-box,
    :host-context(.dark-mode) .metric-item,
    :host-context(.dark-mode) .detail-header { background: #0f172a; border-color: #334155; }
    :host-context(.dark-mode) .detail-item:hover { background: #263348; }

    @media (max-width: 960px) {
      .filter-grid { grid-template-columns: 1fr 1fr; }
      .compare-btn { grid-column: span 2; }
      .metrics-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 720px) {
      .comparison-container { padding: 14px; }
      .filter-grid { grid-template-columns: 1fr; }
      .compare-btn { grid-column: span 1; }
      .comparison-summary { grid-template-columns: 1fr; }
      .metrics-grid { grid-template-columns: 1fr; }
      .detail-header { display: none; }
      .detail-item { grid-template-columns: 1fr 1fr; gap: 6px; }
    }
  `]
})
export class ComparisonReportComponent implements OnInit, OnDestroy {
  @ViewChild('comparisonChartCanvas') comparisonChartCanvas?: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  data: ComparisonReportDto | null = null;
  loading = false;
  compareType: string = 'month';
  period1: number = 0;
  period2: number = 1;
  periodOptions: PeriodOption[] = [];

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.updatePeriodOptions();
    this.loadComparison();
  }

  ngOnDestroy(): void {
    this.ngZone.runOutsideAngular(() => this.chart?.destroy());
  }

  onTypeChange(): void {
    this.updatePeriodOptions();
    if (this.isValid()) {
      this.loadComparison();
    }
  }

  updatePeriodOptions(): void {
    const type = this.compareType;
    const labels: Record<string, string> = { month: 'Month', week: 'Week', year: 'Year' };
    const unit = labels[type] || 'Month';

    this.periodOptions = [
      { value: 0, label: `This ${unit}`, description: 'Current ongoing period' },
      { value: 1, label: `Last ${unit}`, description: '1 period ago' },
      { value: 2, label: `2 ${unit}s Ago`, description: 'Previous baseline' },
      { value: 3, label: `3 ${unit}s Ago`, description: 'Older period' },
      { value: 4, label: `4 ${unit}s Ago`, description: 'Historical' },
      { value: 5, label: `5 ${unit}s Ago`, description: 'Oldest' }
    ];
  }

  getPeriodLabel(value: number): string {
    return this.periodOptions.find(p => p.value === value)?.label || `Period ${value}`;
  }

  isValid(): boolean {
    return this.period1 !== this.period2 && this.period1 >= 0 && this.period2 >= 0;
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
        if (res.success && res.data) {
          this.data = res.data;
          setTimeout(() => this.renderChart(), 60);
        } else {
          this.toast.error(res.message || 'Failed to load comparison.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load comparison.');
      }
    });
  }

  private renderChart(): void {
    const canvas = this.comparisonChartCanvas?.nativeElement;
    if (!canvas || !this.data || !this.data.details || this.data.details.length === 0) return;

    const topDetails = this.data.details.slice(0, 8);
    const p1Label = this.data.period1Label;
    const p2Label = this.data.period2Label;

    this.ngZone.runOutsideAngular(() => {
      this.chart?.destroy();
      this.chart = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: topDetails.map(d => d.itemName),
          datasets: [
            {
              label: p1Label,
              data: topDetails.map(d => d.period1Value),
              backgroundColor: '#4f46e5',
              borderRadius: 6
            },
            {
              label: p2Label,
              data: topDetails.map(d => d.period2Value),
              backgroundColor: '#f59e0b',
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 250 },
          plugins: {
            legend: { position: 'top' }
          },
          scales: {
            y: { beginAtZero: true }
          }
        }
      });
    });
  }

  private getExportRows(): any[] {
    if (!this.data) return [];
    const rows = (this.data.summaries || []).map(s => ({
      item: s.metric,
      period1: s.period1Value,
      period2: s.period2Value,
      growth: `${s.growthPercent}%`,
      status: s.status
    }));
    (this.data.details || []).forEach(d => {
      rows.push({
        item: `Category: ${d.itemName}`,
        period1: d.period1Value,
        period2: d.period2Value,
        growth: `${d.growthPercent}%`,
        status: d.isPositive ? 'Better' : 'Lower'
      });
    });
    return rows;
  }

  private getExportColumns(): ExportColumn[] {
    return [
      { key: 'item', label: 'Metric / Category' },
      { key: 'period1', label: this.data?.period1Label || 'Period 1' },
      { key: 'period2', label: this.data?.period2Label || 'Period 2' },
      { key: 'growth', label: 'Change' },
      { key: 'status', label: 'Status' }
    ];
  }

  async exportPDF(): Promise<void> {
    if (!this.data) return;
    await this.exportService.exportToPdf(
      this.getExportRows(),
      this.getExportColumns(),
      `Comparison Report (${this.data.period1Label} vs ${this.data.period2Label})`,
      'Comparison_Report'
    );
  }

  async exportExcel(): Promise<void> {
    if (!this.data) return;
    await this.exportService.exportToExcel(this.getExportRows(), this.getExportColumns(), 'Comparison_Report');
  }

  exportCSV(): void {
    if (!this.data) return;
    this.exportService.exportToCsv(this.getExportRows(), this.getExportColumns(), 'Comparison_Report');
  }
}
