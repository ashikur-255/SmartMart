// src/app/components/users/add-user-modal.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { CreateUserRequest } from '../../models/auth.model';

@Component({
  selector: 'app-add-user-modal',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatIconModule
  ],
  template: `
    <div class="modal-container">
      <!-- Header -->
      <div class="modal-header">
        <h2>
          <mat-icon>person_add</mat-icon>
          Add New User
        </h2>
        <button mat-icon-button (click)="onClose()" [disabled]="isLoading">
          <mat-icon>close</mat-icon>
        </button>
      </div>


      <!-- Body -->
      <div class="modal-body">
        <form [formGroup]="userForm" (ngSubmit)="onSubmit()">
          
          <!-- Full Name -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Full Name *</mat-label>
            <input 
              matInput 
              formControlName="fullName" 
              placeholder="Enter full name"
              required>
            <mat-icon matSuffix>person</mat-icon>
            <mat-error *ngIf="userForm.get('fullName')?.hasError('required')">
              Full name is required
            </mat-error>
            <mat-error *ngIf="userForm.get('fullName')?.hasError('minlength')">
              Minimum 3 characters required
            </mat-error>
          </mat-form-field>

          <!-- Username -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Username *</mat-label>
            <input 
              matInput 
              formControlName="userName" 
              placeholder="Enter username"
              required>
            <mat-icon matSuffix>account_circle</mat-icon>
            <mat-error *ngIf="userForm.get('userName')?.hasError('required')">
              Username is required
            </mat-error>
            <mat-error *ngIf="userForm.get('userName')?.hasError('minlength')">
              Minimum 3 characters required
            </mat-error>
          </mat-form-field>

          <!-- Email -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Email *</mat-label>
            <input 
              matInput 
              formControlName="email" 
              placeholder="Enter email"
              type="email"
              required>
            <mat-icon matSuffix>email</mat-icon>
            <mat-error *ngIf="userForm.get('email')?.hasError('required')">
              Email is required
            </mat-error>
            <mat-error *ngIf="userForm.get('email')?.hasError('email')">
              Please enter a valid email
            </mat-error>
          </mat-form-field>

          <!-- Phone -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Phone</mat-label>
            <input 
              matInput 
              formControlName="phone" 
              placeholder="Enter phone number">
            <mat-icon matSuffix>phone</mat-icon>
          </mat-form-field>

          <!-- Password -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Password *</mat-label>
            <input 
              matInput 
              formControlName="password" 
              [type]="hidePassword ? 'password' : 'text'"
              placeholder="Enter password"
              required>
            <button 
              mat-icon-button 
              matSuffix 
              type="button"
              (click)="hidePassword = !hidePassword">
              <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="userForm.get('password')?.hasError('required')">
              Password is required
            </mat-error>
            <mat-error *ngIf="userForm.get('password')?.hasError('minlength')">
              Minimum 6 characters required
            </mat-error>
          </mat-form-field>

          <!-- Confirm Password -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Confirm Password *</mat-label>
            <input 
              matInput 
              formControlName="confirmPassword" 
              [type]="hideConfirmPassword ? 'password' : 'text'"
              placeholder="Confirm password"
              required>
            <button 
              mat-icon-button 
              matSuffix 
              type="button"
              (click)="hideConfirmPassword = !hideConfirmPassword">
              <mat-icon>{{ hideConfirmPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
            <mat-error *ngIf="userForm.get('confirmPassword')?.hasError('required')">
              Please confirm password
            </mat-error>
            <mat-error *ngIf="userForm.hasError('passwordMismatch')">
              Passwords do not match
            </mat-error>
          </mat-form-field>

          <!-- Role -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Role *</mat-label>
            <mat-select formControlName="role" required>
              <mat-option value="Admin">Admin</mat-option>
              <mat-option value="Manager">Manager</mat-option>
              <mat-option value="Cashier">Cashier</mat-option>
            </mat-select>
            <mat-icon matSuffix>badge</mat-icon>
            <mat-error *ngIf="userForm.get('role')?.hasError('required')">
              Role is required
            </mat-error>
          </mat-form-field>

          <!-- Address - Fixed -->
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Address</mat-label>
            <textarea 
              matInput 
              formControlName="address" 
              placeholder="Enter address"
              rows="2"></textarea>
            <mat-icon matSuffix>home</mat-icon>
          </mat-form-field>

          <!-- Submit -->
          <div class="form-actions">
            <button 
              mat-stroked-button 
              type="button"
              (click)="onClose()"
              [disabled]="isLoading">
              Cancel
            </button>
            <button 
              mat-raised-button 
              color="primary" 
              type="submit"
              [disabled]="userForm.invalid || isLoading">
              <mat-spinner *ngIf="isLoading" diameter="20"></mat-spinner>
              <mat-icon *ngIf="!isLoading">save</mat-icon>
              {{ isLoading ? 'Creating...' : 'Create User' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .modal-container {
      padding: 20px;
      width: min(94vw, 460px);
      max-width: 100%;
      max-height: 90vh;
      overflow-y: auto;
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .modal-header h2 {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0;
      font-size: 22px;
      font-weight: 600;
      color: #1a237e;
    }

    .modal-header h2 mat-icon {
      color: #1976d2;
      font-size: 28px;
      width: 28px;
      height: 28px;
    }

    .modal-body {
      padding: 8px 0;
    }

    .full-width {
      width: 100%;
      margin-bottom: 12px;
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 16px;
      padding-top: 16px;
      border-top: 1px solid rgba(0, 0, 0, 0.08);
    }

    .form-actions button {
      min-width: 120px;
      height: 44px;
    }

    .form-actions button mat-spinner {
      display: inline-block;
      margin: 0 10px;
    }

    .form-actions button mat-icon {
      margin-right: 8px;
    }

    :host-context(.dark-mode) .modal-header h2 {
      color: #f8fafc;
    }

    :host-context(.dark-mode) .form-actions {
      border-top-color: #334155;
    }

    @media (max-width: 600px) {
      .modal-container {
        padding: 12px;
        min-width: unset;
      }

      .modal-header h2 {
        font-size: 18px;
      }

      .form-actions {
        flex-direction: column;
      }

      .form-actions button {
        width: 100%;
      }
    }
  `]
})
export class AddUserModalComponent implements OnInit {
  userForm!: FormGroup;
  isLoading = false;
  hidePassword = true;
  hideConfirmPassword = true;
  availableRoles = ['Admin', 'Manager', 'Cashier'];

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private toast: ToastService,
    private dialogRef: MatDialogRef<AddUserModalComponent>
  ) {}

  ngOnInit(): void {
    this.initForm();
  }

  private initForm(): void {
    this.userForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      userName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]],
      role: ['Cashier', [Validators.required]],
      address: ['']  // ← Address field is here
    }, {
      validators: this.passwordMatchValidator
    });
  }

  private passwordMatchValidator(group: FormGroup): { [key: string]: boolean } | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  onSubmit(): void {
    if (this.userForm.invalid) {
      Object.keys(this.userForm.controls).forEach(key => {
        this.userForm.get(key)?.markAsTouched();
      });
      this.toast.warning('Please fill all required fields correctly');
      return;
    }

    this.isLoading = true;
    const formData = this.userForm.value;
    
    const dto: CreateUserRequest = {
      fullName: formData.fullName,
      userName: formData.userName,
      email: formData.email,
      phone: formData.phone || '',
      address: formData.address || '',
      password: formData.password,
      role: formData.role
    };

    this.authService.createUser(dto).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.success) {
          this.toast.success('User created successfully!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(res.message || 'Failed to create user');
        }
      },
      error: (err) => {
        this.isLoading = false;
        const errorMessage = err?.error?.message || err?.message || 'Failed to create user';
        this.toast.error(errorMessage);
      }
    });
  }

  onClose(): void {
    if (this.isLoading) return;
    this.dialogRef.close(false);
  }
}