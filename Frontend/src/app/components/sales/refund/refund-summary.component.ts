// src/app/components/sales/refund/refund-summary.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Chart, registerables } from 'chart.js';
import { ToastService } from '../../../core/services/toast.service';
import { SaleReturnService } from '../../../core/services/sale-expense.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { RefundSummaryDto } from '../../../models/sale.model';

Chart.register(...registerables);

@Component({
  selector: 'app-refund-summary',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule
  ],
  template: `
    <div class="refund-summary-container">
      <!-- Header -->
      <header class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>analytics</mat-icon>
          </div>
          <div>
            <h1>Refund Analytics &amp; Summary</h1>
            <p class="subtitle">Comprehensive overview of refund volume, methods, and trends</p>
          </div>
        </div>
        <div class="header-actions">
          <a routerLink="/refunds" mat-stroked-button class="btn-link">
            <mat-icon>list</mat-icon> All Refunds
          </a>
          <button mat-raised-button class="btn-pdf" (click)="exportPDF()" [disabled]="loading || !summary || summary.refundMethods.length === 0">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button class="btn-excel" (click)="exportExcel()" [disabled]="loading || !summary || summary.refundMethods.length === 0">
            <mat-icon>grid_on</mat-icon> Excel
          </button>
          <button mat-raised-button class="btn-refresh" (click)="load()" [disabled]="loading">
            <mat-icon [class.spinning]="loading">refresh</mat-icon>
            {{ loading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>
      </header>

      <!-- Date Presets & Range -->
      <div class="filter-bar">
        <div class="preset-pills">
          <button type="button" class="preset-pill" [class.active]="activePreset === 'today'" (click)="setPreset('today')">Today</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'week'" (click)="setPreset('week')">Last 7 Days</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'month'" (click)="setPreset('month')">This Month</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'all'" (click)="setPreset('all')">All Time</button>
        </div>
        <div class="date-inputs">
          <mat-form-field appearance="outline" class="date-field">
            <mat-label>From Date</mat-label>
            <input matInput type="date" [(ngModel)]="fromDate" (change)="activePreset = 'custom'">
          </mat-form-field>
          <mat-form-field appearance="outline" class="date-field">
            <mat-label>To Date</mat-label>
            <input matInput type="date" [(ngModel)]="toDate" (change)="activePreset = 'custom'">
          </mat-form-field>
          <button mat-raised-button color="primary" class="apply-btn" (click)="load()" [disabled]="loading">
            <mat-icon>search</mat-icon> Apply
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="44"></mat-spinner>
        <p>Loading refund analytics...</p>
      </div>

      <div *ngIf="!loading && summary">
        <!-- Stats Cards -->
        <div class="stats-grid">
          <div class="stat-card total">
            <div class="stat-icon"><mat-icon>receipt_long</mat-icon></div>
            <div class="stat-info">
              <div class="stat-value">{{ summary.totalRefunds }}</div>
              <div class="stat-label">Total Refunds</div>
            </div>
          </div>

          <div class="stat-card amount">
            <div class="stat-icon"><mat-icon>payments</mat-icon></div>
            <div class="stat-info">
              <div class="stat-value">৳{{ summary.totalRefundAmount | number:'1.2-2' }}</div>
              <div class="stat-label">Total Refunded</div>
            </div>
          </div>

          <div class="stat-card avg">
            <div class="stat-icon"><mat-icon>trending_up</mat-icon></div>
            <div class="stat-info">
              <div class="stat-value">৳{{ (summary.averageRefundAmount || 0) | number:'1.2-2' }}</div>
              <div class="stat-label">Average Refund</div>
            </div>
          </div>

          <div class="stat-card cash">
            <div class="stat-icon"><mat-icon>money</mat-icon></div>
            <div class="stat-info">
              <div class="stat-value">{{ summary.cashRefunds }}</div>
              <div class="stat-label">Cash Refunds</div>
            </div>
          </div>

          <div class="stat-card online">
            <div class="stat-icon"><mat-icon>smartphone</mat-icon></div>
            <div class="stat-info">
              <div class="stat-value">{{ summary.onlineRefunds + summary.storeCredits }}</div>
              <div class="stat-label">Digital / Credit</div>
            </div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="charts-row" *ngIf="summary.totalRefunds > 0">
          <mat-card class="chart-card">
            <mat-card-header>
              <mat-card-title><mat-icon>pie_chart</mat-icon> Refunds by Method</mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="chart-box">
                <canvas #methodChartCanvas></canvas>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="chart-card">
            <mat-card-header>
              <mat-card-title><mat-icon>bar_chart</mat-icon> Refund Trend</mat-card-title>
            </mat-card-header>
            <mat-divider></mat-divider>
            <mat-card-content>
              <div class="chart-box">
                <canvas #trendChartCanvas></canvas>
              </div>
            </mat-card-content>
          </mat-card>
        </div>

        <!-- Refund Methods Breakdown -->
        <mat-card class="table-card" *ngIf="summary.refundMethods && summary.refundMethods.length > 0">
          <div class="card-header">
            <h3><mat-icon>list</mat-icon> Refund Methods Breakdown</h3>
            <span class="badge-pill">{{ summary.refundMethods.length }} Methods</span>
          </div>
          <div class="table-container">
            <table mat-table [dataSource]="summary.refundMethods" class="refund-table">
              <ng-container matColumnDef="method">
                <th mat-header-cell *matHeaderCellDef>Method</th>
                <td mat-cell *matCellDef="let m">
                  <span class="method-pill">{{ m.methodDisplay }}</span>
                </td>
              </ng-container>

              <ng-container matColumnDef="count">
                <th mat-header-cell *matHeaderCellDef>Refunds Count</th>
                <td mat-cell *matCellDef="let m">{{ m.count }}</td>
              </ng-container>

              <ng-container matColumnDef="share">
                <th mat-header-cell *matHeaderCellDef>Share</th>
                <td mat-cell *matCellDef="let m">
                  <div class="share-cell">
                    <div class="share-track">
                      <div class="share-fill" [style.width.%]="m.percentage || 0"></div>
                    </div>
                    <span>{{ m.percentage || 0 }}%</span>
                  </div>
                </td>
              </ng-container>

              <ng-container matColumnDef="totalAmount">
                <th mat-header-cell *matHeaderCellDef>Total Amount</th>
                <td mat-cell *matCellDef="let m" class="amount-cell">৳{{ m.totalAmount | number:'1.2-2' }}</td>
              </ng-container>

              <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
            </table>
          </div>
        </mat-card>

        <!-- Recent Refunds -->
        <mat-card class="table-card" *ngIf="summary.recentRefunds && summary.recentRefunds.length > 0">
          <div class="card-header">
            <h3><mat-icon>history</mat-icon> Recent Refunds</h3>
            <a routerLink="/refunds" class="view-all-link">View All →</a>
          </div>
          <div class="table-container">
            <table mat-table [dataSource]="summary.recentRefunds" class="refund-table">
              <ng-container matColumnDef="returnNumber">
                <th mat-header-cell *matHeaderCellDef>Return #</th>
                <td mat-cell *matCellDef="let r" class="link-cell" (click)="openDetail(r.saleReturnId)">{{ r.returnNumber }}</td>
              </ng-container>
              <ng-container matColumnDef="customerName">
                <th mat-header-cell *matHeaderCellDef>Customer</th>
                <td mat-cell *matCellDef="let r">{{ r.customerName }}</td>
              </ng-container>
              <ng-container matColumnDef="refundDate">
                <th mat-header-cell *matHeaderCellDef>Date</th>
                <td mat-cell *matCellDef="let r">{{ r.refundDate | date:'dd MMM yyyy, hh:mm a' }}</td>
              </ng-container>
              <ng-container matColumnDef="refundMethodName">
                <th mat-header-cell *matHeaderCellDef>Method</th>
                <td mat-cell *matCellDef="let r"><span class="method-pill">{{ r.refundMethodName }}</span></td>
              </ng-container>
              <ng-container matColumnDef="refundAmount">
                <th mat-header-cell *matHeaderCellDef>Amount</th>
                <td mat-cell *matCellDef="let r" class="amount-cell">৳{{ r.refundAmount | number:'1.2-2' }}</td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="recentColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: recentColumns;" class="clickable-row" (click)="openDetail(row.saleReturnId)"></tr>
            </table>
          </div>
        </mat-card>

        <div class="empty-state" *ngIf="summary.totalRefunds === 0">
          <mat-icon>currency_exchange</mat-icon>
          <h3>No Refunds in Selected Period</h3>
          <p>Try selecting "All Time" or process a refund from the Refunds page.</p>
          <a routerLink="/refunds" mat-raised-button color="primary" style="margin-top:14px;">Go to All Refunds</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .refund-summary-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .page-header {
      display: flex; justify-content: space-between; align-items: center;
      margin-bottom: 20px; padding: 20px 24px; background: white;
      border-radius: 16px; border: 1px solid #e2e8f0;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04); flex-wrap: wrap; gap: 14px;
    }
    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #4f46e5, #7c3aed);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 18px rgba(79, 70, 229, 0.25);
    }
    .header-icon mat-icon { color: white; font-size: 28px; width: 28px; height: 28px; }
    .header-left h1 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .subtitle { margin: 4px 0 0; font-size: 13px; color: #64748b; }

    .header-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .header-actions button, .header-actions a { border-radius: 10px !important; font-weight: 600 !important; }
    .btn-pdf { background: #dc2626 !important; color: white !important; }
    .btn-excel { background: #16a34a !important; color: white !important; }
    .btn-refresh { background: #1e293b !important; color: white !important; }
    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    .filter-bar {
      background: white; border-radius: 16px; padding: 14px 20px;
      margin-bottom: 20px; border: 1px solid #e2e8f0;
      display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;
    }
    .preset-pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .preset-pill {
      padding: 6px 14px; border-radius: 999px; border: 1px solid #cbd5e1;
      background: #f8fafc; color: #475569; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .preset-pill.active { background: #4f46e5; border-color: #4f46e5; color: white; }
    .date-inputs { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .date-field { width: 160px; }
    ::ng-deep .date-inputs .mat-mdc-form-field-subscript-wrapper { display: none; }
    .apply-btn { height: 48px !important; border-radius: 10px !important; }

    .loading-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 72px 20px; background: white; border-radius: 16px; border: 1px solid #e2e8f0;
    }
    .loading-state p { margin-top: 14px; color: #64748b; }

    .stats-grid {
      display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-bottom: 20px;
    }
    .stat-card {
      background: white; border-radius: 16px; padding: 18px 20px;
      display: flex; align-items: center; gap: 14px;
      border: 1px solid #e2e8f0; border-left: 4px solid #4f46e5;
    }
    .stat-card.amount { border-left-color: #ef4444; }
    .stat-card.avg { border-left-color: #f59e0b; }
    .stat-card.cash { border-left-color: #10b981; }
    .stat-card.online { border-left-color: #8b5cf6; }

    .stat-icon {
      width: 44px; height: 44px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      background: #eef2ff; color: #4f46e5;
    }
    .amount .stat-icon { background: #fee2e2; color: #dc2626; }
    .avg .stat-icon { background: #fef3c7; color: #d97706; }
    .cash .stat-icon { background: #d1fae5; color: #059669; }
    .online .stat-icon { background: #ede9fe; color: #7c3aed; }
    .stat-value { font-size: 20px; font-weight: 700; color: #0f172a; font-variant-numeric: tabular-nums; }
    .stat-label { font-size: 12px; font-weight: 600; color: #64748b; }

    .charts-row {
      display: grid; grid-template-columns: 1fr 1.3fr; gap: 20px; margin-bottom: 20px;
    }
    .chart-card, .table-card {
      border-radius: 16px !important; border: 1px solid #e2e8f0 !important;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03) !important; margin-bottom: 20px; overflow: hidden;
    }
    mat-card-title { display: flex !important; align-items: center; gap: 8px; font-size: 15px !important; font-weight: 700 !important; }
    mat-card-title mat-icon { color: #4f46e5; }
    .chart-box { height: 240px; padding-top: 12px; position: relative; }

    .card-header {
      padding: 16px 20px; border-bottom: 1px solid #e2e8f0;
      display: flex; justify-content: space-between; align-items: center;
    }
    .card-header h3 {
      display: flex; align-items: center; gap: 8px; margin: 0;
      font-size: 16px; font-weight: 700; color: #0f172a;
    }
    .card-header h3 mat-icon { color: #4f46e5; }
    .badge-pill { padding: 3px 10px; border-radius: 999px; background: #eef2ff; color: #4f46e5; font-size: 11px; font-weight: 700; }
    .view-all-link { font-size: 13px; font-weight: 600; color: #4f46e5; text-decoration: none; }

    .table-container { overflow-x: auto; }
    .refund-table { width: 100%; }
    .method-pill {
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
      background: #eef2ff; color: #3730a3;
    }
    .share-cell { display: flex; align-items: center; gap: 10px; min-width: 140px; }
    .share-track { flex: 1; height: 8px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .share-fill { height: 100%; background: linear-gradient(90deg, #4f46e5, #7c3aed); border-radius: 999px; }
    .amount-cell { font-weight: 700; color: #dc2626; font-variant-numeric: tabular-nums; }
    .link-cell { font-weight: 700; color: #4f46e5; }
    .clickable-row { cursor: pointer; }
    .clickable-row:hover { background: #f8fafc; }

    .empty-state {
      text-align: center; padding: 60px 20px; background: white; border-radius: 16px; border: 1px solid #e2e8f0;
    }
    .empty-state mat-icon { font-size: 56px; width: 56px; height: 56px; color: #cbd5e1; }
    .empty-state h3 { margin: 12px 0 6px; color: #0f172a; }
    .empty-state p { margin: 0; font-size: 13px; color: #64748b; }

    :host-context(.dark-mode) .refund-summary-container { background: #0f172a; }
    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .filter-bar,
    :host-context(.dark-mode) .stat-card,
    :host-context(.dark-mode) .chart-card,
    :host-context(.dark-mode) .table-card,
    :host-context(.dark-mode) .loading-state,
    :host-context(.dark-mode) .empty-state { background: #1e293b !important; border-color: #334155 !important; color: #f8fafc; }
    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .stat-value,
    :host-context(.dark-mode) .card-header h3 { color: #f8fafc; }
    :host-context(.dark-mode) .clickable-row:hover { background: #263348; }

    @media (max-width: 1100px) { .stats-grid { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 820px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .charts-row { grid-template-columns: 1fr; }
    }
    @media (max-width: 520px) {
      .refund-summary-container { padding: 14px; }
      .stats-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class RefundSummaryComponent implements OnInit, OnDestroy {
  @ViewChild('methodChartCanvas') methodChartCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendChartCanvas') trendChartCanvas?: ElementRef<HTMLCanvasElement>;

  private methodChart: Chart | null = null;
  private trendChart: Chart | null = null;

  summary: RefundSummaryDto | null = null;
  loading = false;
  fromDate = '';
  toDate = '';
  activePreset: 'today' | 'week' | 'month' | 'all' | 'custom' = 'all';

  displayedColumns = ['method', 'count', 'share', 'totalAmount'];
  recentColumns = ['returnNumber', 'customerName', 'refundDate', 'refundMethodName', 'refundAmount'];

  constructor(
    private saleReturnService: SaleReturnService,
    private exportService: ExportService,
    private toast: ToastService,
    private router: Router,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.setPreset('all');
  }

  ngOnDestroy(): void {
    this.ngZone.runOutsideAngular(() => {
      this.methodChart?.destroy();
      this.trendChart?.destroy();
    });
  }

  private toLocalDateStr(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  setPreset(preset: 'today' | 'week' | 'month' | 'all'): void {
    this.activePreset = preset;
    const today = new Date();
    if (preset === 'today') {
      this.fromDate = this.toLocalDateStr(today);
      this.toDate = this.toLocalDateStr(today);
    } else if (preset === 'week') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      this.fromDate = this.toLocalDateStr(start);
      this.toDate = this.toLocalDateStr(today);
    } else if (preset === 'month') {
      this.fromDate = this.toLocalDateStr(new Date(today.getFullYear(), today.getMonth(), 1));
      this.toDate = this.toLocalDateStr(today);
    } else {
      this.fromDate = '';
      this.toDate = '';
    }
    this.load();
  }

  load(): void {
    this.loading = true;
    this.saleReturnService.getRefundSummary(this.fromDate || undefined, this.toDate || undefined).subscribe({
      next: (res: any) => {
        this.loading = false;
        if (res?.success && res.data) {
          this.summary = res.data;
          setTimeout(() => this.renderCharts(), 40);
        } else {
          this.toast.error(res?.message || 'Failed to load refund summary');
        }
      },
      error: (err) => {
        this.loading = false;
        this.toast.error(err?.error?.message || 'Failed to load refund summary');
      }
    });
  }

  private renderCharts(): void {
    if (!this.summary) return;

    const methodCanvas = this.methodChartCanvas?.nativeElement;
    const methods = this.summary.refundMethods || [];
    if (methodCanvas && methods.length > 0) {
      this.ngZone.runOutsideAngular(() => {
        this.methodChart?.destroy();
        this.methodChart = new Chart(methodCanvas, {
          type: 'doughnut',
          data: {
            labels: methods.map(m => m.methodDisplay),
            datasets: [{
              data: methods.map(m => m.totalAmount),
              backgroundColor: ['#4f46e5', '#10b981', '#ec4899', '#f59e0b', '#0ea5e9', '#64748b'],
              borderWidth: 2,
              borderColor: '#ffffff'
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            cutout: '62%'
          }
        });
      });
    }

    const trendCanvas = this.trendChartCanvas?.nativeElement;
    const trend = this.summary.dailyTrend || [];
    if (trendCanvas && trend.length > 0) {
      this.ngZone.runOutsideAngular(() => {
        this.trendChart?.destroy();
        this.trendChart = new Chart(trendCanvas, {
          type: 'bar',
          data: {
            labels: trend.map(t => t.dateLabel),
            datasets: [{
              label: 'Refunded (৳)',
              data: trend.map(t => t.amount),
              backgroundColor: '#ef4444',
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 250 },
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
          }
        });
      });
    }
  }

  openDetail(id: number): void {
    this.router.navigate(['/refunds', id]);
  }

  async exportPDF(): Promise<void> {
    if (!this.summary?.refundMethods?.length) return;
    const cols: ExportColumn[] = [
      { key: 'methodDisplay', label: 'Method' },
      { key: 'count', label: 'Count' },
      { key: 'percentage', label: 'Share (%)' },
      { key: 'totalAmount', label: 'Total Amount' }
    ];
    await this.exportService.exportToPdf(this.summary.refundMethods, cols, 'Refund Summary Report', 'Refund_Summary');
  }

  async exportExcel(): Promise<void> {
    if (!this.summary?.refundMethods?.length) return;
    const cols: ExportColumn[] = [
      { key: 'methodDisplay', label: 'Method' },
      { key: 'count', label: 'Count' },
      { key: 'percentage', label: 'Share (%)' },
      { key: 'totalAmount', label: 'Total Amount' }
    ];
    await this.exportService.exportToExcel(this.summary.refundMethods, cols, 'Refund_Summary');
  }
}
