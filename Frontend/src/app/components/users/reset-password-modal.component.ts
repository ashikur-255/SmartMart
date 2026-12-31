import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { AppUser } from '../../models/auth.model';

@Component({
  selector: 'app-reset-password-modal',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  template: `
<div class="modal-wrapper">
  <div class="modal-header">
    <div class="header-left">
      <div class="header-badge">
        <mat-icon>lock_reset</mat-icon>
      </div>
      <div>
        <h2>Reset Password</h2>
        <p class="sub">{{ data.user.fullName }} (&#64;{{ data.user.userName }})</p>
      </div>
    </div>
    <button mat-icon-button (click)="cancel()" [disabled]="saving" type="button">
      <mat-icon>close</mat-icon>
    </button>
  </div>

  <mat-divider></mat-divider>

  <div class="modal-body">
    <mat-form-field appearance="outline" class="full-width">
      <mat-label>New Password</mat-label>
      <input
        matInput
        [type]="hidePassword ? 'password' : 'text'"
        [(ngModel)]="newPassword"
        minlength="6"
        required>
      <button
        mat-icon-button
        matSuffix
        type="button"
        (click)="hidePassword = !hidePassword">
        <mat-icon>{{ hidePassword ? 'visibility_off' : 'visibility' }}</mat-icon>
      </button>
      <mat-hint>Minimum 6 characters</mat-hint>
    </mat-form-field>

    <mat-form-field appearance="outline" class="full-width">
      <mat-label>Confirm Password</mat-label>
      <input
        matInput
        [type]="hideConfirmPassword ? 'password' : 'text'"
        [(ngModel)]="confirmPassword"
        required>
      <button
        mat-icon-button
        matSuffix
        type="button"
        (click)="hideConfirmPassword = !hideConfirmPassword">
        <mat-icon>{{ hideConfirmPassword ? 'visibility_off' : 'visibility' }}</mat-icon>
      </button>
    </mat-form-field>

    <p class="warn-text" *ngIf="newPassword && newPassword.length < 6">
      <mat-icon>error_outline</mat-icon>
      Password must be at least 6 characters long.
    </p>

    <p class="warn-text" *ngIf="newPassword && confirmPassword && newPassword !== confirmPassword">
      <mat-icon>error_outline</mat-icon>
      Passwords do not match.
    </p>
  </div>

  <div class="modal-footer">
    <button mat-stroked-button (click)="cancel()" [disabled]="saving" type="button">
      <mat-icon>close</mat-icon>
      Cancel
    </button>
    <button
      mat-raised-button
      color="warn"
      [disabled]="!canSubmit() || saving"
      (click)="submit()"
      type="button">
      <mat-spinner *ngIf="saving" diameter="18"></mat-spinner>
      <mat-icon *ngIf="!saving">lock_reset</mat-icon>
      {{ saving ? 'Resetting...' : 'Reset Password' }}
    </button>
  </div>
</div>
  `,
  styles: [`
    .modal-wrapper { width: min(94vw, 430px); max-width: 100%; }
    .modal-header {
      padding: 18px 22px 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .header-badge {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: linear-gradient(135deg, #f59e0b, #d97706);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .modal-header h2 { font-size: 18px; font-weight: 700; color: #0f172a; margin: 0; }
    .sub { color: #64748b; font-size: 0.82rem; margin: 3px 0 0; }
    .modal-body { padding: 18px 22px 10px; display: flex; flex-direction: column; gap: 8px; }
    .full-width { width: 100%; }
    .warn-text {
      display: flex;
      align-items: center;
      gap: 6px;
      color: #dc2626;
      font-size: 0.82rem;
      margin: 0 0 4px;
    }
    .warn-text mat-icon { font-size: 16px; width: 16px; height: 16px; }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      padding: 14px 22px 18px;
      border-top: 1px solid #e2e8f0;
    }
    .modal-footer button {
      min-width: 120px;
      height: 42px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    :host-context(.dark-mode) .modal-header h2 { color: #f8fafc; }
    :host-context(.dark-mode) .sub { color: #94a3b8; }
    :host-context(.dark-mode) .modal-footer { border-top-color: #334155; }
    @media (max-width: 480px) {
      .modal-wrapper { min-width: unset; }
      .modal-footer { flex-direction: column; }
      .modal-footer button { width: 100%; }
    }
  `]
})
export class ResetPasswordModalComponent {
  newPassword = '';
  confirmPassword = '';
  saving = false;
  hidePassword = true;
  hideConfirmPassword = true;

  constructor(
    private authService: AuthService,
    private toast: ToastService,
    public dialogRef: MatDialogRef<ResetPasswordModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { user: AppUser }
  ) {}

  canSubmit(): boolean {
    return this.newPassword.length >= 6 && this.newPassword === this.confirmPassword;
  }

  submit(): void {
    if (!this.canSubmit()) return;

    this.saving = true;
    this.authService.adminResetPassword(this.data.user.userId, { newPassword: this.newPassword }).subscribe({
      next: (res: any) => {
        this.saving = false;
        if (res.success) {
          this.toast.success('Password reset successfully!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(res.message || 'Failed to reset password.');
        }
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.error?.message || err?.message || 'Failed to reset password.');
      }
    });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
