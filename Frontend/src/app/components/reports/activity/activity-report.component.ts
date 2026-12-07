// src/app/components/reports/activity/activity-report.component.ts

import { Component, OnInit, OnDestroy, ViewChild, ElementRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatDividerModule } from '@angular/material/divider';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Chart, registerables } from 'chart.js';
import { ToastService } from '../../../core/services/toast.service';
import { ExportService, ExportColumn } from '../../../core/services/export.service';
import { AuditService } from '../../../core/services/audit.service';

Chart.register(...registerables);

interface AuditLogDto {
  auditLogId: number;
  entityType: number;
  entityTypeName: string;
  entityId: number;
  action: number;
  actionName: string;
  oldValue: string | null;
  newValue: string | null;
  changedFields: string | null;
  performedBy: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  additionalInfo: string | null;
  createdAt: string;
}

interface AuditSummaryDto {
  totalActivities: number;
  todayActivities: number;
  weekActivities: number;
  monthActivities: number;
  byEntityType: { [key: string]: number };
  byAction: { [key: string]: number };
}

interface DistributionItem {
  key: string;
  value: number;
  pct: number;
  color?: string;
}

@Component({
  selector: 'app-activity-report',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule,
    MatProgressSpinnerModule, MatTableModule,
    MatDividerModule, MatChipsModule, MatTooltipModule,
    MatPaginatorModule, MatSortModule, MatSelectModule
  ],
  template: `
    <div class="activity-report-container">
      <!-- Header -->
      <header class="report-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>history</mat-icon>
          </div>
          <div>
            <h1>Activity Report</h1>
            <p class="header-subtitle">Complete real-time audit trail &amp; system activity history</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-raised-button class="btn-export btn-pdf" (click)="exportPDF()" [disabled]="loading || activities.length === 0">
            <mat-icon>picture_as_pdf</mat-icon> PDF
          </button>
          <button mat-raised-button class="btn-export btn-excel" (click)="exportExcel()" [disabled]="loading || activities.length === 0">
            <mat-icon>grid_on</mat-icon> Excel
          </button>
          <button mat-raised-button class="btn-export btn-csv" (click)="exportCSV()" [disabled]="loading || activities.length === 0">
            <mat-icon>text_snippet</mat-icon> CSV
          </button>
          <button mat-raised-button class="btn-refresh" (click)="loadReport()" [disabled]="loading">
            <mat-icon [class.spinning]="loading">refresh</mat-icon>
            {{ loading ? 'Loading...' : 'Refresh' }}
          </button>
        </div>
      </header>

      <!-- Quick Presets & Date Filter -->
      <div class="filter-bar">
        <div class="preset-pills">
          <button type="button" class="preset-pill" [class.active]="activePreset === 'today'" (click)="setPreset('today')">Today</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'week'" (click)="setPreset('week')">Last 7 Days</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'month'" (click)="setPreset('month')">This Month</button>
          <button type="button" class="preset-pill" [class.active]="activePreset === 'all'" (click)="setPreset('all')">All Time</button>
        </div>

        <div class="date-controls">
          <mat-form-field appearance="outline" class="compact-field">
            <mat-label>From Date</mat-label>
            <input matInput [matDatepicker]="fromPicker" [(ngModel)]="fromDate">
            <mat-datepicker-toggle matSuffix [for]="fromPicker"></mat-datepicker-toggle>
            <mat-datepicker #fromPicker></mat-datepicker>
          </mat-form-field>
          <mat-form-field appearance="outline" class="compact-field">
            <mat-label>To Date</mat-label>
            <input matInput [matDatepicker]="toPicker" [(ngModel)]="toDate">
            <mat-datepicker-toggle matSuffix [for]="toPicker"></mat-datepicker-toggle>
            <mat-datepicker #toPicker></mat-datepicker>
          </mat-form-field>
          <button mat-raised-button color="primary" class="apply-btn" (click)="applyDateFilter()">
            <mat-icon>filter_list</mat-icon> Apply
          </button>
          <button mat-stroked-button class="clear-btn" (click)="clearFilters()">
            <mat-icon>restart_alt</mat-icon> Reset
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="44"></mat-spinner>
        <p>Loading system activity report...</p>
      </div>

      <!-- Summary Cards -->
      <div *ngIf="!loading" class="summary-cards">
        <div class="summary-card total">
          <div class="card-icon"><mat-icon>analytics</mat-icon></div>
          <div class="card-content">
            <span class="card-value">{{ (summary?.totalActivities ?? totalCount) | number }}</span>
            <span class="card-label">Total Activities</span>
          </div>
        </div>
        <div class="summary-card today">
          <div class="card-icon"><mat-icon>today</mat-icon></div>
          <div class="card-content">
            <span class="card-value">{{ (summary?.todayActivities ?? 0) | number }}</span>
            <span class="card-label">Today</span>
          </div>
        </div>
        <div class="summary-card week">
          <div class="card-icon"><mat-icon>date_range</mat-icon></div>
          <div class="card-content">
            <span class="card-value">{{ (summary?.weekActivities ?? 0) | number }}</span>
            <span class="card-label">Last 7 Days</span>
          </div>
        </div>
        <div class="summary-card month">
          <div class="card-icon"><mat-icon>calendar_month</mat-icon></div>
          <div class="card-content">
            <span class="card-value">{{ (summary?.monthActivities ?? 0) | number }}</span>
            <span class="card-label">This Month</span>
          </div>
        </div>
      </div>

      <!-- Charts & Distribution Row -->
      <div *ngIf="!loading && (entityTypeItems.length > 0 || actionItems.length > 0)" class="charts-row">
        <div class="chart-card">
          <div class="chart-card-head">
            <h3><mat-icon>donut_large</mat-icon> Activity by Module</h3>
            <span class="badge-pill">{{ totalModulesCount }} Modules</span>
          </div>
          <div class="chart-body">
            <div class="canvas-wrap">
              <canvas #entityChartCanvas width="170" height="170"></canvas>
            </div>
            <div class="chart-items">
              <div class="chart-item" *ngFor="let item of entityTypeItems; trackBy: trackByKey">
                <span class="chart-label">{{ item.key }}</span>
                <div class="chart-bar-track">
                  <div class="chart-bar" [style.width.%]="item.pct"></div>
                </div>
                <span class="chart-value">{{ item.value }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="chart-card">
          <div class="chart-card-head">
            <h3><mat-icon>bolt</mat-icon> Activity by Action</h3>
            <span class="badge-pill">{{ totalActionsCount }} Actions</span>
          </div>
          <div class="chart-items action-bars">
            <div class="chart-item" *ngFor="let item of actionItems; trackBy: trackByKey">
              <span class="chart-label">{{ item.key }}</span>
              <div class="chart-bar-track">
                <div class="chart-bar" [style.width.%]="item.pct" [style.background]="item.color"></div>
              </div>
              <span class="chart-value">{{ item.value }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Activity Table -->
      <div *ngIf="!loading" class="table-card">
        <div class="table-header">
          <div class="table-title-row">
            <h3><mat-icon>list_alt</mat-icon> Activity Timeline</h3>
            <span class="record-pill">{{ totalCount }} total records</span>
          </div>
          <div class="table-actions">
            <mat-form-field appearance="outline" class="search-field">
              <mat-label>Search</mat-label>
              <input matInput [(ngModel)]="searchTerm" (keyup.enter)="applySearch()" (input)="onSearchInput()" placeholder="Search invoice, product, user, details...">
              <mat-icon matSuffix>search</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Module</mat-label>
              <mat-select [(value)]="entityTypeFilter" (selectionChange)="applyEntityFilter()">
                <mat-option value="all">All Modules</mat-option>
                <mat-option *ngFor="let type of entityTypeOptions" [value]="type.value">
                  {{ type.label }}
                </mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Action</mat-label>
              <mat-select [(value)]="actionFilter" (selectionChange)="applyActionFilter()">
                <mat-option value="all">All Actions</mat-option>
                <mat-option *ngFor="let act of actionOptions" [value]="act.value">
                  {{ act.label }}
                </mat-option>
              </mat-select>
            </mat-form-field>
          </div>
        </div>

        <div class="table-container">
          <table mat-table [dataSource]="dataSource" [trackBy]="trackByAuditId" class="modern-table">

            <ng-container matColumnDef="entityTypeName">
              <th mat-header-cell *matHeaderCellDef>Module</th>
              <td mat-cell *matCellDef="let row">
                <span class="module-pill">{{ row.entityTypeName }}</span>
              </td>
            </ng-container>

            <ng-container matColumnDef="entityId">
              <th mat-header-cell *matHeaderCellDef>Ref ID</th>
              <td mat-cell *matCellDef="let row" class="mono-cell">#{{ row.entityId }}</td>
            </ng-container>

            <ng-container matColumnDef="actionName">
              <th mat-header-cell *matHeaderCellDef>Action</th>
              <td mat-cell *matCellDef="let row">
                <span class="action-badge" [style.background]="getActionColor(row.actionName)">
                  {{ row.actionName }}
                </span>
              </td>
            </ng-container>

            <ng-container matColumnDef="performedBy">
              <th mat-header-cell *matHeaderCellDef>User</th>
              <td mat-cell *matCellDef="let row">
                <div class="user-cell">
                  <span class="user-avatar">{{ (row.performedBy || 'S').charAt(0).toUpperCase() }}</span>
                  <span>{{ row.performedBy || 'System' }}</span>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="changedFields">
              <th mat-header-cell *matHeaderCellDef>Summary &amp; Details</th>
              <td mat-cell *matCellDef="let row">
                <div class="details-cell">
                  <span class="detail-main">{{ row.changedFields || '—' }}</span>
                  <span class="detail-sub" *ngIf="row.additionalInfo">{{ row.additionalInfo }}</span>
                </div>
              </td>
            </ng-container>

            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>Timestamp</th>
              <td mat-cell *matCellDef="let row" class="mono-cell">
                {{ row.createdAt | date:'dd MMM yyyy, hh:mm a' }}
              </td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Inspect</th>
              <td mat-cell *matCellDef="let row">
                <button mat-icon-button color="primary" matTooltip="Inspect activity" (click)="$event.stopPropagation(); openDetail(row)">
                  <mat-icon>visibility</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;" class="clickable-row" (click)="openDetail(row)"></tr>

            <tr class="mat-row" *matNoDataRow>
              <td class="mat-cell" [attr.colspan]="displayedColumns.length">
                <div class="no-data">
                  <mat-icon>history</mat-icon>
                  <p>No activities found for this filter</p>
                  <span>Try selecting "All Time" or resetting filters</span>
                </div>
              </td>
            </tr>
          </table>

          <mat-paginator
            [pageSizeOptions]="[10, 25, 50, 100]"
            [pageSize]="pageSize"
            [pageIndex]="currentPage - 1"
            [length]="totalCount"
            (page)="onPageChange($event)"
            showFirstLastButtons>
          </mat-paginator>
        </div>
      </div>

      <!-- Detail Modal -->
      <div class="modal-backdrop" *ngIf="selectedActivity" (click)="closeDetail()">
        <div class="detail-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title-group">
              <span class="action-badge" [style.background]="getActionColor(selectedActivity.actionName)">
                {{ selectedActivity.actionName }}
              </span>
              <h3>{{ selectedActivity.entityTypeName }} #{{ selectedActivity.entityId }}</h3>
            </div>
            <button mat-icon-button (click)="closeDetail()">
              <mat-icon>close</mat-icon>
            </button>
          </div>
          <mat-divider></mat-divider>
          <div class="modal-body">
            <div class="meta-grid">
              <div class="meta-box">
                <span class="meta-k">Performed By</span>
                <span class="meta-v">{{ selectedActivity.performedBy || 'System' }}</span>
              </div>
              <div class="meta-box">
                <span class="meta-k">Timestamp</span>
                <span class="meta-v">{{ selectedActivity.createdAt | date:'medium' }}</span>
              </div>
              <div class="meta-box">
                <span class="meta-k">Module</span>
                <span class="meta-v">{{ selectedActivity.entityTypeName }}</span>
              </div>
              <div class="meta-box">
                <span class="meta-k">IP Address</span>
                <span class="meta-v">{{ selectedActivity.ipAddress || '127.0.0.1' }}</span>
              </div>
            </div>
            <div class="detail-block" *ngIf="selectedActivity.changedFields">
              <span class="block-label">Summary</span>
              <p>{{ selectedActivity.changedFields }}</p>
            </div>
            <div class="detail-block" *ngIf="selectedActivity.additionalInfo">
              <span class="block-label">Additional Details</span>
              <p>{{ selectedActivity.additionalInfo }}</p>
            </div>
            <div class="detail-block" *ngIf="selectedActivity.newValue">
              <span class="block-label">Snapshot Payload</span>
              <pre class="json-pre">{{ selectedActivity.newValue }}</pre>
            </div>
          </div>
          <div class="modal-footer">
            <button mat-stroked-button (click)="closeDetail()">Close</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .activity-report-container {
      padding: 24px;
      background: #f1f5f9;
      min-height: 100vh;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    }

    .report-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 24px;
      border-radius: 16px;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
      flex-wrap: wrap;
      gap: 14px;
    }

    .header-left { display: flex; align-items: center; gap: 16px; }
    .header-icon {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #312e81, #4f46e5);
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 8px 18px rgba(79, 70, 229, 0.25);
    }
    .header-icon mat-icon { color: white; font-size: 28px; width: 28px; height: 28px; }
    .header-left h1 { margin: 0; font-size: 22px; font-weight: 700; color: #0f172a; }
    .header-subtitle { margin: 4px 0 0; font-size: 13px; color: #64748b; }

    .header-right { display: flex; gap: 10px; flex-wrap: wrap; }
    .header-right button { border-radius: 10px !important; font-weight: 600 !important; }
    .btn-pdf { background: #dc2626 !important; color: white !important; }
    .btn-excel { background: #16a34a !important; color: white !important; }
    .btn-csv { background: #2563eb !important; color: white !important; }
    .btn-refresh { background: #1e293b !important; color: white !important; }
    .spinning { animation: spin 1s linear infinite; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

    .filter-bar {
      background: white;
      border-radius: 16px;
      padding: 16px 20px;
      margin-bottom: 20px;
      border: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }

    .preset-pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .preset-pill {
      padding: 7px 14px;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #f8fafc;
      color: #475569;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .preset-pill:hover { border-color: #4f46e5; color: #4f46e5; }
    .preset-pill.active { background: #4f46e5; border-color: #4f46e5; color: white; }

    .date-controls { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .compact-field { width: 165px; }
    ::ng-deep .compact-field .mat-mdc-form-field-subscript-wrapper { display: none; }

    .loading-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 72px 20px; background: white; border-radius: 16px; border: 1px solid #e2e8f0;
    }
    .loading-state p { margin-top: 14px; color: #64748b; font-weight: 500; }

    .summary-cards {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 16px;
      margin-bottom: 20px;
    }

    .summary-card {
      background: white;
      border-radius: 16px;
      padding: 18px 20px;
      display: flex;
      align-items: center;
      gap: 14px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
      border-left: 4px solid #4f46e5;
    }
    .summary-card.total { border-left-color: #4f46e5; }
    .summary-card.today { border-left-color: #f59e0b; }
    .summary-card.week { border-left-color: #3b82f6; }
    .summary-card.month { border-left-color: #10b981; }

    .card-icon {
      width: 46px; height: 46px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      background: #eef2ff; color: #4f46e5;
    }
    .today .card-icon { background: #fef3c7; color: #d97706; }
    .week .card-icon { background: #dbeafe; color: #2563eb; }
    .month .card-icon { background: #d1fae5; color: #059669; }
    .card-content { display: flex; flex-direction: column; }
    .card-value { font-size: 24px; font-weight: 700; color: #0f172a; font-variant-numeric: tabular-nums; }
    .card-label { font-size: 12px; font-weight: 500; color: #64748b; }

    .charts-row {
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      gap: 20px;
      margin-bottom: 20px;
    }

    .chart-card {
      background: white;
      border-radius: 16px;
      padding: 20px 24px;
      border: 1px solid #e2e8f0;
      min-width: 0;
    }
    .chart-card-head {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
    }
    .chart-card-head h3 {
      margin: 0; font-size: 15px; font-weight: 700; color: #0f172a;
      display: flex; align-items: center; gap: 8px;
    }
    .chart-card-head mat-icon { color: #4f46e5; font-size: 20px; width: 20px; height: 20px; }
    .badge-pill, .record-pill {
      padding: 4px 10px; border-radius: 999px; background: #eef2ff;
      color: #4f46e5; font-size: 11px; font-weight: 600;
    }

    .chart-body { display: flex; gap: 20px; align-items: center; }
    .canvas-wrap { width: 170px; height: 170px; flex-shrink: 0; position: relative; overflow: hidden; }
    .chart-items { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
    .chart-item { display: flex; align-items: center; gap: 10px; }
    .chart-label { font-size: 12px; font-weight: 500; color: #475569; min-width: 95px; }
    .chart-bar-track { flex: 1; height: 8px; background: #f1f5f9; border-radius: 999px; overflow: hidden; }
    .chart-bar { height: 100%; background: linear-gradient(90deg, #4f46e5, #3b82f6); border-radius: 999px; }
    .chart-value { font-size: 12px; font-weight: 700; color: #0f172a; min-width: 34px; text-align: right; }

    .table-card {
      background: white;
      border-radius: 16px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
    }
    .table-header {
      padding: 18px 22px;
      border-bottom: 1px solid #e2e8f0;
    }
    .table-title-row {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;
    }
    .table-title-row h3 {
      margin: 0; font-size: 16px; font-weight: 700; color: #0f172a;
      display: flex; align-items: center; gap: 8px;
    }
    .table-actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
    .search-field { flex: 2; min-width: 220px; }
    .filter-field { flex: 1; min-width: 150px; }
    ::ng-deep .table-actions .mat-mdc-form-field-subscript-wrapper { display: none; }

    .table-container { overflow-x: auto; }
    .modern-table { width: 100%; }
    .modern-table th {
      background: #f8fafc; color: #475569; font-weight: 700; font-size: 11px;
      text-transform: uppercase; letter-spacing: 0.4px;
    }
    .clickable-row { cursor: pointer; transition: background 0.15s ease; }
    .clickable-row:hover { background: #f8fafc; }

    .module-pill {
      display: inline-block; padding: 4px 10px; border-radius: 8px;
      background: #eef2ff; color: #3730a3; font-size: 12px; font-weight: 600;
    }
    .mono-cell { font-variant-numeric: tabular-nums; font-size: 12px; color: #475569; white-space: nowrap; }
    .action-badge {
      display: inline-block; padding: 4px 11px; border-radius: 999px;
      font-size: 11px; font-weight: 600; color: white; white-space: nowrap;
    }
    .user-cell { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #0f172a; }
    .user-avatar {
      width: 26px; height: 26px; border-radius: 50%; background: #e0e7ff; color: #3730a3;
      display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700;
    }
    .details-cell { display: flex; flex-direction: column; gap: 2px; padding: 6px 0; }
    .detail-main { font-size: 13px; font-weight: 600; color: #0f172a; }
    .detail-sub { font-size: 11px; color: #64748b; }

    .no-data { text-align: center; padding: 48px 20px; color: #94a3b8; }
    .no-data mat-icon { font-size: 48px; width: 48px; height: 48px; color: #cbd5e1; }
    .no-data p { margin: 8px 0 4px; font-size: 15px; font-weight: 600; color: #475569; }
    .no-data span { font-size: 12px; }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55);
      display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px;
      backdrop-filter: blur(2px);
    }
    .detail-modal {
      background: white; border-radius: 16px; width: 100%; max-width: 560px;
      box-shadow: 0 24px 64px rgba(15, 23, 42, 0.25); overflow: hidden;
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center; padding: 16px 20px;
    }
    .modal-title-group { display: flex; align-items: center; gap: 10px; }
    .modal-title-group h3 { margin: 0; font-size: 17px; font-weight: 700; color: #0f172a; }
    .modal-body { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .meta-box { background: #f8fafc; padding: 10px 12px; border-radius: 10px; display: flex; flex-direction: column; gap: 2px; }
    .meta-k { font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase; }
    .meta-v { font-size: 13px; color: #0f172a; font-weight: 600; }
    .detail-block { display: flex; flex-direction: column; gap: 4px; }
    .block-label { font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; }
    .detail-block p { margin: 0; font-size: 13px; color: #1e293b; background: #f8fafc; padding: 10px 12px; border-radius: 8px; }
    .json-pre {
      margin: 0; font-size: 12px; background: #0f172a; color: #e2e8f0;
      padding: 12px; border-radius: 8px; overflow-x: auto;
    }
    .modal-footer { padding: 12px 20px; border-top: 1px solid #e2e8f0; display: flex; justify-content: flex-end; }

    /* Dark Mode */
    :host-context(.dark-mode) .activity-report-container { background: #0f172a; }
    :host-context(.dark-mode) .report-header,
    :host-context(.dark-mode) .filter-bar,
    :host-context(.dark-mode) .summary-card,
    :host-context(.dark-mode) .chart-card,
    :host-context(.dark-mode) .table-card,
    :host-context(.dark-mode) .loading-state,
    :host-context(.dark-mode) .detail-modal { background: #1e293b; border-color: #334155; color: #f8fafc; }
    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .card-value,
    :host-context(.dark-mode) .chart-card-head h3,
    :host-context(.dark-mode) .chart-value,
    :host-context(.dark-mode) .table-title-row h3,
    :host-context(.dark-mode) .detail-main,
    :host-context(.dark-mode) .user-cell,
    :host-context(.dark-mode) .modal-title-group h3,
    :host-context(.dark-mode) .meta-v { color: #f8fafc; }
    :host-context(.dark-mode) .modern-table th { background: #0f172a; color: #cbd5e1; }
    :host-context(.dark-mode) .clickable-row:hover { background: #263348; }
    :host-context(.dark-mode) .meta-box,
    :host-context(.dark-mode) .detail-block p { background: #0f172a; color: #e2e8f0; }

    @media (max-width: 960px) {
      .summary-cards { grid-template-columns: repeat(2, 1fr); }
      .charts-row { grid-template-columns: 1fr; }
    }
    @media (max-width: 600px) {
      .activity-report-container { padding: 14px; }
      .summary-cards { grid-template-columns: 1fr; }
      .chart-body { flex-direction: column; align-items: stretch; }
      .canvas-wrap { margin: 0 auto; }
      .compact-field { width: 100%; }
    }
  `]
})
export class ActivityReportComponent implements OnInit, OnDestroy {
  @ViewChild('entityChartCanvas') entityChartCanvas?: ElementRef<HTMLCanvasElement>;
  private entityChart: Chart | null = null;
  private searchTimer: any;

