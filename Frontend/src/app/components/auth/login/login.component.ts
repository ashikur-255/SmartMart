import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

// Angular Material
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCheckboxModule } from '@angular/material/checkbox';

import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatCheckboxModule
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {

  form!: FormGroup;
  loading = false;
  hidePassword = true;
  errorMessage = '';
  submitted = false;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private toast: ToastService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Already logged in? → dashboard
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }

    // Build form with validation
    this.form = this.fb.group({
      userName: ['', [Validators.required, Validators.minLength(3)]],
      password: ['', [Validators.required, Validators.minLength(4)]],
      rememberMe: [false]
    });

    // Load remembered username if any
    const savedUser = localStorage.getItem('remembered_username');
    if (savedUser) {
      this.form.patchValue({
        userName: savedUser,
        rememberMe: true
      });
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast['warning']('Please fill in all required fields correctly.');
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.submitted = true;

    const dto = this.form.value;

    this.auth.login(dto).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.success) {
          // Remember me logic
          if (dto.rememberMe) {
            localStorage.setItem('remembered_username', dto.userName);
          } else {
            localStorage.removeItem('remembered_username');
          }
          this.toast.success(`Welcome back, ${res.data.fullName}!`);
          this.router.navigate(['/dashboard']);
        } else {
          this.errorMessage = res.message || 'Login failed. Please try again.';
          this.toast.error(this.errorMessage);
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Login error:', err);
        this.errorMessage = 'Server error. Please check your connection.';
        this.toast.error(this.errorMessage);
      }
    });
  }

  // Optional: Forgot password placeholder
  onForgotPassword(): void {
    this.toast.info('Password reset feature coming soon.');
  }

  // Helper for template
  get f() { return this.form.controls; }
}