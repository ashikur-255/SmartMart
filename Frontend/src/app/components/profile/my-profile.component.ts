// src/app/components/profile/my-profile.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { LoginResponse, UpdateUserRequest, ChangePasswordRequest } from '../../models/auth.model';
import { AddUserModalComponent } from '../users/add-user-modal.component';

@Component({
  selector: 'app-my-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule,
    MatTooltipModule
  ],
  templateUrl: './my-profile.component.html',
  styleUrls: ['./my-profile.component.css']
})
export class MyProfileComponent implements OnInit {
  user: LoginResponse | null = null;
  isLoading = false;
  isSavingProfile = false;
  isAdmin = false;

  isEditing = false;
  editProfileData: UpdateUserRequest = {
    fullName: '',
    email: '',
    phone: '',
    address: ''
  };

  oldPassword = '';
  newPassword = '';
  confirmPassword = '';
  showOldPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  isChangingPassword = false;

  passwordStrength = 0;
  passwordStrengthText = '';
  passwordStrengthColor = '';

  constructor(
    public authService: AuthService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.authService.isAdmin();
    this.loadUserProfile();
    this.syncProfileFromServer(true);
  }

  loadUserProfile(): void {
    this.user = this.authService.getCurrentUser();
    if (this.user) {
      this.editProfileData = {
        fullName: this.user.fullName || '',
        email: this.user.email || '',
        phone: this.user.phone || '',
        address: this.user.address || ''
      };
    }
  }