  summary: AuditSummaryDto | null = null;
  entityTypeItems: DistributionItem[] = [];
  actionItems: DistributionItem[] = [];
  totalModulesCount = 0;
  totalActionsCount = 0;

  activities: AuditLogDto[] = [];
  dataSource = new MatTableDataSource<AuditLogDto>([]);
  selectedActivity: AuditLogDto | null = null;

  fromDate: Date | null = null;
  toDate: Date | null = null;
  activePreset: 'today' | 'week' | 'month' | 'all' | 'custom' = 'all';
  entityTypeFilter: number | 'all' = 'all';
  actionFilter: number | 'all' = 'all';
  searchTerm = '';

  pageSize = 10;
  currentPage = 1;
  totalCount = 0;

  loading = false;
  displayedColumns = ['entityTypeName', 'entityId', 'actionName', 'performedBy', 'changedFields', 'createdAt', 'actions'];

  entityTypeOptions = [
    { value: 0, label: 'Sale' },
    { value: 1, label: 'Purchase' },
    { value: 2, label: 'Payment' },
    { value: 3, label: 'Sale Return' },
    { value: 4, label: 'Expense' },
    { value: 5, label: 'Product' },
    { value: 6, label: 'Customer' },
    { value: 7, label: 'Supplier' },
    { value: 8, label: 'Stock Adjustment' },
    { value: 9, label: 'Category' },
    { value: 10, label: 'Brand' },
    { value: 12, label: 'User' }
  ];

