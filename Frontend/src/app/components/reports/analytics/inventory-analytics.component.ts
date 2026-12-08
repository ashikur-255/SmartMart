// src/app/components/reports/inventory-analytics/inventory-analytics.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ReportService, InventoryAnalyticsDto } from '../../../core/services/report.service';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';

@Component({
  selector: 'app-inventory-analytics',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatProgressSpinnerModule, MatTableModule,
    MatDividerModule, MatChipsModule, MatTooltipModule,
    MatProgressBarModule
  ],
  template: `
    <div class="inventory-container">
      <!-- ─── Header ──────────────────────────────────────────── -->
      <header class="inventory-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>inventory_2</mat-icon>
          </div>
          <div>
            <h1>Inventory Analytics</h1>
            <p class="header-subtitle">Complete stock analysis and insights</p>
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
          <button mat-raised-button color="primary" (click)="loadAnalytics()" [disabled]="loading" matTooltip="Refresh data">
            <mat-icon [class.spinning]="loading">refresh</mat-icon>
            {{ loading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>
      </header>

      <!-- ─── Loading ──────────────────────────────────────────── -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="48"></mat-spinner>
        <p>Loading inventory analytics...</p>
      </div>

      <!-- ─── Content ──────────────────────────────────────────── -->
      <div *ngIf="!loading && data">
        
        <!-- Row 1: Summary Cards -->
        <div class="summary-row">
          <div class="summary-card total">
            <div class="card-icon">
              <mat-icon>inventory</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">{{ data.totalProducts }}</span>
              <span class="card-label">Total Products</span>
            </div>
          </div>
          <div class="summary-card value">
            <div class="card-icon">
              <mat-icon>payments</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">৳{{ data.totalStockValue | number:'1.0-0' }}</span>
              <span class="card-label">Stock Value</span>
            </div>
          </div>
          <div class="summary-card turnover">
            <div class="card-icon">
              <mat-icon>swap_horiz</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">{{ data.stockTurnoverRate }}</span>
              <span class="card-label">Turnover Rate</span>
            </div>
          </div>
          <div class="summary-card days">
            <div class="card-icon">
              <mat-icon>date_range</mat-icon>
            </div>
            <div class="card-content">
              <span class="card-value">{{ data.averageDaysInStock }}</span>
              <span class="card-label">Days in Stock</span>
            </div>
          </div>
        </div>

        <!-- Row 2: Stock Status Distribution -->
        <div class="status-row">
          <mat-card class="status-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>pie_chart</mat-icon>
                Stock Status Distribution
              </mat-card-title>
              <mat-card-subtitle>Current stock health overview</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="status-grid">
                <div class="status-item critical">
                  <span class="status-label">Out of Stock</span>
                  <mat-progress-bar mode="determinate" [value]="(data.outOfStockProducts / data.totalProducts * 100)" 
                                    color="warn"></mat-progress-bar>
                  <span class="status-value">{{ data.outOfStockProducts }}</span>
                </div>
                <div class="status-item warning">
                  <span class="status-label">Low Stock</span>
                  <mat-progress-bar mode="determinate" [value]="(data.lowStockProducts / data.totalProducts * 100)" 
                                    color="accent"></mat-progress-bar>
                  <span class="status-value">{{ data.lowStockProducts }}</span>
                </div>
                <div class="status-item overstock">
                  <span class="status-label">Overstock</span>
                  <mat-progress-bar mode="determinate" [value]="(data.overstockProducts / data.totalProducts * 100)" 
                                    color="primary"></mat-progress-bar>
                  <span class="status-value">{{ data.overstockProducts }}</span>
                </div>
                <div class="status-item optimal">
                  <span class="status-label">Optimal</span>
                  <mat-progress-bar mode="determinate" [value]="(data.optimalStockProducts / data.totalProducts * 100)" 
                                    color="success"></mat-progress-bar>
                  <span class="status-value">{{ data.optimalStockProducts }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 3: Top Movements -->
        <div class="movements-row">
          <!-- Fastest Moving -->
          <mat-card class="movement-card fastest">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>rocket_launch</mat-icon>
                Fastest Moving Products
              </mat-card-title>
              <mat-card-subtitle>Top 5 products by sales volume</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="movement-item" *ngFor="let product of data.topMovements?.fastestMoving || []; let i = index">
                <div class="rank gold" *ngIf="i === 0">#{{ i + 1 }}</div>
                <div class="rank silver" *ngIf="i === 1">#{{ i + 1 }}</div>
                <div class="rank bronze" *ngIf="i === 2">#{{ i + 1 }}</div>
                <div class="rank" *ngIf="i > 2">#{{ i + 1 }}</div>
                <div class="product-info">
                  <span class="product-name">{{ product.productName }}</span>
                  <span class="product-meta">{{ product.monthlySalesQty }} units sold</span>
                </div>
                <span class="product-value">৳{{ product.monthlySales | number:'1.0-0' }}</span>
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Slowest Moving -->
          <mat-card class="movement-card slowest">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>speed</mat-icon>
                Slowest Moving Products
              </mat-card-title>
              <mat-card-subtitle>Products with low sales velocity</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="movement-item" *ngFor="let product of data.topMovements?.slowestMoving || []; let i = index">
                <div class="rank">{{ i + 1 }}</div>
                <div class="product-info">
                  <span class="product-name">{{ product.productName }}</span>
                  <span class="product-meta">{{ product.monthlySalesQty }} units sold</span>
                </div>
                <span class="product-value danger">⚠️ Slow</span>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Row 4: Alerts -->
        <mat-card class="alert-card" *ngIf="data.alerts && data.alerts.length > 0">
          <mat-card-header>
            <mat-card-title>
              <mat-icon>notifications_active</mat-icon>
              Stock Alerts
              <span class="alert-count">{{ data.alerts.length }}</span>
            </mat-card-title>
            <mat-card-subtitle>Critical inventory alerts requiring attention</mat-card-subtitle>
          </mat-card-header>
          <mat-divider></mat-divider>
          <mat-card-content>
            <div class="alert-item" *ngFor="let alert of data.alerts">
              <span class="alert-severity" [class]="alert.severity.toLowerCase()">
                {{ alert.severity }}
              </span>
              <div class="alert-content">
                <span class="alert-message">{{ alert.message }}</span>
                <span class="alert-product">{{ alert.productName }}</span>
              </div>
              <button mat-button color="primary" matTooltip="View Product">
                <mat-icon>open_in_new</mat-icon>
              </button>
            </div>
          </mat-card-content>
        </mat-card>

        <!-- Row 5: Category Breakdown -->
        <div class="category-row">
          <mat-card class="category-card">
            <mat-card-header>
              <mat-card-title>
                <mat-icon>category</mat-icon>
                Stock by Category
              </mat-card-title>
              <mat-card-subtitle>Inventory distribution across categories</mat-card-subtitle>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="category-grid">
                <div class="category-item" *ngFor="let item of data.stockByCategory | keyvalue">
                  <span class="category-name">{{ item.key }}</span>
                  <div class="category-bar">
                    <div class="category-fill" [style.width]="(item.value / getMaxStock() * 100) + '%'"></div>
                  </div>
                  <span class="category-value">{{ item.value }}</span>
                </div>
              </div>
            </mat-card-content>
          </mat-card>
        </div>
      </div>

      <!-- ─── Empty State ───────────────────────────────────────── -->
      <div *ngIf="!loading && !data" class="empty-state">
        <div class="empty-icon">
          <mat-icon>inventory_2</mat-icon>
        </div>
        <h3>No Inventory Data</h3>
        <p>Click Refresh to load inventory analytics</p>
        <button mat-raised-button color="primary" (click)="loadAnalytics()">
          <mat-icon>refresh</mat-icon> Load Data
        </button>
      </div>
    </div>
  `,
  styles: [`
    .inventory-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    /* ─── Header ──────────────────────────────────────────────── */
    .inventory-header {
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
      background: linear-gradient(135deg, #059669, #10b981);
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
    .summary-card.total .card-icon { background: #eef2ff; color: #1a237e; }
    .summary-card.value .card-icon { background: #ecfdf5; color: #059669; }
    .summary-card.turnover .card-icon { background: #fef3c7; color: #d97706; }
    .summary-card.days .card-icon { background: #dbeafe; color: #3b82f6; }

    .summary-card .card-icon mat-icon { font-size: 24px; width: 24px; height: 24px; }

    .summary-card .card-content { display: flex; flex-direction: column; }
    .summary-card .card-value { font-size: 24px; font-weight: 700; color: #0f172a; }
    .summary-card .card-label { font-size: 13px; color: #94a3b8; }

    /* ─── Status Card ──────────────────────────────────────────── */
    .status-row { margin-bottom: 24px; }
    .status-card { border-radius: 12px; border: 1px solid #e2e8f0; }
    .status-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; }

    .status-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      padding: 8px 0;
    }
    .status-item { padding: 8px 4px; }
    .status-label { display: block; font-size: 13px; color: #64748b; margin-bottom: 4px; }
    .status-value { font-size: 18px; font-weight: 700; color: #0f172a; display: block; margin-top: 4px; }
    .status-item.critical .status-value { color: #ef4444; }
    .status-item.warning .status-value { color: #f59e0b; }
    .status-item.overstock .status-value { color: #3b82f6; }
    .status-item.optimal .status-value { color: #22c55e; }

    ::ng-deep .status-item.critical .mat-progress-bar .mat-progress-bar-fill::after { background-color: #ef4444; }
    ::ng-deep .status-item.warning .mat-progress-bar .mat-progress-bar-fill::after { background-color: #f59e0b; }
    ::ng-deep .status-item.overstock .mat-progress-bar .mat-progress-bar-fill::after { background-color: #3b82f6; }
    ::ng-deep .status-item.optimal .mat-progress-bar .mat-progress-bar-fill::after { background-color: #22c55e; }

    /* ─── Movements ────────────────────────────────────────────── */
    .movements-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: 24px;
    }

    .movement-card { border-radius: 12px; border: 1px solid #e2e8f0; }
    .movement-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; }

    .movement-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .movement-item:last-child { border-bottom: none; }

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

    .product-value { font-weight: 600; color: #0f172a; }
    .product-value.danger { color: #ef4444; }

    .movement-card.fastest .movement-item:first-child { border-top: 2px solid #fbbf24; }
    .movement-card.slowest .movement-item { opacity: 0.8; }

    /* ─── Alerts ────────────────────────────────────────────────── */
    .alert-card { border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 24px; }
    .alert-card mat-card-title { display: flex; align-items: center; gap: 8px; font-size: 16px; }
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
      padding: 10px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .alert-item:last-child { border-bottom: none; }
    .alert-severity {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
      flex-shrink: 0;
    }
    .alert-severity.critical { background: #ef4444; }
    .alert-severity.high { background: #f59e0b; }
    .alert-severity.medium { background: #3b82f6; }
    .alert-severity.low { background: #22c55e; }

    .alert-content { flex: 1; }
    .alert-message { display: block; font-size: 13px; color: #0f172a; }
    .alert-product { font-size: 12px; color: #94a3b8; }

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
    .category-bar {
      flex: 1;
      height: 8px;
      background: #f1f5f9;
      border-radius: 4px;
      overflow: hidden;
    }
    .category-fill {
      height: 100%;
      background: linear-gradient(90deg, #1a237e, #4a6cf7);
      border-radius: 4px;
      transition: width 0.5s ease;
    }
    .category-value { width: 50px; text-align: right; font-weight: 600; color: #0f172a; }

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
      .movements-row { grid-template-columns: 1fr; }
      .status-grid { grid-template-columns: repeat(2, 1fr); }
    }

    @media (max-width: 768px) {
      .inventory-container { padding: 16px; }
      .inventory-header { flex-direction: column; align-items: stretch; }
      .header-right { flex-direction: column; align-items: stretch; }
      .header-right button { width: 100%; }
      .summary-row { grid-template-columns: 1fr; }
      .status-grid { grid-template-columns: 1fr; }
      .category-item { flex-wrap: wrap; }
      .category-name { width: 100%; }
      .category-value { width: 100%; text-align: left; }
    }

    @media (max-width: 480px) {
      .inventory-container { padding: 12px; }
      .summary-card { padding: 14px 16px; }
      .summary-card .card-value { font-size: 20px; }
      .alert-item { flex-direction: column; align-items: flex-start; }
    }

    /* ─── Dark Mode ────────────────────────────────────────────── */
    :host-context(.dark-mode) .inventory-container {
      background: #0f172a;
      color: #e2e8f0;
    }
    :host-context(.dark-mode) .inventory-header,
    :host-context(.dark-mode) .summary-card,
    :host-context(.dark-mode) .status-card,
    :host-context(.dark-mode) .movement-card,
    :host-context(.dark-mode) .alert-card,
    :host-context(.dark-mode) .category-card,
    :host-context(.dark-mode) .loading-state,
    :host-context(.dark-mode) .empty-state {
      background: #1e293b !important;
      border-color: #334155 !important;
      color: #f1f5f9 !important;
    }
    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .summary-card .card-value,
    :host-context(.dark-mode) .status-value,
    :host-context(.dark-mode) .product-name,
    :host-context(.dark-mode) .product-value,
    :host-context(.dark-mode) .alert-message,
    :host-context(.dark-mode) .category-value,
    :host-context(.dark-mode) .empty-state h3 {
      color: #f8fafc !important;
    }
    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .summary-card .card-label,
    :host-context(.dark-mode) .status-label,
    :host-context(.dark-mode) .product-meta,
    :host-context(.dark-mode) .alert-product,
    :host-context(.dark-mode) .category-name,
    :host-context(.dark-mode) .empty-state p {
      color: #94a3b8 !important;
    }
    :host-context(.dark-mode) .movement-item,
    :host-context(.dark-mode) .alert-item {
      border-bottom-color: #334155;
    }
    :host-context(.dark-mode) .rank,
    :host-context(.dark-mode) .category-bar {
      background: #0f172a;
      color: #cbd5e1;
    }
  `]
})
export class InventoryAnalyticsComponent implements OnInit {
  data: InventoryAnalyticsDto | null = null;
  loading = false;