  syncProfileFromServer(silent = false): void {
    const userId = this.authService.getUserId();
    if (!userId) return;

    if (!silent) this.isLoading = true;

    this.authService.getUserById(userId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res?.success && res?.data) {
          const data = res.data;
          const currentUser = this.authService.getCurrentUser();
          const mergedUser: LoginResponse = {
            ...(currentUser || ({} as LoginResponse)),
            userId: data.userId,
            userName: data.userName,
            fullName: data.fullName,
            email: data.email || '',
            phone: data.phone || '',
            address: data.address || '',
            roles: data.roles || currentUser?.roles || [],
            createdAt: data.createdAt
          };
          localStorage.setItem('sm_user', JSON.stringify(mergedUser));
          this.loadUserProfile();
          if (!silent) {
            this.toast.success('Profile data refreshed.');
          }
        }
      },
      error: () => {
        this.isLoading = false;
        if (!silent) {
          this.toast.error('Failed to refresh profile data.');
        }
      }
    });
  }

  toggleEdit(): void {
    if (this.isEditing) {
      this.isEditing = false;
      this.loadUserProfile();
    } else {
      this.loadUserProfile();
      this.isEditing = true;
    }
  }

  canSaveProfile(): boolean {
    if (!this.editProfileData.fullName?.trim() || !this.editProfileData.email?.trim()) {
      return false;
    }

    const currentData = {
      fullName: (this.user?.fullName || '').trim(),
      email: (this.user?.email || '').trim(),
      phone: (this.user?.phone || '').trim(),
      address: (this.user?.address || '').trim()
    };

    const nextData = {
      fullName: (this.editProfileData.fullName || '').trim(),
      email: (this.editProfileData.email || '').trim(),
      phone: (this.editProfileData.phone || '').trim(),
      address: (this.editProfileData.address || '').trim()
    };

    return JSON.stringify(nextData) !== JSON.stringify(currentData);
  }

  openAddUser(): void {
    const ref = this.dialog.open(AddUserModalComponent, {
      width: '520px',
      maxWidth: '94vw',
      disableClose: true,
      panelClass: 'add-user-dialog'
    });

    ref.afterClosed().subscribe(() => {});
  }

  async saveProfile(): Promise<void> {
    if (!this.canSaveProfile()) {
      this.toast.info('No changes to save.');
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Update Profile?',
      message: 'Are you sure you want to update your profile information?',
      confirmText: 'Update Profile',
      cancelText: 'Cancel',
      type: 'info'
    });

    if (!confirmed) return;

    this.isSavingProfile = true;

    const payload: UpdateUserRequest = {
      fullName: this.editProfileData.fullName.trim(),
      email: this.editProfileData.email.trim(),
      phone: this.editProfileData.phone?.trim() || '',
      address: this.editProfileData.address?.trim() || ''
    };

    this.authService.updateProfile(payload).subscribe({
      next: (res: any) => {
        this.isSavingProfile = false;
        if (res?.success) {
          if (this.user) {
            this.user = {
              ...this.user,
              fullName: res.data?.fullName ?? payload.fullName,
              email: res.data?.email ?? payload.email,
              phone: res.data?.phone ?? payload.phone,
              address: res.data?.address ?? payload.address
            };
            localStorage.setItem('sm_user', JSON.stringify(this.user));
          }

          this.toast.success('Profile updated successfully!');
          this.isEditing = false;
          this.loadUserProfile();
        } else {
          this.toast.error(res?.message || 'Failed to update profile.');
        }
      },
      error: (err) => {
        this.isSavingProfile = false;
        console.error('Profile update error:', err);
        this.toast.error(err?.error?.message || err?.message || 'Failed to update profile.');
      }
    });
  }

  canSubmitPassword(): boolean {
    return !!this.oldPassword &&
      this.newPassword.length >= 6 &&
      this.newPassword === this.confirmPassword &&
      this.oldPassword !== this.newPassword;
  }

  getPasswordStrength(password: string): void {
    if (!password) {
      this.passwordStrength = 0;
      this.passwordStrengthText = '';
      this.passwordStrengthColor = '';
      return;
    }

    const checks = [
      password.length >= 8,
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /[0-9]/.test(password),
      /[^a-zA-Z0-9]/.test(password)
    ];

    const strength = checks.filter(Boolean).length;

    if (strength <= 2) {
      this.passwordStrengthText = 'Weak';
      this.passwordStrengthColor = '#ef4444';
    } else if (strength === 3) {
      this.passwordStrengthText = 'Medium';
      this.passwordStrengthColor = '#f59e0b';
    } else if (strength === 4) {
      this.passwordStrengthText = 'Strong';
      this.passwordStrengthColor = '#22c55e';
    } else {
      this.passwordStrengthText = 'Very Strong';
      this.passwordStrengthColor = '#16a34a';
    }

    this.passwordStrength = strength;
  }

  onPasswordChange(): void {
    this.getPasswordStrength(this.newPassword);
  }

  async changePassword(): Promise<void> {
    if (!this.canSubmitPassword()) {
      if (this.oldPassword === this.newPassword) {
        this.toast.warning('New password must be different from your current password.');
      } else {
        this.toast.warning('Please fill all password fields correctly.');
      }
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Change Password?',
      message: 'Are you sure you want to change your password?',
      confirmText: 'Change Password',
      cancelText: 'Cancel',
      type: 'warning'
    });

    if (!confirmed) return;

    this.isChangingPassword = true;

    const dto: ChangePasswordRequest = {
      currentPassword: this.oldPassword,
      newPassword: this.newPassword,
      confirmPassword: this.confirmPassword
    };

    this.authService.changePassword(dto).subscribe({
      next: (res: any) => {
        this.isChangingPassword = false;
        if (res?.success) {
          this.toast.success('Password changed successfully!');
          this.oldPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
          this.passwordStrength = 0;
          this.passwordStrengthText = '';
        } else {
          this.toast.error(res?.message || 'Failed to change password.');
        }
      },
      error: (err) => {
        this.isChangingPassword = false;
        console.error('Password change error:', err);
        this.toast.error(err?.error?.message || err?.message || 'Failed to change password.');
      }
    });
  }

  getUserInitials(): string {
    if (!this.user?.fullName) return 'U';
    const names = this.user.fullName.trim().split(/\s+/);
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
  }

  refreshUserData(): void {
    this.syncProfileFromServer(false);
  }
}