  actionOptions = [
    { value: 0, label: 'Created' },
    { value: 1, label: 'Updated' },
    { value: 4, label: 'Paid' },
    { value: 5, label: 'Refunded' },
    { value: 6, label: 'Stock Adjusted' },
    { value: 9, label: 'Received' },
    { value: 10, label: 'Cancelled' },
    { value: 11, label: 'Hold' },
    { value: 12, label: 'Completed' }
  ];

  constructor(
    private auditService: AuditService,
    private toast: ToastService,
    private exportService: ExportService,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.setPreset('all', false);
    this.loadReport();
  }

  ngOnDestroy(): void {
    this.ngZone.runOutsideAngular(() => {
      this.entityChart?.destroy();
    });
    if (this.searchTimer) clearTimeout(this.searchTimer);
  }

  trackByKey = (_: number, item: DistributionItem) => item.key;
  trackByAuditId = (_: number, item: AuditLogDto) => item.auditLogId;

  private toLocalDateStr(d: Date): string {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  setPreset(preset: 'today' | 'week' | 'month' | 'all', reload: boolean = true): void {
    this.activePreset = preset;
    const today = new Date();
    if (preset === 'today') {
      this.fromDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      this.toDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    } else if (preset === 'week') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      this.fromDate = start;
      this.toDate = today;
    } else if (preset === 'month') {
      this.fromDate = new Date(today.getFullYear(), today.getMonth(), 1);
      this.toDate = today;
    } else {
      this.fromDate = null;
      this.toDate = null;
    }

    if (reload) {
      this.currentPage = 1;
      this.loadActivities();
    }
  }

