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
    CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatDividerModule, MatProgressSpinnerModule
  ],
  template: `
<div class="modal-wrapper">
  <div class="modal-header">
    <h2>🔑 Reset Password</h2>
    <p class="sub">{{ data.user.fullName }} ({{ data.user.userName }})</p>
  </div>

  <mat-divider></mat-divider>

  <div class="modal-body">
    <mat-form-field appearance="outline" class="full-width">
      <mat-label>New Password</mat-label>
      <input matInput type="password" [(ngModel)]="newPassword" minlength="6" required>
      <mat-hint>অন্তত ৬ অক্ষর</mat-hint>
    </mat-form-field>

    <mat-form-field appearance="outline" class="full-width">
      <mat-label>Confirm Password</mat-label>
      <input matInput type="password" [(ngModel)]="confirmPassword" required>
    </mat-form-field>

    <p class="warn-text" *ngIf="newPassword && confirmPassword && newPassword !== confirmPassword">
      পাসওয়ার্ড দুটো মিলছে না।
    </p>
  </div>

  <div class="modal-footer">
    <button mat-stroked-button (click)="cancel()" [disabled]="saving">
      <mat-icon>close</mat-icon> Cancel
    </button>
    <button mat-raised-button color="warn" [disabled]="!canSubmit() || saving" (click)="submit()">
      <mat-spinner *ngIf="saving" diameter="20"></mat-spinner>
      <mat-icon *ngIf="!saving">lock_reset</mat-icon>
      {{ saving ? 'Resetting...' : 'Reset Password' }}
    </button>
  </div>
</div>
  `,
  styles: [`
    .modal-wrapper { min-width: 380px; }
    .modal-header { padding: 16px 20px 8px; }
    .modal-header h2 { font-size: 18px; font-weight: 700; color: #1a237e; margin: 0; }
    .sub { color: #94a3b8; font-size: 0.8rem; margin: 4px 0 0; }
    .modal-body { padding: 14px 20px; display: flex; flex-direction: column; gap: 6px; }
    .full-width { width: 100%; }
    .warn-text { color: #c62828; font-size: 0.8rem; margin: 0; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 12px 20px 16px; border-top: 1px solid #eee; }
    .modal-footer button { min-width: 140px; height: 42px; }
  `]
})
export class ResetPasswordModalComponent {

  newPassword = '';
  confirmPassword = '';
  saving = false;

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
          this.toast.success('✅ পাসওয়ার্ড রিসেট হয়েছে!');
          this.dialogRef.close(true);
        } else {
          this.toast.error(res.message);
        }
      },
      error: (err) => {
        this.saving = false;
        this.toast.error(err?.message || 'রিসেট করা যায়নি।');
      }
    });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}