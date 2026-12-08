// src/app/components/reports/sales-analytics/sales-analytics.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReportService, SalesAnalyticsDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';

@Component({
  selector: 'app-sales-analytics',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatFormFieldModule,
    MatInputModule, MatDatepickerModule, MatNativeDateModule,
    MatDividerModule, MatTooltipModule, MatProgressBarModule
  ],
  template: `
    <div class="sales-container">
      <!-- ─── Header ──────────────────────────────────────────── -->
      <header class="sales-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>trending_up</mat-icon>
          </div>
          <div>
            <h1>Sales Analytics</h1>
            <p class="header-subtitle">Complete sales performance analysis and insights</p>
          </div>
        </div>
        <div class="header-right">
          <div class="update-time" *ngIf="data">
            <mat-icon>schedule</mat-icon>
            <span>Updated: {{ data.updatedAt || 'Just now' }}</span>
          </div>
          <mat-form-field appearance="outline" class="date-field">
            <mat-label>Select Date</mat-label>
            <input matInput type="date" [(ngModel)]="selectedDate" (change)="loadAnalytics()">
          </mat-form-field>
          <button mat-stroked-button (click)="exportCSV()" [disabled]="!data || loading" matTooltip="Export as CSV">
            <mat-icon>text_snippet</mat-icon> CSV
          </button>
          <button mat-stroked-button (click)="exportExcel()" [disabled]="!data || loading" matTooltip="Export as Excel">
            <mat-icon>table_chart</mat-icon> Excel
          </button>
          <button mat-stroked-button (click)="exportPDF()" [disabled]="!data || loading" matTooltip="Export as PDF">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button color="primary" (click)="loadAnalytics()" [disabled]="loading" matTooltip="Refresh data">
            <mat-icon [class.spinning]="loading">refresh</mat-icon>
            {{ loading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>
      </header>

      <!-- ─── Loading ──────────────────────────────────────────── -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Loading sales analytics...</p>
      </div>

      <!-- ─── Content ──────────────────────────────────────────── -->
      <div *ngIf="!loading && data">
        
        <!-- Row 1: Summary Cards -->
        <div class="summary-row">
          <div class="summary-card today">
            <div class="card-icon">
              <mat-icon>today</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">৳{{ data.todaySales | number:'1.0-0' }}</span>
              <span class="card-label">Today's Sales</span>
              <span class="card-trend" [class.positive]="data.dayGrowthPercent > 0" 
                                       [class.negative]="data.dayGrowthPercent < 0">
                {{ data.dayGrowthPercent > 0 ? '+' : '' }}{{ data.dayGrowthPercent }}%
              </span>
            </div>
          </div>
          <div class="summary-card week">
            <div class="card-icon">
              <mat-icon>date_range</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">৳{{ data.weekSales | number:'1.0-0' }}</span>
              <span class="card-label">This Week</span>
              <span class="card-trend" [class.positive]="data.weekGrowthPercent > 0"
                                       [class.negative]="data.weekGrowthPercent < 0">
                {{ data.weekGrowthPercent > 0 ? '+' : '' }}{{ data.weekGrowthPercent }}%
              </span>
            </div>
          </div>
          <div class="summary-card month">
            <div class="card-icon">
              <mat-icon>calendar_month</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">৳{{ data.monthSales | number:'1.0-0' }}</span>
              <span class="card-label">This Month</span>
              <span class="card-trend" [class.positive]="data.monthGrowthPercent > 0"
                                       [class.negative]="data.monthGrowthPercent < 0">
                {{ data.monthGrowthPercent > 0 ? '+' : '' }}{{ data.monthGrowthPercent }}%
              </span>
            </div>
          </div>
          <div class="summary-card year">
            <div class="card-icon">
              <mat-icon>calendar_today</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">৳{{ data.yearSales | number:'1.0-0' }}</span>
              <span class="card-label">This Year</span>
            </div>
          </div>
        </div>

        <!-- Row 2: Sales Trend -->
        <div class="trend-row">
          <mat-card class="trend-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>show_chart</mat-icon>
                Sales Trend
              </mat-card-title>
              <mat-card-subtitle>Last 30 days performance</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="trend-chart">
                <div class="trend-bar" *ngFor="let day of data.salesTrend">
                  <div class="bar-container" [matTooltip]="day.date + ': ৳' + (day.sales | number:'1.0-0')">
                    <div class="bar-fill" [style.height]="getBarHeight(day.sales) + '%'"
                         [class.high]="day.sales > getAverageSales()"
                         [class.low]="day.sales < getAverageSales() * 0.5">
                    </div>
                  </div>
                  <span class="bar-label">{{ day.date | date:'dd' }}</span>
                </div>
              </div>
              <div class="trend-stats">
                <span class="stat">
                  <span class="stat-label">Average</span>
                  <span class="stat-value">৳{{ getAverageSales() | number:'1.0-0' }}</span>
                </span>
                <span class="stat">
                  <span class="stat-label">Peak</span>
                  <span class="stat-value">৳{{ getPeakSales() | number:'1.0-0' }}</span>
                </span>
                <span class="stat">
                  <span class="stat-label">Lowest</span>
                  <span class="stat-value">৳{{ getLowestSales() | number:'1.0-0' }}</span>
                </span>
                <span class="stat">
                  <span class="stat-label">Total Orders</span>
                  <span class="stat-value">{{ data.monthOrders }}</span>
                </span>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 3: Top Products & Peak Hours -->
        <div class="analytics-row">
          <!-- Top Products -->
          <mat-card class="top-products-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>star</mat-icon>
                Top Selling Products
              </mat-card-title>
              <mat-card-subtitle>Best performing products this month</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="product-item" *ngFor="let product of data.topProducts; let i = index">
                <div class="rank" [class.gold]="i === 0" [class.silver]="i === 1" [class.bronze]="i === 2">
                  #{{ i + 1 }}
                </div>
                <div class="product-info">
                  <span class="product-name">{{ product.productName }}</span>
                  <span class="product-meta">{{ product.quantity }} units · {{ product.profitMargin }}% margin</span>
                </div>
                <div class="product-revenue">৳{{ product.revenue | number:'1.0-0' }}</div>
                <div class="product-profit" [style.color]="product.profit > 0 ? '#22c55e' : '#ef4444'">
                  {{ product.profit > 0 ? '+' : '' }}{{ product.profitMargin }}%
                </div>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Peak Hours -->
          <mat-card class="peak-hours-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>schedule</mat-icon>
                Peak Hours
              </mat-card-title>
              <mat-card-subtitle>Today's hourly sales distribution</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="peak-hours">
                <div class="hour-item" *ngFor="let hour of data.peakHours">
                  <span class="hour-label">{{ hour.hourLabel }}</span>
                  <div class="hour-bar">
                    <div class="hour-fill" [style.width]="hour.percentage + '%'"
                         [class.peak]="hour.percentage > 15"></div>
                  </div>
                  <span class="hour-amount">৳{{ hour.amount | number:'1.0-0' }}</span>
                </div>
              </div>
              <div class="peak-stats">
                <span class="stat">
                  <span class="stat-label">Peak Hour</span>
                  <span class="stat-value">{{ getPeakHour() }}</span>
                </span>
                <span class="stat">
                  <span class="stat-label">Active Hours</span>
                  <span class="stat-value">{{ getActiveHours() }}</span>
                </span>
                <span class="stat">
                  <span class="stat-label">Avg Hourly</span>
                  <span class="stat-value">৳{{ getAvgHourlySales() | number:'1.0-0' }}</span>
                </span>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 4: Sales by Category -->
        <div class="category-row">
          <mat-card class="category-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>category</mat-icon>
                Sales by Category
              </mat-card-title>
              <mat-card-subtitle>Revenue breakdown by product category</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="category-grid">
                <div class="category-item" *ngFor="let item of data.salesByCategory | keyvalue">
                  <span class="category-name">{{ item.key }}</span>
                  <div class="category-bar">
                    <div class="category-fill" [style.width]="(item.value / getMaxCategorySales() * 100) + '%'"></div>
                  </div>
                  <span class="category-value">৳{{ item.value | number:'1.0-0' }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 5: Forecast -->
        <div class="forecast-row" *ngIf="data.forecast">
          <mat-card class="forecast-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>trending_up</mat-icon>
                Sales Forecast
              </mat-card-title>
              <mat-card-subtitle>Predicted sales for the next period</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="forecast-container">
                <div class="forecast-value">
                  <span class="forecast-label">Predicted Sales</span>
                  <span class="forecast-amount">৳{{ data.forecast.predictedSales | number:'1.0-0' }}</span>
                  <span class="forecast-confidence">{{ data.forecast.confidenceLevel }}% confidence</span>
                </div>
                <div class="forecast-range">
                  <div class="range-bar">
                    <div class="range-fill" [style.width]="getForecastRange() + '%'"></div>
                  </div>
                  <div class="range-labels">
                    <span>Low: ৳{{ data.forecast.lowerBound | number:'1.0-0' }}</span>
                    <span>High: ৳{{ data.forecast.upperBound | number:'1.0-0' }}</span>
                  </div>
                </div>
                <div class="forecast-suggestions">
                  <div class="suggestion" *ngFor="let suggestion of data.forecast.suggestions">
                    <span class="suggestion-type" [class]="suggestion.type.toLowerCase()">
                      {{ suggestion.type }}
                    </span>
                    <span class="suggestion-message">{{ suggestion.message }}</span>
                    <span class="suggestion-action" *ngIf="suggestion.action">
                      💡 {{ suggestion.action }}
                    </span>
                  </div>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>
      </div>

      <!-- ─── Empty State ───────────────────────────────────────── -->
      <div *ngIf="!loading && !data" class="empty-state">
        <div class="empty-icon">
          <mat-icon>trending_up</mat-icon>
        </div>
        <h3>No Sales Data</h3>
        <p>Select a date and click Refresh to load sales analytics</p>
        <button mat-raised-button color="primary" (click)="loadAnalytics()">
          <mat-icon>refresh</mat-icon> Load Data
        </button>
      </div>
    </div>
  `,
  styles: [`
    .sales-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* ─── Header ──────────────────────────────────────────────── */
    .sales-header {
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
      background: linear-gradient(135deg, #1a237e, #4a6cf7);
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
    .date-field { width: 160px; }
    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    /* ─── Loading ──────────────────────────────────────────────── */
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

    /* ─── Summary Cards ────────────────────────────────────────── */
    .summary-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }

    .summary-card {
      background: white;
      border-radius: 12px;
      padding: 18px 22px;
      display: flex;
      align-items: center;
      gap: 16px;
      border: 1px solid #e2e8f0;
      transition: all 0.2s ease;
    }
    .summary-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.08); }

    .summary-card .card-icon {
      width: 48px;
      height: 48px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .summary-card.today .card-icon { background: #eef2ff; color: #1a237e; }
    .summary-card.week .card-icon { background: #dbeafe; color: #3b82f6; }
    .summary-card.month .card-icon { background: #ecfdf5; color: #059669; }
    .summary-card.year .card-icon { background: #fef3c7; color: #d97706; }

    .summary-card .card-icon mat-icon { font-size: 24px; width: 24px; height: 24px; }

    .summary-card .card-content { display: flex; flex-direction: column; }
    .summary-card .card-value { font-size: 24px; font-weight: 700; color: #0f172a; }
    .summary-card .card-label { font-size: 13px; color: #94a3b8; }
    .card-trend { font-size: 13px; font-weight: 600; margin-top: 2px; }
    .card-trend.positive { color: #22c55e; }
    .card-trend.negative { color: #ef4444; }

    /* ─── Trend Card ───────────────────────────────────────────── */
    .trend-row { margin-bottom: 24px; }
    .trend-card { border-radius: 12px; border: 1px solid #e2e8f0; }
    .trend-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; }

    .trend-chart {
      display: flex;
      align-items: flex-end;
      gap: 4px;
      height: 120px;
      padding: 8px 0;
    }
    .trend-bar {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }
    .bar-container {
      width: 100%;
      height: 100px;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      cursor: pointer;
    }
    .bar-fill {
      width: 80%;
      min-height: 4px;
      border-radius: 4px;
      transition: height 0.5s ease;
      background: linear-gradient(180deg, #4a6cf7, #1a237e);
    }
    .bar-fill.high { background: linear-gradient(180deg, #22c55e, #059669); }
    .bar-fill.low { background: linear-gradient(180deg, #f59e0b, #d97706); }
    .bar-label { font-size: 10px; color: #94a3b8; }

    .trend-stats {
      display: flex;
      justify-content: space-around;
      padding: 12px 0 4px;
      border-top: 1px solid #f1f5f9;
    }
    .trend-stats .stat { text-align: center; }
    .trend-stats .stat-label { display: block; font-size: 11px; color: #94a3b8; }
    .trend-stats .stat-value { font-size: 14px; font-weight: 600; color: #0f172a; }

    /* ─── Analytics Row ────────────────────────────────────────── */
    .analytics-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 24px;
    }

    .top-products-card, .peak-hours-card {
      border-radius: 12px;
      border: 1px solid #e2e8f0;
    }
    .top-products-card mat-card-title,
    .peak-hours-card mat-card-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
    }

    /* Top Products */
    .product-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .product-item:last-child { border-bottom: none; }

    .rank {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #f1f5f9;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 12px;
      flex-shrink: 0;
    }
    .rank.gold { background: #fbbf24; color: #92400e; }
    .rank.silver { background: #e5e7eb; color: #4b5563; }
    .rank.bronze { background: #d97706; color: #fef3c7; }

    .product-info { flex: 1; }
    .product-name { display: block; font-weight: 500; color: #0f172a; font-size: 14px; }
    .product-meta { font-size: 12px; color: #94a3b8; }

    .product-revenue { font-weight: 600; color: #0f172a; min-width: 100px; text-align: right; }
    .product-profit { font-weight: 600; min-width: 60px; text-align: right; }

    /* Peak Hours */
    .peak-hours { padding: 8px 0; }
    .hour-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 4px 0;
    }
    .hour-label { width: 50px; font-size: 12px; color: #64748b; }
    .hour-bar { flex: 1; height: 6px; background: #f1f5f9; border-radius: 3px; overflow: hidden; }
    .hour-fill { height: 100%; border-radius: 3px; background: #4a6cf7; transition: width 0.5s ease; }
    .hour-fill.peak { background: #f59e0b; }
    .hour-amount { width: 80px; text-align: right; font-size: 12px; font-weight: 500; }

    .peak-stats {
      display: flex;
      justify-content: space-around;
      padding: 12px 0 4px;
      border-top: 1px solid #f1f5f9;
    }
    .peak-stats .stat { text-align: center; }
    .peak-stats .stat-label { display: block; font-size: 11px; color: #94a3b8; }
    .peak-stats .stat-value { font-size: 14px; font-weight: 600; color: #0f172a; }

    /* ─── Category ─────────────────────────────────────────────── */
    .category-row { margin-bottom: 24px; }
    .category-card { border-radius: 12px; border: 1px solid #e2e8f0; }
    .category-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; }

    .category-grid { display: flex; flex-direction: column; gap: 8px; padding: 8px 0; }
    .category-item {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .category-name { width: 120px; font-size: 13px; color: #64748b; flex-shrink: 0; }
    .category-bar { flex: 1; height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; }
    .category-fill {
      height: 100%;
      background: linear-gradient(90deg, #4a6cf7, #1a237e);
      border-radius: 4px;
      transition: width 0.5s ease;
    }
    .category-value { width: 80px; text-align: right; font-weight: 600; color: #0f172a; }

    /* ─── Forecast ─────────────────────────────────────────────── */
    .forecast-row { margin-bottom: 24px; }
    .forecast-card { border-radius: 12px; border: 1px solid #e2e8f0; }
    .forecast-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; }

    .forecast-container { padding: 8px 0; }
    .forecast-value { text-align: center; padding: 8px 0; }
    .forecast-label { display: block; font-size: 13px; color: #94a3b8; }
    .forecast-amount { font-size: 32px; font-weight: 700; color: #1a237e; display: block; }
    .forecast-confidence { font-size: 13px; color: #059669; }

    .forecast-range { padding: 12px 0; }
    .range-bar { height: 8px; background: #f1f5f9; border-radius: 4px; overflow: hidden; position: relative; }
    .range-fill {
      height: 100%;
      background: linear-gradient(90deg, #f59e0b, #22c55e);
      border-radius: 4px;
      transition: width 0.5s ease;
    }
    .range-labels { display: flex; justify-content: space-between; font-size: 12px; color: #94a3b8; padding-top: 4px; }

    .forecast-suggestions { display: flex; flex-direction: column; gap: 8px; padding: 8px 0; }
    .suggestion {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 12px;
      background: #f8fafc;
      border-radius: 8px;
    }
    .suggestion-type {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
      flex-shrink: 0;
    }
    .suggestion-type.positive { background: #22c55e; }
    .suggestion-type.warning { background: #f59e0b; }
    .suggestion-type.alert { background: #ef4444; }
    .suggestion-type.info { background: #3b82f6; }
    .suggestion-message { flex: 1; font-size: 13px; color: #0f172a; }
    .suggestion-action { font-size: 12px; color: #64748b; }

    /* ─── Empty State ──────────────────────────────────────────── */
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

    /* ─── Responsive ───────────────────────────────────────────── */
    @media (max-width: 1200px) {
      .summary-row { grid-template-columns: repeat(2, 1fr); }
      .analytics-row { grid-template-columns: 1fr; }
    }

    @media (max-width: 768px) {
      .sales-container { padding: 16px; }
      .sales-header { flex-direction: column; align-items: stretch; }
      .header-right { flex-direction: column; align-items: stretch; }
      .header-right button { width: 100%; }
      .date-field { width: 100%; }
      .summary-row { grid-template-columns: 1fr; }
      .trend-chart { height: 80px; }
      .trend-stats { flex-wrap: wrap; gap: 8px; }
      .category-item { flex-wrap: wrap; }
      .category-name { width: 100%; }
      .category-value { width: 100%; text-align: left; }
      .suggestion { flex-wrap: wrap; }
    }

    @media (max-width: 480px) {
      .sales-container { padding: 12px; }
      .summary-card { padding: 14px 16px; }
      .summary-card .card-value { font-size: 20px; }
      .forecast-amount { font-size: 24px; }
      .forecast-range .range-labels { flex-direction: column; align-items: center; }
    }

    /* ─── Dark Mode ────────────────────────────────────────────── */
    :host-context(.dark-mode) .sales-container {
      background: #0f172a;
      color: #e2e8f0;
    }
    :host-context(.dark-mode) .sales-header,
    :host-context(.dark-mode) .summary-card,
    :host-context(.dark-mode) .trend-card,
    :host-context(.dark-mode) .top-products-card,
    :host-context(.dark-mode) .peak-hours-card,
    :host-context(.dark-mode) .category-card,
    :host-context(.dark-mode) .forecast-card,
    :host-context(.dark-mode) .loading-state,
    :host-context(.dark-mode) .empty-state {
      background: #1e293b !important;
      border-color: #334155 !important;
      color: #f1f5f9 !important;
    }
    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .summary-card .card-value,
    :host-context(.dark-mode) .trend-stats .stat-value,
    :host-context(.dark-mode) .product-name,
    :host-context(.dark-mode) .product-revenue,
    :host-context(.dark-mode) .peak-stats .stat-value,
    :host-context(.dark-mode) .category-value,
    :host-context(.dark-mode) .suggestion-message,
    :host-context(.dark-mode) .empty-state h3 {
      color: #f8fafc !important;
    }
    :host-context(.dark-mode) .forecast-amount {
      color: #93c5fd !important;
    }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .summary-card .card-label,
    :host-context(.dark-mode) .product-meta,
    :host-context(.dark-mode) .hour-label,
    :host-context(.dark-mode) .category-name,
    :host-context(.dark-mode) .suggestion-action,
    :host-context(.dark-mode) .empty-state p {
      color: #94a3b8 !important;
    }
    :host-context(.dark-mode) .product-item,
    :host-context(.dark-mode) .trend-stats,
    :host-context(.dark-mode) .peak-stats {
      border-color: #334155;
    }
    :host-context(.dark-mode) .rank,
    :host-context(.dark-mode) .hour-bar,
    :host-context(.dark-mode) .category-bar,
    :host-context(.dark-mode) .range-bar,
    :host-context(.dark-mode) .suggestion {
      background: #0f172a;
    }
  `]
})
export class SalesAnalyticsComponent implements OnInit {
  data: SalesAnalyticsDto | null = null;
  loading = false;
  selectedDate: string = '';
  Math = Math;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    const today = new Date();
    this.selectedDate = today.toISOString().split('T')[0];
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    if (!this.selectedDate) {
      this.toast.warning('Please select a date.');
      return;
    }