  private buildFilterParams(): any {
    const params: any = {
      page: this.currentPage,
      pageSize: this.pageSize
    };
    if (this.fromDate) params.fromDate = this.toLocalDateStr(this.fromDate);
    if (this.toDate) params.toDate = this.toLocalDateStr(this.toDate);
    if (this.entityTypeFilter !== 'all') params.entityType = this.entityTypeFilter;
    if (this.actionFilter !== 'all') params.action = this.actionFilter;
    if (this.searchTerm.trim()) params.searchTerm = this.searchTerm.trim();
    return params;
  }

  loadReport(): void {
    this.loading = true;
    forkJoin({
      summary: this.auditService.getSummary().pipe(catchError(() => of(null))),
      history: this.auditService.getHistory(this.buildFilterParams()).pipe(catchError(() => of(null)))
    }).subscribe(({ summary, history }) => {
      this.loading = false;

      if (summary?.success && summary.data) {
        this.summary = summary.data;
        this.computeDistributions();
      } else {
        this.summary = this.summary ?? {
          totalActivities: 0,
          todayActivities: 0,
          weekActivities: 0,
          monthActivities: 0,
          byEntityType: {},
          byAction: {}
        };
      }

      if (history?.success) {
        const items = Array.isArray(history.data) ? history.data : (history.data?.items || []);
        this.activities = items;
        this.totalCount = history.totalCount ?? history.data?.totalCount ?? items.length;
        this.dataSource.data = this.activities;
      } else {
        this.activities = [];
        this.dataSource.data = [];
        this.toast.error('Failed to load activities.');
      }

      setTimeout(() => this.renderChart(), 30);
    });
  }

