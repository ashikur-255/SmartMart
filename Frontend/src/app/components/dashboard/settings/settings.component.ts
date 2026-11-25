// src/app/components/settings/settings.component.ts
import { Component, OnInit } from '@angular/core';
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

      <!-- ─── Header ──────────────────────────────────────────── -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon">
            <mat-icon>settings</mat-icon>
          </div>
          <div>
            <h1>Settings</h1>
            <p class="header-subtitle">Configure your system preferences</p>
          </div>
        </div>
        <div class="header-right">
          <button mat-stroked-button class="btn-back" (click)="goBack()">
            <mat-icon>arrow_back</mat-icon> Back
          </button>
        </div>
      </div>

      <!-- ─── Loading ────────────────────────────────────────── -->
      <div *ngIf="loading" class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
        <p>Loading settings...</p>
      </div>

      <!-- ─── Settings Grid ──────────────────────────────────── -->
      <div *ngIf="!loading" class="settings-grid">

        <!-- ─── General Settings ────────────────────────────── -->
        <mat-card class="settings-card">
          <mat-card-header>
            <mat-card-title>
              <mat-icon>business</mat-icon> General Settings
            </mat-card-title>
            <mat-card-subtitle>Company & system preferences</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <form [formGroup]="generalForm" (ngSubmit)="saveGeneral()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Company Name</mat-label>
                <input matInput formControlName="companyName" placeholder="Enter company name">
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline">
                  <mat-label>Currency</mat-label>
                  <mat-select formControlName="currency">
                    <mat-option value="BDT">BDT (৳)</mat-option>
                    <mat-option value="USD">USD ($)</mat-option>
                    <mat-option value="EUR">EUR (€)</mat-option>
                    <mat-option value="GBP">GBP (£)</mat-option>
                  </mat-select>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Timezone</mat-label>
                  <mat-select formControlName="timezone">
                    <mat-option value="Asia/Dhaka">Asia/Dhaka (UTC+6)</mat-option>
                    <mat-option value="Asia/Kolkata">Asia/Kolkata (UTC+5:30)</mat-option>
                    <mat-option value="UTC">UTC</mat-option>
                  </mat-select>
                </mat-form-field>
              </div>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Address</mat-label>
                <textarea matInput formControlName="address" rows="2" placeholder="Enter company address"></textarea>
              </mat-form-field>

              <div class="form-row">
                <mat-form-field appearance="outline">
                  <mat-label>Phone</mat-label>
                  <input matInput formControlName="phone" placeholder="Enter phone number">
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>Email</mat-label>
                  <input matInput formControlName="email" type="email" placeholder="Enter email">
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

        <!-- ─── Invoice Settings ────────────────────────────── -->
        <mat-card class="settings-card">
          <mat-card-header>
            <mat-card-title>
              <mat-icon>receipt</mat-icon> Invoice Settings
            </mat-card-title>
            <mat-card-subtitle>Invoice & billing preferences</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <form [formGroup]="invoiceForm" (ngSubmit)="saveInvoice()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Invoice Prefix</mat-label>
                <input matInput formControlName="invoicePrefix" placeholder="e.g. INV-">
                <mat-hint>Prefix for all invoice numbers</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Footer Text</mat-label>
                <textarea matInput formControlName="footerText" rows="2" placeholder="Enter invoice footer text"></textarea>
                <mat-hint>Appears at the bottom of every invoice</mat-hint>
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Default Payment Terms</mat-label>
                <mat-select formControlName="paymentTerms">
                  <mat-option value="Cash">Cash</mat-option>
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

        <!-- ─── POS Settings ────────────────────────────────── -->
        <mat-card class="settings-card">
          <mat-card-header>
            <mat-card-title>
              <mat-icon>point_of_sale</mat-icon> POS Settings
            </mat-card-title>
            <mat-card-subtitle>Point of sale preferences</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <form [formGroup]="posForm" (ngSubmit)="savePOS()">
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Default Customer</mat-label>
                <input matInput formControlName="defaultCustomer" placeholder="Walk-in Customer">
              </mat-form-field>

              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Default Payment Method</mat-label>
                <mat-select formControlName="defaultPayment">
                  <mat-option value="Cash">Cash</mat-option>
                  <mat-option value="Card">Card</mat-option>
                  <mat-option value="bKash">bKash</mat-option>
                  <mat-option value="Nagad">Nagad</mat-option>
                  <mat-option value="Rocket">Rocket</mat-option>
                </mat-select>
              </mat-form-field>

              <div class="toggle-row">
                <mat-slide-toggle formControlName="autoPrint">Auto Print Invoice</mat-slide-toggle>
                <mat-slide-toggle formControlName="autoFocusBarcode">Auto Focus Barcode</mat-slide-toggle>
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

        <!-- ─── Backup ────────────────────────────────────────── -->
        <mat-card class="settings-card backup-card">
          <mat-card-header>
            <mat-card-title>
              <mat-icon>backup</mat-icon> Backup & Restore
            </mat-card-title>
            <mat-card-subtitle>Manage your data backups</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <div class="backup-actions">
              <button mat-raised-button class="btn-backup" (click)="createBackup()" [disabled]="backupRunning">
                <mat-spinner *ngIf="backupRunning" diameter="18" class="btn-spinner"></mat-spinner>
                <mat-icon *ngIf="!backupRunning">cloud_upload</mat-icon>
                {{ backupRunning ? 'Creating...' : 'Create Backup' }}
              </button>
              <button mat-stroked-button class="btn-restore" (click)="restoreBackup()">
                <mat-icon>cloud_download</mat-icon> Restore Backup
              </button>
            </div>
            <div *ngIf="lastBackup" class="backup-info">
              <mat-icon>history</mat-icon>
              <span>Last backup: {{ lastBackup | date:'dd MMM yyyy, hh:mm a' }}</span>
            </div>
          </mat-card-content>
        </mat-card>

      </div>

    </div>
  `,
  styles: [`
    .settings-container {
      padding: 24px;
      background: #f0f4f8;
      min-height: 100vh;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: white;
      padding: 20px 24px;
      border-radius: 16px;
      margin-bottom: 24px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .header-icon {
      width: 48px;
      height: 48px;
      background: linear-gradient(135deg, #e65100, #f57c00);
      border-radius: 12px;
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

    .header-left h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
    }

    .header-subtitle {
      margin: 2px 0 0 0;
      font-size: 13px;
      color: #64748b;
    }

    .btn-back {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
    }

    .btn-back:hover {
      background: #f1f5f9 !important;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 60px 20px;
      background: white;
      border-radius: 12px;
      color: #94a3b8;
    }

    .loading-state p {
      margin-top: 16px;
    }

    .settings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }

    .settings-card {
      border-radius: 12px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    }

    .settings-card mat-card-header {
      padding: 16px 20px 0 20px;
    }

    .settings-card mat-card-title {
      font-size: 16px;
      font-weight: 600;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .settings-card mat-card-title mat-icon {
      color: #e65100;
    }

    .settings-card mat-card-subtitle {
      font-size: 13px;
      color: #94a3b8;
      margin-left: 32px;
    }

    .settings-card mat-card-content {
      padding: 16px 20px 20px 20px;
    }

    .full-width {
      width: 100%;
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .toggle-row {
      display: flex;
      gap: 24px;
      padding: 8px 0;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      margin-top: 12px;
    }

    .form-actions button {
      min-width: 160px;
      height: 42px;
    }

    .btn-spinner {
      display: inline-block;
      margin-right: 8px;
    }

    .backup-card mat-card-header mat-card-title mat-icon {
      color: #2e7d32;
    }

    .backup-actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .btn-backup {
      background: #2e7d32 !important;
      color: white !important;
    }

    .btn-backup:hover {
      background: #1b5e20 !important;
    }

    .btn-restore {
      border-color: #e2e8f0 !important;
      color: #64748b !important;
    }

    .btn-restore:hover {
      background: #f1f5f9 !important;
    }

    .backup-info {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-top: 12px;
      padding: 10px 14px;
      background: #f8fafc;
      border-radius: 6px;
      font-size: 13px;
      color: #64748b;
    }

    .backup-info mat-icon {
      color: #94a3b8;
    }

    @media (max-width: 1024px) {
      .settings-grid {
        grid-template-columns: 1fr;
      }
    }

    @media (max-width: 768px) {
      .settings-container {
        padding: 16px;
      }

      .page-header {
        flex-direction: column;
        align-items: stretch;
        padding: 16px;
      }

      .header-left {
        flex-direction: column;
        align-items: flex-start;
      }

      .header-right {
        margin-top: 8px;
      }

      .form-row {
        grid-template-columns: 1fr;
      }

      .toggle-row {
        flex-direction: column;
        gap: 8px;
      }

      .form-actions {
        flex-direction: column;
      }

      .form-actions button {
        width: 100%;
      }

      .backup-actions {
        flex-direction: column;
      }

      .backup-actions button {
        width: 100%;
        justify-content: center;
      }
    }
  `]
})
export class SettingsComponent implements OnInit {
  loading = true;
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
    private router: Router,
    private fb: FormBuilder
  ) {
    this.generalForm = this.fb.group({
      companyName: ['SmartMart POS', Validators.required],
      currency: ['BDT'],
      timezone: ['Asia/Dhaka'],
      address: ['House #123, Road #45, Dhaka 1212'],
      phone: ['+880 1234-567890'],
      email: ['info@smartmart.com']
    });

    this.invoiceForm = this.fb.group({
      invoicePrefix: ['INV-'],
      footerText: ['Thank you for your business!'],
      paymentTerms: ['Cash']
    });

    this.posForm = this.fb.group({
      defaultCustomer: ['Walk-in Customer'],
      defaultPayment: ['Cash'],
      autoPrint: [true],
      autoFocusBarcode: [true]
    });
  }

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.loading = true;
    // Load from localStorage
    setTimeout(() => {
      this.loading = false;
      const settings = localStorage.getItem('sm_settings');
      if (settings) {
        try {
          const data = JSON.parse(settings);
          if (data.general) this.generalForm.patchValue(data.general);
          if (data.invoice) this.invoiceForm.patchValue(data.invoice);
          if (data.pos) this.posForm.patchValue(data.pos);
          this.lastBackup = data.lastBackup || null;
        } catch {
          // ignore
        }
      }
    }, 500);
  }

  saveGeneral(): void {
    if (this.generalForm.invalid) return;
    this.savingGeneral = true;
    setTimeout(() => {
      this.savingGeneral = false;
      this.saveToLocalStorage();
      this.toast.success('General settings saved!');
    }, 500);
  }

  saveInvoice(): void {
    if (this.invoiceForm.invalid) return;
    this.savingInvoice = true;
    setTimeout(() => {
      this.savingInvoice = false;
      this.saveToLocalStorage();
      this.toast.success('Invoice settings saved!');
    }, 500);
  }

  savePOS(): void {
    if (this.posForm.invalid) return;
    this.savingPOS = true;
    setTimeout(() => {
      this.savingPOS = false;
      this.saveToLocalStorage();
      this.toast.success('POS settings saved!');
    }, 500);
  }

  private saveToLocalStorage(): void {
    const settings: SettingsData = {
      general: this.generalForm.value,
      invoice: this.invoiceForm.value,
      pos: this.posForm.value,
      lastBackup: this.lastBackup
    };
    localStorage.setItem('sm_settings', JSON.stringify(settings));
  }

  createBackup(): void {
    if (this.backupRunning) return;
    this.backupRunning = true;
    setTimeout(() => {
      this.backupRunning = false;
      this.lastBackup = new Date().toISOString();
      this.saveToLocalStorage();
      this.toast.success('Backup created successfully!');
    }, 1000);
  }

  restoreBackup(): void {
    if (confirm('Are you sure you want to restore from backup? This will overwrite current data.')) {
      const settings = localStorage.getItem('sm_settings');
      if (settings) {
        try {
          const data = JSON.parse(settings);
          if (data.general) this.generalForm.patchValue(data.general);
          if (data.invoice) this.invoiceForm.patchValue(data.invoice);
          if (data.pos) this.posForm.patchValue(data.pos);
          this.lastBackup = data.lastBackup || null;
          this.toast.success('Backup restored successfully!');
        } catch {
          this.toast.error('Failed to restore backup.');
        }
      } else {
        this.toast.error('No backup found.');
      }
    }
  }

  goBack(): void {
    this.router.navigate(['/dashboard']);
  }
}