    this.loading = true;
    this.reportService.getSalesAnalytics(this.selectedDate).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.data = { ...res.data, updatedAt: new Date().toLocaleString() };
          this.toast.success('Sales analytics loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load analytics.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load sales analytics.');
      }
    });
  }

  // ─── Helper Methods ──────────────────────────────────────────

  getBarHeight(sales: number): number {
    if (!this.data?.salesTrend || this.data.salesTrend.length === 0) return 0;
    const max = Math.max(...this.data.salesTrend.map(d => d.sales));
    if (max === 0) return 0;
    return Math.max((sales / max) * 100, 4);
  }

  getAverageSales(): number {
    if (!this.data?.salesTrend || this.data.salesTrend.length === 0) return 0;
    const total = this.data.salesTrend.reduce((sum, d) => sum + d.sales, 0);
    return total / this.data.salesTrend.length;
  }

  getPeakSales(): number {
    if (!this.data?.salesTrend || this.data.salesTrend.length === 0) return 0;
    return Math.max(...this.data.salesTrend.map(d => d.sales));
  }

  getLowestSales(): number {
    if (!this.data?.salesTrend || this.data.salesTrend.length === 0) return 0;
    return Math.min(...this.data.salesTrend.map(d => d.sales));
  }

  getPeakHour(): string {
    if (!this.data?.peakHours || this.data.peakHours.length === 0) return 'N/A';
    const peak = this.data.peakHours.reduce((max, h) => h.amount > max.amount ? h : max);
    return peak.amount > 0 ? peak.hourLabel : 'N/A';
  }

  getActiveHours(): number {
    if (!this.data?.peakHours) return 0;
    return this.data.peakHours.filter(h => h.amount > 0).length;
  }

  getAvgHourlySales(): number {
    if (!this.data?.peakHours || this.data.peakHours.length === 0) return 0;
    const total = this.data.peakHours.reduce((sum, h) => sum + h.amount, 0);
    return total / this.data.peakHours.length;
  }

  getMaxCategorySales(): number {
    if (!this.data?.salesByCategory) return 0;
    const values = Object.values(this.data.salesByCategory);
    return Math.max(...values, 1);
  }

  getForecastRange(): number {
    if (!this.data?.forecast) return 0;
    const range = this.data.forecast.upperBound - this.data.forecast.lowerBound;
    const max = this.data.forecast.upperBound;
    return max > 0 ? (range / max) * 100 : 0;
  }

  // ─── Export Methods ──────────────────────────────────────────

  getExportData(): any[] {
    if (!this.data) return [];
    return [
      { metric: 'Today Sales', value: this.data.todaySales, growth: this.data.dayGrowthPercent, orders: this.data.todayOrders },
      { metric: 'Yesterday Sales', value: this.data.yesterdaySales, growth: 0, orders: 0 },
      { metric: 'Week Sales', value: this.data.weekSales, growth: this.data.weekGrowthPercent, orders: this.data.weekOrders },
      { metric: 'Month Sales', value: this.data.monthSales, growth: this.data.monthGrowthPercent, orders: this.data.monthOrders },
      { metric: 'Year Sales', value: this.data.yearSales, growth: 0, orders: 0 }
    ];
  }

  async exportCSV(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value (Tk)' },
      { key: 'growth', label: 'Growth %' },
      { key: 'orders', label: 'Orders' }
    ];
    this.exportService.exportToCsv(this.getExportData(), columns, 'Sales_Analytics');
    this.toast.success('CSV exported successfully!');
  }

  async exportExcel(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value (Tk)' },
      { key: 'growth', label: 'Growth %' },
      { key: 'orders', label: 'Orders' }
    ];
    await this.exportService.exportToExcel(this.getExportData(), columns, 'Sales_Analytics');
    this.toast.success('Excel exported successfully!');
  }

  async exportPDF(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value (Tk)' },
      { key: 'growth', label: 'Growth %' },
      { key: 'orders', label: 'Orders' }
    ];
    await this.exportService.exportToPdf(this.getExportData(), columns, 'Sales Analytics Report', 'Sales_Analytics');
    this.toast.success('PDF exported successfully!');
  }
}