  loadActivities(): void {
    this.loading = true;
    this.auditService.getHistory(this.buildFilterParams()).subscribe({
      next: (res) => {
        this.loading = false;
        if (res?.success) {
          const items = Array.isArray(res.data) ? res.data : (res.data?.items || []);
          this.activities = items;
          this.totalCount = res.totalCount ?? res.data?.totalCount ?? items.length;
          this.dataSource.data = this.activities;
          setTimeout(() => this.renderChart(), 30);
        } else {
          this.activities = [];
          this.dataSource.data = [];
          this.toast.error(res?.message || 'Failed to load activities.');
        }
      },
      error: () => {
        this.loading = false;
        this.activities = [];
        this.dataSource.data = [];
        this.toast.error('Failed to load activities.');
      }
    });
  }

  private computeDistributions(): void {
    if (!this.summary) return;
    const total = this.summary.totalActivities || 0;

    const allEntities = Object.entries(this.summary.byEntityType || {})
      .map(([key, value]) => ({
        key,
        value,
        pct: total > 0 ? Math.round((value / total) * 100) : 0
      }))
      .sort((a, b) => b.value - a.value);

    this.totalModulesCount = allEntities.length;
    this.entityTypeItems = allEntities.slice(0, 6);

    const allActions = Object.entries(this.summary.byAction || {})
      .map(([key, value]) => ({
        key,
        value,
        pct: total > 0 ? Math.round((value / total) * 100) : 0,
        color: this.getActionColor(key)
      }))
      .sort((a, b) => b.value - a.value);

    this.totalActionsCount = allActions.length;
    this.actionItems = allActions.slice(0, 8);
  }

