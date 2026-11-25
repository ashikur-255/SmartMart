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
    this.loadUserProfile();
    this.isAdmin = this.authService.isAdmin();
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

  toggleEdit(): void {
    if (this.isEditing) {
      this.isEditing = false;
      this.loadUserProfile();
    } else {
      this.isEditing = true;
    }
  }

  canSaveProfile(): boolean {
    if (!this.editProfileData.fullName || !this.editProfileData.email) {
      return false;
    }
    
    const currentData = {
      fullName: this.user?.fullName || '',
      email: this.user?.email || '',
      phone: this.user?.phone || '',
      address: this.user?.address || ''
    };
    
    return JSON.stringify(this.editProfileData) !== JSON.stringify(currentData);
  }

  // ============ Add User (Admin Only) ============
  
  openAddUser(): void {
    const ref = this.dialog.open(AddUserModalComponent, {
      width: '500px',
      maxWidth: '90vw',
      disableClose: true,
      panelClass: 'add-user-dialog'
    });
    
    ref.afterClosed().subscribe(success => {
      if (success) {
        this.toast.success('New user added successfully!');
      }
    });
  }

  // ============ Save Profile ============
  
  async saveProfile(): Promise<void> {
    if (!this.canSaveProfile()) {
      this.toast.warning('No changes to save');
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Update Profile?',
      message: 'Are you sure you want to update your profile information?',
      confirmText: 'Update Profile',
      type: 'info'
    });

    if (!confirmed) return;

    this.isLoading = true;
    
    this.authService.updateProfile(this.editProfileData).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.success) {
          if (this.user) {
            this.user.fullName = this.editProfileData.fullName;
            this.user.email = this.editProfileData.email;
            this.user.phone = this.editProfileData.phone;
            this.user.address = this.editProfileData.address;
            
            localStorage.setItem('sm_user', JSON.stringify(this.user));
          }
          
          this.toast.success('Profile updated successfully!');
          this.isEditing = false;
        } else {
          this.toast.error(res.message || 'Failed to update profile');
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Profile update error:', err);
        this.toast.error(err?.error?.message || 'Failed to update profile');
      }
    });
  }

  // ============ Change Password ============
  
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

    let strength = 0;
    const checks = [
      password.length >= 8,
      /[a-z]/.test(password),
      /[A-Z]/.test(password),
      /[0-9]/.test(password),
      /[^a-zA-Z0-9]/.test(password)
    ];

    strength = checks.filter(Boolean).length;

    if (strength <= 2) {
      this.passwordStrengthText = 'Weak';
      this.passwordStrengthColor = '#f44336';
    } else if (strength === 3) {
      this.passwordStrengthText = 'Medium';
      this.passwordStrengthColor = '#ff9800';
    } else if (strength === 4) {
      this.passwordStrengthText = 'Strong';
      this.passwordStrengthColor = '#4caf50';
    } else {
      this.passwordStrengthText = 'Very Strong';
      this.passwordStrengthColor = '#2e7d32';
    }

    this.passwordStrength = strength;
  }

  onPasswordChange(): void {
    this.getPasswordStrength(this.newPassword);
  }

  async changePassword(): Promise<void> {
    if (!this.canSubmitPassword()) {
      if (this.oldPassword === this.newPassword) {
        this.toast.warning('New password must be different from old password');
      } else {
        this.toast.warning('Please fill all fields correctly');
      }
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: 'Change Password?',
      message: 'Are you sure you want to change your password?',
      confirmText: 'Change Password',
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
        if (res.success) {
          this.toast.success('Password changed successfully!');
          this.oldPassword = '';
          this.newPassword = '';
          this.confirmPassword = '';
          this.passwordStrength = 0;
          this.passwordStrengthText = '';
        } else {
          this.toast.error(res.message || 'Failed to change password');
        }
      },
      error: (err) => {
        this.isChangingPassword = false;
        console.error('Password change error:', err);
        const errorMessage = err?.error?.message || err?.message || 'Failed to change password';
        this.toast.error(errorMessage);
      }
    });
  }

  // ============ Helper Methods ============
  
  getUserInitials(): string {
    if (!this.user?.fullName) return 'U';
    const names = this.user.fullName.trim().split(' ');
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
  }

  getRoleColor(role: string): string {
    const colors: { [key: string]: string } = {
      'Admin': 'primary',
      'Manager': 'accent',
      'Cashier': 'warn'
    };
    return colors[role] || 'default';
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  refreshUserData(): void {
    this.isLoading = true;
    const userId = this.authService.getUserId();
    
    this.authService.getUserById(userId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.success && res.data) {
          const userData = res.data;
          const currentUser = this.authService.getCurrentUser();
          if (currentUser) {
            const updatedUser = {
              ...currentUser,
              fullName: userData.fullName,
              email: userData.email,
              phone: userData.phone,
              address: userData.address,
              roles: userData.roles
            };
            localStorage.setItem('sm_user', JSON.stringify(updatedUser));
            this.loadUserProfile();
          }
          this.toast.success('Profile data refreshed');
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.toast.error('Failed to refresh profile data');
      }
    });
  }
}