  constructor(
    private reportService: ReportService,
    private toast: ToastService,
    private exportService: ExportService
  ) {}

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    this.loading = true;
    this.reportService.getInventoryAnalytics().subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          this.data = { ...res.data, updatedAt: new Date().toLocaleString() };
          this.toast.success('Inventory analytics loaded.');
        } else {
          this.toast.error(res.message || 'Failed to load analytics.');
        }
      },
      error: () => {
        this.loading = false;
        this.toast.error('Failed to load inventory analytics.');
      }
    });
  }

  // ─── Helper Methods ──────────────────────────────────────────

  getMaxStock(): number {
    if (!this.data?.stockByCategory) return 0;
    const values = Object.values(this.data.stockByCategory);
    return Math.max(...values, 1);
  }

  // ─── Export Methods ──────────────────────────────────────────

  getExportData(): any[] {
    if (!this.data) return [];
    return [
      { metric: 'Total Products', value: this.data.totalProducts },
      { metric: 'Active Products', value: this.data.activeProducts },
      { metric: 'Out of Stock', value: this.data.outOfStockProducts },
      { metric: 'Low Stock', value: this.data.lowStockProducts },
      { metric: 'Overstock', value: this.data.overstockProducts },
      { metric: 'Optimal Stock', value: this.data.optimalStockProducts },
      { metric: 'Total Stock Value (Tk)', value: this.data.totalStockValue },
      { metric: 'Stock Turnover Rate', value: this.data.stockTurnoverRate },
      { metric: 'Average Days in Stock', value: this.data.averageDaysInStock }
    ];
  }

  async exportCSV(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value' }
    ];
    this.exportService.exportToCsv(this.getExportData(), columns, 'Inventory_Analytics');
    this.toast.success('CSV exported successfully!');
  }

  async exportExcel(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value' }
    ];
    await this.exportService.exportToExcel(this.getExportData(), columns, 'Inventory_Analytics');
    this.toast.success('Excel exported successfully!');
  }

  async exportPDF(): Promise<void> {
    if (!this.data) {
      this.toast.warning('No data to export.');
      return;
    }
    const columns: ExportColumn[] = [
      { key: 'metric', label: 'Metric' },
      { key: 'value', label: 'Value' }
    ];
    await this.exportService.exportToPdf(this.getExportData(), columns, 'Inventory Analytics Report', 'Inventory_Analytics');
    this.toast.success('PDF exported successfully!');
  }
}