  private renderChart(): void {
    const canvas = this.entityChartCanvas?.nativeElement;
    if (!canvas || this.entityTypeItems.length === 0) return;

    this.ngZone.runOutsideAngular(() => {
      this.entityChart?.destroy();
      const palette = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
      this.entityChart = new Chart(canvas, {
        type: 'doughnut',
        data: {
          labels: this.entityTypeItems.map(e => e.key),
          datasets: [{
            data: this.entityTypeItems.map(e => e.value),
            backgroundColor: palette,
            borderWidth: 2,
            borderColor: '#ffffff'
          }]
        },
        options: {
          responsive: false,
          maintainAspectRatio: false,
          animation: { duration: 250 },
          cutout: '64%',
          plugins: {
            legend: { display: false }
          }
        }
      });
    });
  }

  applyDateFilter(): void {
    this.activePreset = 'custom';
    this.currentPage = 1;
    this.loadActivities();
  }

  clearFilters(): void {
    this.entityTypeFilter = 'all';
    this.actionFilter = 'all';
    this.searchTerm = '';
    this.currentPage = 1;
    this.setPreset('all', true);
  }

  onSearchInput(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.currentPage = 1;
      this.loadActivities();
    }, 300);
  }

  applySearch(): void {
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.currentPage = 1;
    this.loadActivities();
  }

  applyEntityFilter(): void {
    this.currentPage = 1;
    this.loadActivities();
  }

  applyActionFilter(): void {
    this.currentPage = 1;
    this.loadActivities();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex + 1;
    this.loadActivities();
  }

  openDetail(row: AuditLogDto): void {
    this.selectedActivity = row;
  }

  closeDetail(): void {
    this.selectedActivity = null;
  }

  getActionColor(action: string): string {
    const colors: { [key: string]: string } = {
      Created: '#10b981',
      Updated: '#3b82f6',
      Deleted: '#ef4444',
      'Status Changed': '#f59e0b',
      Paid: '#059669',
      Refunded: '#f59e0b',
      'Stock Adjusted': '#6366f1',
      Received: '#06b6d4',
      Approved: '#10b981',
      Rejected: '#ef4444',
      Completed: '#10b981',
      Hold: '#f59e0b',
      Cancelled: '#ef4444'
    };
    return colors[action] || '#64748b';
  }

  private getExportRows(): any[] {
    return this.activities.map(a => ({
      module: a.entityTypeName,
      refId: `#${a.entityId}`,
      action: a.actionName,
      performedBy: a.performedBy || 'System',
      summary: a.changedFields || '-',
      details: a.additionalInfo || '-',
      createdAt: new Date(a.createdAt).toLocaleString()
    }));
  }

  private getExportColumns(): ExportColumn[] {
    return [
      { key: 'module', label: 'Module' },
      { key: 'refId', label: 'Ref ID' },
      { key: 'action', label: 'Action' },
      { key: 'performedBy', label: 'User' },
      { key: 'summary', label: 'Summary' },
      { key: 'createdAt', label: 'Time' }
    ];
  }

  async exportPDF(): Promise<void> {
    if (this.activities.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    await this.exportService.exportToPdf(
      this.getExportRows(),
      this.getExportColumns(),
      `Activity Report - ${new Date().toLocaleDateString()}`,
      'Activity_Report'
    );
  }

  async exportExcel(): Promise<void> {
    if (this.activities.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    await this.exportService.exportToExcel(this.getExportRows(), this.getExportColumns(), 'Activity_Report');
  }

  exportCSV(): void {
    if (this.activities.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }
    this.exportService.exportToCsv(this.getExportRows(), this.getExportColumns(), 'Activity_Report');
  }
}
