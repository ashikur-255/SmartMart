// src/app/components/dashboard/settings/settings.component.ts
import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';

interface SettingsData {
  general: {
    companyName: string;
    currency: string;
    timezone: string;
    address: string;
    phone: string;
    email: string;
  };
  invoice: {
    invoicePrefix: string;
    footerText: string;
    paymentTerms: string;
  };
  pos: {
    defaultCustomer: string;
    defaultPayment: string;
    autoPrint: boolean;
    autoFocusBarcode: boolean;
  };
  lastBackup: string | null;
}

const DEFAULT_SETTINGS: SettingsData = {
  general: {
    companyName: 'SmartMart POS',
    currency: 'BDT',
    timezone: 'Asia/Dhaka',
    address: 'House #123, Road #45, Dhaka 1212',
    phone: '+880 1234-567890',
    email: 'info@smartmart.com'
  },
  invoice: {
    invoicePrefix: 'INV-',
    footerText: 'Thank you for your business!',
    paymentTerms: 'Cash'
  },
  pos: {
    defaultCustomer: 'Walk-in Customer',
    defaultPayment: 'Cash',
    autoPrint: true,
    autoFocusBarcode: true
  },
  lastBackup: null
};

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  template: `
    <div class="settings-container">

      <!-- ─── Hero Header ───────────────────────────────────────── -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>settings</mat-icon>
          </div>
          <div>
            <h1>System Settings</h1>
            <p class="header-subtitle">Configure business info, invoicing, POS behavior, and configuration backups</p>
          </div>
        </div>
        <div class="header-right">
          <button
            mat-stroked-button
            class="btn-reset"
            type="button"
            (click)="resetToDefaults()">
            <mat-icon>restart_alt</mat-icon>
            Reset Defaults
          </button>

          <button
            mat-raised-button
            color="primary"
            class="btn-save-all"
            type="button"
            (click)="saveAll()"
            [disabled]="generalForm.invalid || invoiceForm.invalid || posForm.invalid">
            <mat-icon>done_all</mat-icon>
            Save All
          </button>

          <button mat-stroked-button class="btn-back" type="button" (click)="goBack()">
            <mat-icon>arrow_back</mat-icon> Back
          </button>
        </div>
      </div>

      <!-- ─── Settings Grid ────────────────────────────────────── -->
      <div class="settings-grid">

        <!-- ─── General Settings ──────────────────────────────── -->
        <mat-card class="settings-card">
          <div class="card-header-bar">
            <div class="card-header-left">
              <div class="card-badge orange">
                <mat-icon>business</mat-icon>
              </div>
              <div>
                <h3>General Settings</h3>
                <p>Company &amp; regional preferences</p>
              </div>
            </div>
            <span class="state-pill" [class.dirty]="generalForm.dirty">
              {{ generalForm.dirty ? 'Unsaved' : 'Saved' }}
            </span>
          </div>

          <mat-card-content class="card-body">
            <form [formGroup]="generalForm" (ngSubmit)="saveGeneral()" class="settings-form">
              <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
                <mat-label>Company Name</mat-label>
                <input matInput formControlName="companyName" placeholder="Enter company name" required>
                <mat-icon matSuffix>storefront</mat-icon>
                <mat-error *ngIf="generalForm.get('companyName')?.hasError('required')">
                  Company name is required
                </mat-error>
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Currency</mat-label>
                  <mat-select formControlName="currency">
                    <mat-option value="BDT">BDT (৳)</mat-option>
                    <mat-option value="USD">USD ($)</mat-option>
                    <mat-option value="EUR">EUR (€)</mat-option>
                    <mat-option value="GBP">GBP (£)</mat-option>
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Timezone</mat-label>
                  <mat-select formControlName="timezone">
                    <mat-option value="Asia/Dhaka">Asia/Dhaka (UTC+6)</mat-option>
                    <mat-option value="Asia/Kolkata">Asia/Kolkata (UTC+5:30)</mat-option>
                    <mat-option value="UTC">UTC</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
                <mat-label>Business Address</mat-label>
                <textarea matInput formControlName="address" rows="2" placeholder="Enter company address"></textarea>
                <mat-icon matSuffix>location_on</mat-icon>
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Phone</mat-label>
                  <input matInput formControlName="phone" placeholder="Enter phone number">
                  <mat-icon matSuffix>call</mat-icon>
                </mat-form-field>

                <mat-form-field appearance="outline" subscriptSizing="dynamic">
                  <mat-label>Email</mat-label>
                  <input matInput formControlName="email" type="email" placeholder="Enter email">
                  <mat-icon matSuffix>mail_outline</mat-icon>
                  <mat-error *ngIf="generalForm.get('email')?.hasError('email')">
                    Enter a valid email address
                  </mat-error>
                </mat-form-field>
              </div>

              <div class="form-actions">
                <button mat-raised-button color="primary" type="submit" [disabled]="generalForm.invalid || savingGeneral">
                  <mat-spinner *ngIf="savingGeneral" diameter="18" class="btn-spinner"></mat-spinner>
                  <mat-icon *ngIf="!savingGeneral">save</mat-icon>
                  {{ savingGeneral ? 'Saving...' : 'Save General Settings' }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        <!-- ─── Invoice Settings ──────────────────────────────── -->
        <mat-card class="settings-card">
          <div class="card-header-bar">
            <div class="card-header-left">
              <div class="card-badge indigo">
                <mat-icon>receipt_long</mat-icon>
              </div>
              <div>
                <h3>Invoice Settings</h3>
                <p>Invoice numbering, footer &amp; billing terms</p>
              </div>
            </div>
            <span class="state-pill" [class.dirty]="invoiceForm.dirty">
              {{ invoiceForm.dirty ? 'Unsaved' : 'Saved' }}
            </span>
          </div>

          <mat-card-content class="card-body">
            <form [formGroup]="invoiceForm" (ngSubmit)="saveInvoice()" class="settings-form">
              <mat-form-field appearance="outline" class="full-width has-hint" subscriptSizing="dynamic">
                <mat-label>Invoice Prefix</mat-label>
                <input matInput formControlName="invoicePrefix" placeholder="e.g. INV-">
                <mat-icon matSuffix>tag</mat-icon>
                <mat-hint>Prefix applied to generated invoice numbers</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width has-hint" subscriptSizing="dynamic">
                <mat-label>Footer Text</mat-label>
                <textarea matInput formControlName="footerText" rows="2" placeholder="Enter invoice footer text"></textarea>
                <mat-hint>Printed at the bottom of receipts &amp; PDF invoices</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
                <mat-label>Default Payment Terms</mat-label>
                <mat-select formControlName="paymentTerms">
                  <mat-option value="Cash">Cash (Immediate)</mat-option>
                  <mat-option value="Due 7 Days">Due 7 Days</mat-option>
                  <mat-option value="Due 15 Days">Due 15 Days</mat-option>
                  <mat-option value="Due 30 Days">Due 30 Days</mat-option>
                </mat-select>
              </mat-form-field>

              <div class="form-actions">
                <button mat-raised-button color="primary" type="submit" [disabled]="invoiceForm.invalid || savingInvoice">
                  <mat-spinner *ngIf="savingInvoice" diameter="18" class="btn-spinner"></mat-spinner>
                  <mat-icon *ngIf="!savingInvoice">save</mat-icon>
                  {{ savingInvoice ? 'Saving...' : 'Save Invoice Settings' }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        <!-- ─── POS Settings ──────────────────────────────────── -->
        <mat-card class="settings-card">
          <div class="card-header-bar">
            <div class="card-header-left">
              <div class="card-badge sky">
                <mat-icon>point_of_sale</mat-icon>
              </div>
              <div>
                <h3>POS Settings</h3>
                <p>Checkout &amp; scanner behavior preferences</p>
              </div>
            </div>
            <span class="state-pill" [class.dirty]="posForm.dirty">
              {{ posForm.dirty ? 'Unsaved' : 'Saved' }}
            </span>
          </div>

          <mat-card-content class="card-body">
            <form [formGroup]="posForm" (ngSubmit)="savePOS()" class="settings-form">
              <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
                <mat-label>Default Customer Label</mat-label>
                <input matInput formControlName="defaultCustomer" placeholder="Walk-in Customer">
                <mat-icon matSuffix>person_outline</mat-icon>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width" subscriptSizing="dynamic">
                <mat-label>Default Payment Method</mat-label>
                <mat-select formControlName="defaultPayment">
                  <mat-option value="Cash">Cash</mat-option>
                  <mat-option value="Card">Card</mat-option>
                  <mat-option value="bKash">bKash</mat-option>
                  <mat-option value="Nagad">Nagad</mat-option>
                  <mat-option value="Rocket">Rocket</mat-option>
                </mat-select>
              </mat-form-field>

              <div class="toggle-box">
                <div class="toggle-item">
                  <div>
                    <div class="toggle-title">Auto Print Invoice</div>
                    <div class="toggle-desc">Automatically open print dialog after checkout</div>
                  </div>
                  <mat-slide-toggle formControlName="autoPrint" color="primary"></mat-slide-toggle>
                </div>

                <div class="toggle-item">
                  <div>
                    <div class="toggle-title">Auto Focus Barcode Input</div>
                    <div class="toggle-desc">Keep cursor ready for barcode scanner on POS load</div>
                  </div>
                  <mat-slide-toggle formControlName="autoFocusBarcode" color="primary"></mat-slide-toggle>
                </div>
              </div>

              <div class="form-actions">
                <button mat-raised-button color="primary" type="submit" [disabled]="posForm.invalid || savingPOS">
                  <mat-spinner *ngIf="savingPOS" diameter="18" class="btn-spinner"></mat-spinner>
                  <mat-icon *ngIf="!savingPOS">save</mat-icon>
                  {{ savingPOS ? 'Saving...' : 'Save POS Settings' }}
                </button>
              </div>
            </form>
          </mat-card-content>
        </mat-card>

        <!-- ─── Backup & Restore ──────────────────────────────── -->
        <mat-card class="settings-card backup-card">
          <div class="card-header-bar">
            <div class="card-header-left">
              <div class="card-badge emerald">
                <mat-icon>backup</mat-icon>
              </div>
              <div>
                <h3>Backup &amp; Restore</h3>
                <p>Export settings to JSON or restore from a backup file</p>
              </div>
            </div>
          </div>

          <mat-card-content class="card-body">
            <div class="backup-panel">
              <p class="backup-summary">
                Download a portable JSON snapshot of your General, Invoice, and POS configurations, or import a previously exported file.
              </p>

              <div class="backup-actions">
                <button
                  mat-raised-button
                  class="btn-backup"
                  type="button"
                  (click)="createBackup()"
                  [disabled]="backupRunning">
                  <mat-spinner *ngIf="backupRunning" diameter="18" class="btn-spinner"></mat-spinner>
                  <mat-icon *ngIf="!backupRunning">download</mat-icon>
                  {{ backupRunning ? 'Exporting...' : 'Download JSON Backup' }}
                </button>

                <button
                  mat-stroked-button
                  class="btn-import"
                  type="button"
                  (click)="fileInput.click()">
                  <mat-icon>upload_file</mat-icon>
                  Import JSON File
                </button>

                <button
                  mat-stroked-button
                  class="btn-restore"
                  type="button"
                  (click)="restoreLastSnapshot()">
                  <mat-icon>restore</mat-icon>
                  Restore Last Saved
                </button>

                <input
                  #fileInput
                  type="file"
                  accept="application/json,.json"
                  style="display: none"
                  (change)="onFileSelected($event)">
              </div>

              <div class="backup-info" [class.empty]="!lastBackup">
                <mat-icon>{{ lastBackup ? 'verified' : 'info_outline' }}</mat-icon>
                <span *ngIf="lastBackup">
                  Last backup created: <strong>{{ lastBackup | date:'dd MMM yyyy, hh:mm a' }}</strong>
                </span>
                <span *ngIf="!lastBackup">
                  No backup exported yet in this browser.
                </span>
              </div>
            </div>
          </mat-card-content>
        </mat-card>

      </div>

    </div>
  `,
  styles: [`
    .settings-container {
      padding: 24px;
      max-width: 1400px;
      margin: 0 auto;
      background: #f1f5f9;
      min-height: 100vh;
    }

    /* ─── Header ─── */
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
      background: #ffffff;
      padding: 20px 24px;
      border-radius: 16px;
      margin-bottom: 24px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04);
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header-icon {
      width: 52px;
      height: 52px;
      background: linear-gradient(135deg, #ea580c, #f97316);
      border-radius: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 20px rgba(234, 88, 12, 0.25);
      flex-shrink: 0;
    }

    .header-icon mat-icon {
      color: #ffffff;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .header-left h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
    }

    .header-subtitle {
      margin: 4px 0 0;
      font-size: 13.5px;
      color: #64748b;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn-reset,
    .btn-save-all,
    .btn-back {
      height: 40px;
      border-radius: 10px !important;
      font-weight: 600 !important;
    }

    /* ─── Grid & Cards ─── */
    .settings-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
    }

    .settings-card {
      border-radius: 16px !important;
      border: 1px solid #e2e8f0 !important;
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.04) !important;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .card-header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 18px 22px;
      border-bottom: 1px solid #f1f5f9;
    }

    .card-header-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .card-badge {
      width: 42px;
      height: 42px;
      border-radius: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .card-badge.orange { background: #ffedd5; color: #ea580c; }
    .card-badge.indigo { background: #eef2ff; color: #4f46e5; }
    .card-badge.sky { background: #e0f2fe; color: #0284c7; }
    .card-badge.emerald { background: #dcfce7; color: #16a34a; }

    .card-header-left h3 {
      margin: 0;
      font-size: 16.5px;
      font-weight: 700;
      color: #0f172a;
    }

    .card-header-left p {
      margin: 2px 0 0;
      font-size: 12.5px;
      color: #64748b;
    }

    .state-pill {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      background: #dcfce7;
      color: #15803d;
    }

    .state-pill.dirty {
      background: #fef3c7;
      color: #b45309;
    }

    .card-body {
      padding: 20px 22px 22px !important;
      flex: 1;
      display: flex;
      flex-direction: column;
    }

    /* ─── Forms (Clean Spacing, Zero Hint Overlap) ─── */
    .settings-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
      height: 100%;
    }

    .has-hint {
      margin-bottom: 4px;
    }

    .full-width {
      width: 100%;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }

    /* ─── Toggle Panel ─── */
    .toggle-box {
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px 16px;
    }

    .toggle-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .toggle-title {
      font-size: 13.5px;
      font-weight: 600;
      color: #0f172a;
    }

    .toggle-desc {
      font-size: 12px;
      color: #64748b;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: auto;
      padding-top: 8px;
    }

    .form-actions button {
      min-width: 170px;
      height: 42px;
      border-radius: 10px !important;
      font-weight: 600 !important;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }

    .btn-spinner {
      display: inline-block;
    }

    /* ─── Backup Panel ─── */
    .backup-panel {
      display: flex;
      flex-direction: column;
      gap: 18px;
      height: 100%;
    }

    .backup-summary {
      margin: 0;
      font-size: 13.5px;
      line-height: 1.55;
      color: #64748b;
    }

    .backup-actions {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .backup-actions button {
      height: 42px;
      border-radius: 10px !important;
      font-weight: 600 !important;
    }

    .btn-backup {
      background: linear-gradient(135deg, #16a34a, #15803d) !important;
      color: #ffffff !important;
    }

    .backup-info {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: auto;
      padding: 12px 14px;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 10px;
      font-size: 13px;
      color: #166534;
    }

    .backup-info.empty {
      background: #f8fafc;
      border-color: #e2e8f0;
      color: #64748b;
    }

    /* ─── Dark Mode Support ─── */
    :host-context(.dark-mode) .settings-container {
      background: #0f172a;
    }

    :host-context(.dark-mode) .page-header,
    :host-context(.dark-mode) .settings-card {
      background: #1e293b !important;
      border-color: #334155 !important;
      color: #e2e8f0 !important;
    }

    :host-context(.dark-mode) .header-left h1,
    :host-context(.dark-mode) .card-header-left h3,
    :host-context(.dark-mode) .toggle-title {
      color: #f8fafc !important;
    }

    :host-context(.dark-mode) .header-subtitle,
    :host-context(.dark-mode) .card-header-left p,
    :host-context(.dark-mode) .toggle-desc,
    :host-context(.dark-mode) .backup-summary {
      color: #94a3b8 !important;
    }

    :host-context(.dark-mode) .card-header-bar {
      border-bottom-color: #334155;
    }

    :host-context(.dark-mode) .toggle-box,
    :host-context(.dark-mode) .backup-info.empty {
      background: #0f172a;
      border-color: #334155;
      color: #94a3b8;
    }

    :host-context(.dark-mode) .backup-info:not(.empty) {
      background: rgba(22, 163, 74, 0.14);
      border-color: rgba(34, 197, 94, 0.35);
      color: #86efac;
    }

    @media (max-width: 1024px) {
      .settings-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 768px) {
      .settings-container {
        padding: 12px;
      }

      .form-row {
        grid-template-columns: 1fr;
      }

      .form-actions button,
      .backup-actions button {
        width: 100%;
      }
    }
  `]
})
export class SettingsComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  savingGeneral = false;
  savingInvoice = false;
  savingPOS = false;
  backupRunning = false;
  lastBackup: string | null = null;

  generalForm: FormGroup;
  invoiceForm: FormGroup;
  posForm: FormGroup;

  constructor(
    private toast: ToastService,
    private confirmService: ConfirmService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.generalForm = this.fb.group({
      companyName: [DEFAULT_SETTINGS.general.companyName, Validators.required],
      currency: [DEFAULT_SETTINGS.general.currency],
      timezone: [DEFAULT_SETTINGS.general.timezone],
      address: [DEFAULT_SETTINGS.general.address],
      phone: [DEFAULT_SETTINGS.general.phone],
      email: [DEFAULT_SETTINGS.general.email, Validators.email]
    });

    this.invoiceForm = this.fb.group({
      invoicePrefix: [DEFAULT_SETTINGS.invoice.invoicePrefix],
      footerText: [DEFAULT_SETTINGS.invoice.footerText],
      paymentTerms: [DEFAULT_SETTINGS.invoice.paymentTerms]
    });

    this.posForm = this.fb.group({
      defaultCustomer: [DEFAULT_SETTINGS.pos.defaultCustomer],
      defaultPayment: [DEFAULT_SETTINGS.pos.defaultPayment],
      autoPrint: [DEFAULT_SETTINGS.pos.autoPrint],
      autoFocusBarcode: [DEFAULT_SETTINGS.pos.autoFocusBarcode]
    });
  }

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    const raw = localStorage.getItem('sm_settings');
    if (!raw) return;

    try {
      const data = JSON.parse(raw) as Partial<SettingsData>;
      if (data.general) this.generalForm.patchValue(data.general);
      if (data.invoice) this.invoiceForm.patchValue(data.invoice);
      if (data.pos) this.posForm.patchValue(data.pos);
      this.lastBackup = data.lastBackup || null;
      this.markAllPristine();
    } catch {
      // Ignore malformed stored settings
    }
  }

  saveGeneral(): void {
    if (this.generalForm.invalid) return;
    this.savingGeneral = true;
    this.persistSettings();
    this.generalForm.markAsPristine();
    this.savingGeneral = false;
    this.toast.success('General settings saved!');
  }

  saveInvoice(): void {
    if (this.invoiceForm.invalid) return;
    this.savingInvoice = true;
    this.persistSettings();
    this.invoiceForm.markAsPristine();
    this.savingInvoice = false;
    this.toast.success('Invoice settings saved!');
  }

  savePOS(): void {
    if (this.posForm.invalid) return;
    this.savingPOS = true;
    this.persistSettings();
    this.posForm.markAsPristine();
    this.savingPOS = false;
    this.toast.success('POS settings saved!');
  }

  saveAll(): void {
    if (this.generalForm.invalid || this.invoiceForm.invalid || this.posForm.invalid) {
      this.toast.warning('Please fix validation errors before saving.');
      return;
    }
    this.persistSettings();
    this.markAllPristine();
    this.toast.success('All system settings saved!');
  }

  async resetToDefaults(): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: 'Reset to Defaults?',
      message: 'This will restore General, Invoice, and POS settings back to factory defaults.',
      confirmText: 'Reset Defaults',
      cancelText: 'Cancel',
      type: 'warning'
    });

    if (!confirmed) return;

    this.generalForm.patchValue(DEFAULT_SETTINGS.general);
    this.invoiceForm.patchValue(DEFAULT_SETTINGS.invoice);
    this.posForm.patchValue(DEFAULT_SETTINGS.pos);
    this.persistSettings();
    this.markAllPristine();
    this.toast.success('Settings reset to defaults.');
  }

  createBackup(): void {
    if (this.backupRunning) return;
    this.backupRunning = true;

    const timestamp = new Date().toISOString();
    this.lastBackup = timestamp;
    const payload = this.buildSettingsPayload();
    this.persistSettings();

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `smartmart-settings-backup-${timestamp.slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);

    this.backupRunning = false;
    this.toast.success('Settings backup downloaded successfully!');
  }

  async restoreLastSnapshot(): Promise<void> {
    const raw = localStorage.getItem('sm_settings');
    if (!raw) {
      this.toast.warning('No saved settings backup found.');
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Restore Last Saved Settings?',
      message: 'Unsaved edits in the forms will be replaced by your last saved snapshot.',
      confirmText: 'Restore',
      cancelText: 'Cancel',
      type: 'warning'
    });

    if (!confirmed) return;

    this.loadSettings();
    this.toast.success('Settings restored from last saved snapshot!');
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SettingsData>;

      if (!parsed.general && !parsed.invoice && !parsed.pos) {
        this.toast.error('Invalid backup file format.');
        input.value = '';
        return;
      }

      const confirmed = await this.confirmService.ask({
        title: 'Import Settings Backup?',
        message: `Apply settings from "${file.name}"? Current settings will be overwritten.`,
        confirmText: 'Import & Apply',
        cancelText: 'Cancel',
        type: 'warning'
      });

      if (!confirmed) {
        input.value = '';
        return;
      }

      if (parsed.general) this.generalForm.patchValue(parsed.general);
      if (parsed.invoice) this.invoiceForm.patchValue(parsed.invoice);
      if (parsed.pos) this.posForm.patchValue(parsed.pos);
      if (parsed.lastBackup) this.lastBackup = parsed.lastBackup;

      this.persistSettings();
      this.markAllPristine();
      this.toast.success('Backup imported and applied successfully!');
    } catch {
      this.toast.error('Failed to read JSON backup file.');
    } finally {
      input.value = '';
    }
  }

  private buildSettingsPayload(): SettingsData {
    return {
      general: this.generalForm.value,
      invoice: this.invoiceForm.value,
      pos: this.posForm.value,
      lastBackup: this.lastBackup
    };
  }

  private persistSettings(): void {
    localStorage.setItem('sm_settings', JSON.stringify(this.buildSettingsPayload()));
  }

  private markAllPristine(): void {
    this.generalForm.markAsPristine();
    this.invoiceForm.markAsPristine();
    this.posForm.markAsPristine();
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}
