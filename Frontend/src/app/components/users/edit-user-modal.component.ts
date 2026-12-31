// src/app/components/users/edit-user-modal.component.ts

import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatChipsModule } from '@angular/material/chips';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { AppUser, UpdateUserRequest, UpdateUserRoleRequest } from '../../models/auth.model';

@Component({
  selector: 'app-edit-user-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatChipsModule
  ],
  template: `
    <div class="modal-wrapper">
      <!-- Header -->
      <div class="modal-header">
        <div class="header-left">
          <mat-icon class="header-icon">edit</mat-icon>
          <h2>Edit User</h2>
        </div>
        <button mat-icon-button (click)="cancel()" [disabled]="saving">
          <mat-icon>close</mat-icon>
        </button>
      </div>

      <mat-divider></mat-divider>

      <!-- Body -->
      <div class="modal-body">
        <form [formGroup]="editForm" (ngSubmit)="submit()">
          <!-- User Info Card -->
          <div class="user-info-card" *ngIf="data.user">
            <div class="user-avatar">
              <span>{{ getUserInitials() }}</span>
            </div>
            <div class="user-details">
              <div class="user-name">{{ data.user.fullName }}</div>
              <!-- ✅ FIXED: Escaped @ symbol -->
              <div class="user-username">&#64;{{ data.user.userName }}</div>
              <div class="user-role">
                <mat-chip-set>
                  <mat-chip color="primary" highlighted>
                    {{ data.user.roles[0] || 'User' }}
                  </mat-chip>
                </mat-chip-set>
              </div>
              <div class="user-status" [class.active]="data.user.isActive" [class.inactive]="!data.user.isActive">
                <mat-icon>{{ data.user.isActive ? 'check_circle' : 'cancel' }}</mat-icon>
                {{ data.user.isActive ? 'Active' : 'Inactive' }}
              </div>
            </div>
          </div>

          <!-- Full Name -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Full Name</mat-label>
            <input 
              matInput 
              formControlName="fullName" 
              placeholder="Enter full name"
              required>
            <mat-icon matSuffix>person</mat-icon>
            <mat-error *ngIf="editForm.get('fullName')?.hasError('required')">
              Full name is required
            </mat-error>
            <mat-error *ngIf="editForm.get('fullName')?.hasError('minlength')">
              Full name must be at least 3 characters
            </mat-error>
          </mat-form-field>

          <!-- Username (Read-only) -->
          <mat-form-field appearance="outline" class="full-width" color="accent">
            <mat-label>Username</mat-label>
            <input 
              matInput 
              [value]="data.user.userName" 
              disabled
              placeholder="Username cannot be changed">
            <mat-icon matSuffix>account_circle</mat-icon>
            <mat-hint>Username cannot be changed</mat-hint>
          </mat-form-field>

          <!-- Email -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Email</mat-label>
            <input 
              matInput 
              formControlName="email" 
              placeholder="Enter email"
              type="email"
              required>
            <mat-icon matSuffix>email</mat-icon>
            <mat-error *ngIf="editForm.get('email')?.hasError('required')">
              Email is required
            </mat-error>
            <mat-error *ngIf="editForm.get('email')?.hasError('email')">
              Please enter a valid email address
            </mat-error>
          </mat-form-field>

          <!-- Phone -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Phone Number</mat-label>
            <input 
              matInput 
              formControlName="phone" 
              placeholder="Enter phone number">
            <mat-icon matSuffix>phone</mat-icon>
            <mat-error *ngIf="editForm.get('phone')?.hasError('pattern')">
              Please enter a valid phone number
            </mat-error>
          </mat-form-field>

          <!-- Address -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Address</mat-label>
            <textarea 
              matInput 
              formControlName="address" 
              placeholder="Enter address"
              rows="2"></textarea>
            <mat-icon matSuffix>home</mat-icon>
          </mat-form-field>

          <!-- Role (for Admin only) -->
          <div class="role-section" *ngIf="isAdminUser()">
            <mat-divider></mat-divider>
            <div class="role-header">
              <mat-icon>badge</mat-icon>
              <span>User Role</span>
            </div>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Role</mat-label>
              <mat-select formControlName="role">
                <mat-option value="Admin">Admin</mat-option>
                <mat-option value="Manager">Manager</mat-option>
                <mat-option value="Cashier">Cashier</mat-option>
              </mat-select>
              <mat-icon matSuffix>arrow_drop_down</mat-icon>
            </mat-form-field>
          </div>

          <!-- Created At (Read-only) -->
          <div class="meta-info" *ngIf="data.user.createdAt">
            <mat-divider></mat-divider>
            <div class="meta-row">
              <mat-icon>calendar_today</mat-icon>
              <span>Created: {{ data.user.createdAt | date:'medium' }}</span>
            </div>
            <div class="meta-row" *ngIf="data.user.lastLoginAt">
              <mat-icon>login</mat-icon>
              <span>Last Login: {{ data.user.lastLoginAt | date:'medium' }}</span>
            </div>
          </div>
        </form>
      </div>

      <!-- Footer -->
      <div class="modal-footer">
        <div class="footer-left">
          <span class="last-updated" *ngIf="data.user.updatedAt">
            <mat-icon>update</mat-icon>
            Last updated: {{ data.user.updatedAt | date:'medium' }}
          </span>
        </div>
        <div class="footer-right">
          <button 
            mat-stroked-button 
            (click)="cancel()" 
            [disabled]="saving"
            type="button">
            <mat-icon>close</mat-icon> Cancel
          </button>
          <button 
            mat-raised-button 
            color="primary" 
            [disabled]="editForm.invalid || saving || !isFormDirty()" 
            (click)="submit()"
            type="submit">
            <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
            <mat-icon *ngIf="!saving">save</mat-icon>
            {{ saving ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-wrapper {
      width: min(94vw, 460px);
      max-width: 100%;
      max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 20px 12px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .header-icon {
      color: #1976d2;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .modal-header h2 {
      font-size: 20px;
      font-weight: 600;
      color: #1a237e;
      margin: 0;
    }

    .user-info-card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 16px;
      background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
      border-radius: 12px;
      margin-bottom: 20px;
    }

    .user-avatar {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #1976d2;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
      font-weight: 600;
      flex-shrink: 0;
    }

    .user-details {
      flex: 1;
    }

    .user-name {
      font-size: 16px;
      font-weight: 600;
      color: #1a237e;
    }

    .user-username {
      font-size: 13px;
      color: rgba(0, 0, 0, 0.6);
      margin-top: 2px;
    }

    .user-role {
      margin-top: 6px;
    }

    .user-role mat-chip {
      font-size: 12px;
      padding: 4px 12px;
    }

    .user-status {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: 500;
      padding: 2px 10px;
      border-radius: 12px;
      margin-top: 6px;
    }

    .user-status.active {
      color: #2e7d32;
      background: #e8f5e9;
    }

    .user-status.inactive {
      color: #d32f2f;
      background: #ffebee;
    }

    .user-status mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    .modal-body {
      padding: 16px 20px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .full-width {
      width: 100%;
    }

    .role-section {
      margin-top: 8px;
    }

    .role-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 12px 0 8px;
      color: rgba(0, 0, 0, 0.6);
      font-size: 14px;
      font-weight: 500;
    }

    .role-header mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .meta-info {
      margin-top: 8px;
    }

    .meta-row {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 0;
      color: rgba(0, 0, 0, 0.5);
      font-size: 13px;
    }

    .meta-row mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }

    .modal-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 20px 16px;
      border-top: 1px solid rgba(0, 0, 0, 0.08);
    }

    .footer-left {
      flex: 1;
    }

    .last-updated {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: rgba(0, 0, 0, 0.4);
    }

    .last-updated mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    .footer-right {
      display: flex;
      gap: 10px;
    }

    .footer-right button {
      min-width: 120px;
      height: 42px;
    }

    .footer-right button mat-spinner {
      display: inline-block;
      margin: 0 10px;
    }

    :host-context(.dark-mode) .modal-header h2,
    :host-context(.dark-mode) .user-name {
      color: #f8fafc;
    }

    :host-context(.dark-mode) .user-info-card {
      background: #0f172a;
      border-color: #334155;
    }

    :host-context(.dark-mode) .modal-footer {
      border-top-color: #334155;
    }

    @media (max-width: 600px) {
      .modal-wrapper {
        min-width: unset;
        width: 100%;
      }

      .modal-body {
        padding: 12px 16px;
      }

      .modal-footer {
        flex-direction: column;
        gap: 12px;
        align-items: stretch;
      }

      .footer-right {
        flex-direction: column;
      }

      .footer-right button {
        width: 100%;
      }

      .user-info-card {
        flex-direction: column;
        text-align: center;
      }
    }
  `]
})
export class EditUserModalComponent implements OnInit {
  editForm!: FormGroup;
  saving = false;
  private currentUserRole = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    public dialogRef: MatDialogRef<EditUserModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { user: AppUser }
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.currentUserRole = this.authService.getUserRole() || '';
  }

  private initForm(): void {
    this.editForm = this.fb.group({
      fullName: [
        this.data.user.fullName,
        [Validators.required, Validators.minLength(3)]
      ],
      email: [
        this.data.user.email,
        [Validators.required, Validators.email]
      ],
      phone: [
        this.data.user.phone || '',
        [Validators.pattern('^[0-9+-]{10,15}$')]
      ],
      address: [this.data.user.address || ''],
      role: [
        this.data.user.roles[0] || 'Cashier',
        [Validators.required]
      ]
    });
  }

  getUserInitials(): string {
    if (!this.data.user.fullName) return 'U';
    const names = this.data.user.fullName.trim().split(' ');
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
  }

  isAdminUser(): boolean {
    return this.currentUserRole === 'Admin';
  }

  isFormDirty(): boolean {
    const currentValues = {
      fullName: this.data.user.fullName,
      email: this.data.user.email,
      phone: this.data.user.phone || '',
      address: this.data.user.address || '',
      role: this.data.user.roles[0] || 'Cashier'
    };

    const formValues = this.editForm.value;
    
    return JSON.stringify(currentValues) !== JSON.stringify(formValues);
  }

  submit(): void {
    if (this.editForm.invalid) {
      Object.keys(this.editForm.controls).forEach(key => {
        this.editForm.get(key)?.markAsTouched();
      });
      this.toast.warning('Please fill all required fields correctly');
      return;
    }

    if (!this.isFormDirty()) {
      this.toast.info('No changes to save');
      this.cancel();
      return;
    }

    this.saving = true;
    const formData = this.editForm.value;

    const updateData: UpdateUserRequest = {
      fullName: formData.fullName,
      email: formData.email,
      phone: formData.phone || '',
      address: formData.address || ''
    };

    // If admin, update role separately
    if (this.isAdminUser() && formData.role !== this.data.user.roles[0]) {
      const roleUpdateData: UpdateUserRoleRequest = {
        roleName: formData.role
      };
      
      this.authService.updateUserRole(this.data.user.userId, roleUpdateData).subscribe({
        next: (roleRes: any) => {
          if (roleRes.success) {
            this.updateUserInfo(updateData);
          } else {
            this.saving = false;
            this.toast.error(roleRes.message || 'Failed to update role');
          }
        },
        error: (err) => {
          this.saving = false;
          this.toast.error(err?.error?.message || 'Failed to update role');
        }
      });
    } else {
      this.updateUserInfo(updateData);
    }
  }

  private updateUserInfo(updateData: UpdateUserRequest): void {
    this.authService.updateUser(this.data.user.userId, updateData).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res.success) {
          this.toast.success('User updated successfully!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(res.message || 'Failed to update user');
        }
      },
      error: (err) => {
        this.saving = false;
        const errorMessage = err?.error?.message || err?.message || 'Failed to update user';
        this.toast.error(errorMessage);
      }
    });
  }

  async cancel(): Promise<void> {
    if (this.isFormDirty() && !this.saving) {
      const confirmClose = await this.confirmService.ask({
        title: 'Discard Changes?',
        message: 'You have unsaved changes. Are you sure you want to close?',
        confirmText: 'Discard',
        cancelText: 'Keep Editing',
        type: 'warning'
      });
      if (!confirmClose) return;
    }
    this.dialogRef.close(false);
  }
}