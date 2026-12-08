// src/app/components/reports/kpi-dashboard/kpi-dashboard.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { ReportService, KpiDashboardDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';

@Component({
  selector: 'app-kpi-dashboard',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatDividerModule,
    MatTooltipModule, MatChipsModule
  ],
  template: `
    <div class="kpi-container">
      <!-- Header -->
      <header class="kpi-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>dashboard</mat-icon>
          </div>
          <div>
            <h1>KPI Dashboard</h1>
            <p class="header-subtitle">Key Performance Indicators at a glance</p>
          </div>
        </div>
        <div class="header-right">
          <div class="update-time" *ngIf="data">
            <mat-icon>schedule</mat-icon>
            <span>Updated: {{ data.updatedAt || 'Just now' }}</span>
          </div>
          <button mat-stroked-button (click)="exportCSV()" [disabled]="!data || loading" matTooltip="Export as CSV">
            <mat-icon>text_snippet</mat-icon> CSV
          </button>
          <button mat-stroked-button (click)="exportExcel()" [disabled]="!data || loading" matTooltip="Export as Excel">
            <mat-icon>table_chart</mat-icon> Excel
          </button>
          <button mat-stroked-button (click)="exportPDF()" [disabled]="!data || loading" matTooltip="Export as PDF">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button color="primary" (click)="loadKpi()" [disabled]="loading" matTooltip="Refresh data">
            <mat-icon [class.spinning]="loading">refresh</mat-icon>
            {{ loading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>
      </header>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Loading KPI data...</p>
      </div>

      <!-- Content -->
      <div *ngIf="!loading && data">
        <!-- Row 1: Sales Performance -->
        <div class="kpi-row">
          <mat-card class="kpi-card sales-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>trending_up</mat-icon>
                Sales Performance
              </mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="kpi-grid">
                <div class="kpi-item">
                  <span class="kpi-label">Today's Sales</span>
                  <span class="kpi-value">৳{{ data.todaySales | number:'1.0-0' }}</span>
                  <div class="progress-container">
                    <div class="progress-bar">
                      <div class="progress-fill" [style.width]="data.todayAchievementPercent + '%'"
                           [class.exceeded]="data.todayAchievementPercent >= 100"></div>
                    </div>
                    <span class="progress-label">{{ data.todayAchievementPercent }}% of target</span>
                  </div>
                  <span class="kpi-status" [class.success]="data.todayStatus === '✅ On Track'"
                                         [class.warning]="data.todayStatus === '⚠️ Behind'">
                    {{ data.todayStatus }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Monthly Sales</span>
                  <span class="kpi-value">৳{{ data.monthSales | number:'1.0-0' }}</span>
                  <div class="progress-container">
                    <div class="progress-bar">
                      <div class="progress-fill" [style.width]="data.monthAchievementPercent + '%'"
                           [class.exceeded]="data.monthAchievementPercent >= 100"></div>
                    </div>
                    <span class="progress-label">{{ data.monthAchievementPercent }}% of target</span>
                  </div>
                  <span class="kpi-status" [class.success]="data.monthStatus === '✅ On Track'"
                                         [class.warning]="data.monthStatus === '⚠️ Behind'">
                    {{ data.monthStatus }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Yearly Sales</span>
                  <span class="kpi-value">৳{{ data.yearSales | number:'1.0-0' }}</span>
                  <div class="progress-container">
                    <div class="progress-bar">
                      <div class="progress-fill" [style.width]="data.yearAchievementPercent + '%'"
                           [class.exceeded]="data.yearAchievementPercent >= 100"></div>
                    </div>
                    <span class="progress-label">{{ data.yearAchievementPercent }}% of target</span>
                  </div>
                  <span class="kpi-status" [class.success]="data.yearStatus === '✅ On Track'"
                                         [class.warning]="data.yearStatus === '⚠️ Behind'">
                    {{ data.yearStatus }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Average Order Value</span>
                  <span class="kpi-value">৳{{ data.averageOrderValue | number:'1.0-0' }}</span>
                  <span class="kpi-trend positive" *ngIf="data.averageOrderValueGrowth > 0">
                    ↑ {{ data.averageOrderValueGrowth }}% growth
                  </span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 2: Financial & Customer KPIs -->
        <div class="kpi-row two-col">
          <mat-card class="kpi-card financial-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>account_balance</mat-icon>
                Financial KPIs
              </mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="kpi-grid two-col-grid">
                <div class="kpi-item">
                  <span class="kpi-label">Gross Profit Margin</span>
                  <span class="kpi-value">{{ data.grossProfitMargin }}%</span>
                  <span class="kpi-trend" [class.positive]="data.grossProfitMargin > 30"
                                       [class.negative]="data.grossProfitMargin < 20">
                    {{ data.grossProfitMargin > 30 ? 'Excellent' : data.grossProfitMargin > 20 ? 'Good' : 'Needs Improvement' }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Net Profit Margin</span>
                  <span class="kpi-value">{{ data.netProfitMargin }}%</span>
                  <span class="kpi-trend" [class.positive]="data.netProfitMargin > 15"
                                       [class.negative]="data.netProfitMargin < 10">
                    {{ data.netProfitMargin > 15 ? 'Healthy' : 'Needs Improvement' }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Operating Expense Ratio</span>
                  <span class="kpi-value">{{ data.operatingExpenseRatio }}%</span>
                  <span class="kpi-trend" [class.positive]="data.operatingExpenseRatio < 30"
                                       [class.negative]="data.operatingExpenseRatio > 40">
                    {{ data.operatingExpenseRatio < 30 ? 'Efficient' : 'High' }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Gross Profit</span>
                  <span class="kpi-value">৳{{ data.grossProfit | number:'1.0-0' }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="kpi-card customer-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>people</mat-icon>
                Customer KPIs
              </mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="kpi-grid two-col-grid">
                <div class="kpi-item">
                  <span class="kpi-label">Total Customers</span>
                  <span class="kpi-value">{{ data.totalCustomers | number }}</span>
                  <span class="kpi-trend positive">↑ {{ data.customerGrowthRate }}% growth</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">New This Month</span>
                  <span class="kpi-value">{{ data.newCustomersThisMonth | number }}</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Repeat Rate</span>
                  <span class="kpi-value">{{ data.repeatCustomerRate }}%</span>
                  <span class="kpi-trend" [class.positive]="data.repeatCustomerRate > 40"
                                       [class.negative]="data.repeatCustomerRate < 30">
                    {{ data.repeatCustomerRate > 40 ? 'Good Retention' : 'Needs Improvement' }}
                  </span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Satisfaction Score</span>
                  <span class="kpi-value">{{ data.customerSatisfactionScore }}/5</span>
                  <div class="stars">
                    <mat-icon *ngFor="let star of [1,2,3,4,5]" 
                              [class.filled]="star <= data.customerSatisfactionScore">
                      {{ star <= data.customerSatisfactionScore ? 'star' : 'star_border' }}
                    </mat-icon>
                  </div>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 3: Operational & Inventory KPIs -->
        <div class="kpi-row three-col">
          <mat-card class="kpi-card operational-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>settings</mat-icon>
                Operational KPIs
              </mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="kpi-grid">
                <div class="kpi-item">
                  <span class="kpi-label">Fulfillment Rate</span>
                  <span class="kpi-value">{{ data.orderFulfillmentRate }}%</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Accuracy Rate</span>
                  <span class="kpi-value">{{ data.orderAccuracyRate }}%</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Return Rate</span>
                  <span class="kpi-value">{{ data.returnRate }}%</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="kpi-card inventory-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>inventory</mat-icon>
                Inventory KPIs
              </mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="kpi-grid">
                <div class="kpi-item">
                  <span class="kpi-label">Stock Turnover</span>
                  <span class="kpi-value">{{ data.stockTurnoverRate }}</span>
                  <span class="kpi-sub">times per year</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Inventory Value</span>
                  <span class="kpi-value">৳{{ data.inventoryValue | number:'1.0-0' }}</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Out of Stock</span>
                  <span class="kpi-value danger">{{ data.outOfStockItems }}</span>
                  <span class="kpi-sub" *ngIf="data.outOfStockItems > 0">⚠️ Needs attention</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="kpi-card employee-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>groups</mat-icon>
                Employee KPIs
              </mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="kpi-grid">
                <div class="kpi-item">
                  <span class="kpi-label">Total Employees</span>
                  <span class="kpi-value">{{ data.totalEmployees }}</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Sales per Employee</span>
                  <span class="kpi-value">৳{{ data.salesPerEmployee | number:'1.0-0' }}</span>
                </div>
                <div class="kpi-item">
                  <span class="kpi-label">Profit per Employee</span>
                  <span class="kpi-value">৳{{ data.profitPerEmployee | number:'1.0-0' }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Alerts -->
        <mat-card class="alert-card" *ngIf="data.alerts && data.alerts.length > 0">
          <mat-card-header>
            <mat-card-title>
              <mat-icon>notifications_active</mat-icon>
              Alerts
              <span class="alert-count">{{ data.alerts.length }}</span>
            </mat-card-title>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="alert-item" *ngFor="let alert of data.alerts">
              <span class="alert-severity" [class]="alert.severity.toLowerCase()">
                {{ alert.severity }}
              </span>
              <span class="alert-message">{{ alert.message }}</span>
              <button mat-button color="primary" *ngIf="alert.actionLink">
                <mat-icon>open_in_new</mat-icon> View
              </button>
            </div>
          </mat-card-content>
        </mat-card>
      </div>

      <!-- Empty State -->
      <div *ngIf="!loading && !data" class="empty-state">
        <div class="empty-icon">
          <mat-icon>dashboard</mat-icon>
        </div>
        <h3>No KPI Data</h3>
        <p>Click Refresh to load KPI dashboard data</p>
        <button mat-raised-button color="primary" (click)="loadKpi()">
          <mat-icon>refresh</mat-icon> Load Data
        </button>
      </div>
    </div>
  `,
  styles: [`
    .kpi-container { padding: 24px; background: #f1f5f9; min-height: 100vh; font-family: 'Inter', sans-serif; }

    .kpi-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 28px;
      border-radius: 12px;
      margin-bottom: 24px;
      border: 1px solid #e2e8f0;
      flex-wrap: wrap;
      gap: 16px;
    }

    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      background: linear-gradient(135deg, #1a237e, #283593);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .header-icon mat-icon { color: white; font-size: 28px; width: 28px; height: 28px; }
    .header-left h1 { margin: 0; font-size: 24px; font-weight: 700; color: #0f172a; }
    .header-subtitle { margin: 4px 0 0; font-size: 14px; color: #64748b; }

    .header-right { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .update-time { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #94a3b8; }
    .update-time mat-icon { font-size: 18px; width: 18px; height: 18px; }
    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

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
    .loading-state p { margin-top: 16px; color: #64748b; font-weight: 500; }

    .kpi-row { margin-bottom: 24px; }
    .kpi-row.two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .kpi-row.three-col { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 24px; }

    .kpi-card { border-radius: 12px; border: 1px solid #e2e8f0; }
    .kpi-card mat-card-header { padding: 16px 20px 0; }
    .kpi-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 600; color: #0f172a; }
    .kpi-card mat-card-title mat-icon { font-size: 20px; width: 20px; height: 20px; color: #1a237e; }
    .kpi-card mat-card-content { padding: 16px 20px 20px; }

    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .kpi-grid.two-col-grid { grid-template-columns: repeat(2, 1fr); }

    .kpi-item { padding: 12px 16px; background: #f8fafc; border-radius: 8px; }
    .kpi-label { display: block; font-size: 12px; color: #94a3b8; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }
    .kpi-value { font-size: 22px; font-weight: 700; color: #0f172a; display: block; margin: 4px 0; }
    .kpi-sub { font-size: 12px; color: #94a3b8; }

    .progress-container { margin: 6px 0; }
    .progress-bar { height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
    .progress-fill { height: 100%; background: #3b82f6; border-radius: 3px; transition: width 0.5s ease; }
    .progress-fill.exceeded { background: #22c55e; }
    .progress-label { font-size: 11px; color: #94a3b8; }

    .kpi-status { font-size: 12px; font-weight: 600; padding: 2px 10px; border-radius: 12px; }
    .kpi-status.success { color: #22c55e; background: #dcfce7; }
    .kpi-status.warning { color: #f59e0b; background: #fef3c7; }

    .kpi-trend { font-size: 13px; font-weight: 600; }
    .kpi-trend.positive { color: #22c55e; }
    .kpi-trend.negative { color: #ef4444; }

    .stars { display: flex; gap: 2px; margin-top: 4px; }
    .stars mat-icon { font-size: 18px; width: 18px; height: 18px; color: #e2e8f0; }
    .stars mat-icon.filled { color: #f59e0b; }

    .danger { color: #ef4444; }

    .alert-card { border-radius: 12px; border: 1px solid #e2e8f0; margin-top: 24px; }
    .alert-card mat-card-title { display: flex; align-items: center; gap: 8px; }
    .alert-count {
      background: #ef4444;
      color: white;
      padding: 0 10px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
      margin-left: 8px;
    }
    .alert-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .alert-item:last-child { border-bottom: none; }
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
    .alert-message { flex: 1; font-size: 14px; color: #0f172a; }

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

    @media (max-width: 1200px) {
      .kpi-row.two-col { grid-template-columns: 1fr; }
      .kpi-row.three-col { grid-template-columns: 1fr 1fr; }
    }

    @media (max-width: 768px) {
      .kpi-container { padding: 16px; }
      .kpi-header { flex-direction: column; align-items: stretch; }
      .header-right { flex-direction: column; align-items: stretch; }
      .header-right button { width: 100%; }
      .kpi-grid { grid-template-columns: 1fr 1fr; }
      .kpi-grid.two-col-grid { grid-template-columns: 1fr; }
      .kpi-row.three-col { grid-template-columns: 1fr; }
    }

    @media (max-width: 480px) {
      .kpi-grid { grid-template-columns: 1fr; }
      .kpi-value { font-size: 18px; }
    }

    /* ─── Dark Mode ────────────────────────────────────────────── */
    :host-context(.dark-mode) .kpi-container {
      background: #0f172a;
      color: #e2e8f0;
    }
    :host-context(.dark-mode) .kpi-header,
    :host-context(.dark-mode) .kpi-card,
    :host-context(.dark-mode) .alert-card,
    :host-context(.dark-mode) .loading-state,
    :host-context(.dark-mode) .empty-state {
      background: #1e293b !important;
      border-color: #334155 !important;
      color: #f1f5f9 !important;
    }
    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .kpi-card mat-card-title,
    :host-context(.dark-mode) .kpi-value,
    :host-context(.dark-mode) .alert-message,
    :host-context(.dark-mode) .empty-state h3 {
      color: #f8fafc !important;
    }
    :host-context(.dark-mode) .kpi-card mat-card-title mat-icon {
      color: #818cf8 !important;
    }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .kpi-label,
    :host-context(.dark-mode) .kpi-sub,
    :host-context(.dark-mode) .empty-state p {
      color: #94a3b8 !important;
    }
    :host-context(.dark-mode) .kpi-item,
    :host-context(.dark-mode) .progress-bar {
      background: #0f172a;
    }
    :host-context(.dark-mode) .alert-item {
      border-bottom-color: #334155;
    }
  `]
})
export class KpiDashboardComponent implements OnInit {
  data: KpiDashboardDto | null = null;
  loading = false;
  currentTime: string = '';

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    this.currentTime = new Date().toLocaleString();
    this.loadKpi();
  }

  loadKpi(): void {
    this.loading = true;
    this.currentTime = new Date().toLocaleString();
    this.reportService.getKpiDashboard().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.data = { ...res.data, updatedAt: this.currentTime };
          this.toast.success('KPI Dashboard updated.');
        } else {
          this.toast.error(res.message || 'Failed to load KPI data.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load KPI dashboard.');
      }
    });
  }

  // ─── Export Methods ──────────────────────────────────────────

  getExportData(): any[] {
    if (!this.data) return [];
    return [
      { metric: 'Today Sales', value: this.data.todaySales, target: this.data.todayTarget, achieved: this.data.todayAchievementPercent + '%' },
      { metric: 'Monthly Sales', value: this.data.monthSales, target: this.data.monthTarget, achieved: this.data.monthAchievementPercent + '%' },
      { metric: 'Yearly Sales', value: this.data.yearSales, target: this.data.yearTarget, achieved: this.data.yearAchievementPercent + '%' },
      { metric: 'Gross Profit Margin', value: this.data.grossProfitMargin + '%', target: '30%', achieved: '' },
      { metric: 'Net Profit Margin', value: this.data.netProfitMargin + '%', target: '15%', achieved: '' },
      { metric: 'Total Customers', value: this.data.totalCustomers, target: '', achieved: '' },
      { metric: 'Repeat Customer Rate', value: this.data.repeatCustomerRate + '%', target: '40%', achieved: '' },
      { metric: 'Customer Satisfaction', value: this.data.customerSatisfactionScore + '/5', target: '5/5', achieved: '' }
    ];
  }

  async exportCSV(): Promise<void> {
    if (!this.data) { this.toast.warning('No data to export.'); return; }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Current Value' },
      { key: 'target', label: 'Target' },
      { key: 'achieved', label: 'Achieved' }
    ];
    this.exportService.exportToCsv(this.getExportData(), columns, 'KPI_Dashboard');
  }

  async exportExcel(): Promise<void> {
    if (!this.data) { this.toast.warning('No data to export.'); return; }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Current Value' },
      { key: 'target', label: 'Target' },
      { key: 'achieved', label: 'Achieved' }
    ];
    await this.exportService.exportToExcel(this.getExportData(), columns, 'KPI_Dashboard');
  }

  async exportPDF(): Promise<void> {
    if (!this.data) { this.toast.warning('No data to export.'); return; }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Current Value' },
      { key: 'target', label: 'Target' },
      { key: 'achieved', label: 'Achieved' }
    ];
    await this.exportService.exportToPdf(this.getExportData(), columns, 'KPI Dashboard Report', 'KPI_Dashboard');
  }
}