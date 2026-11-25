// src/app/core/services/auth.service.ts

import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';
import {
  LoginRequest,
  ApiResponse,
  LoginResponse,
  AdminResetPasswordRequest,
  UpdateUserRequest,
  UpdateUserRoleRequest,
  AppUser,
  CreateUserRequest,
  ChangePasswordRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  UserFilterRequest,
  UserListResponse
} from '../../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private TOKEN_KEY = 'sm_token';
  private USER_KEY = 'sm_user';

  constructor(private api: ApiService, private router: Router) {}

  // ============ Authentication ============

  login(dto: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.api.post<ApiResponse<LoginResponse>>('auth/login', dto).pipe(
      tap(res => {
        if (res.success) {
          localStorage.setItem(this.TOKEN_KEY, res.data.token);
          localStorage.setItem(this.USER_KEY, JSON.stringify(res.data));
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.router.navigate(['/login']);
  }

  // ============ Token Management ============

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): LoginResponse | null {
    const u = localStorage.getItem(this.USER_KEY);
    return u ? JSON.parse(u) : null;
  }

  // ============ User Info ============

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  isAdmin(): boolean {
    return this.getCurrentUser()?.roles?.includes('Admin') ?? false;
  }

  hasRole(role: string): boolean {
    return this.getCurrentUser()?.roles?.includes(role) ?? false;
  }

  getFullName(): string {
    return this.getCurrentUser()?.fullName ?? 'User';
  }

  getUserId(): number {
    return this.getCurrentUser()?.userId ?? 0;
  }

  getUserRole(): string | null {
    const user = this.getCurrentUser();
    return user?.roles?.[0] || null;
  }

  // ============ NEW: Role Management Methods ============

  /**
   * Get all roles of current user
   */
  getUserRoles(): string[] {
    return this.getCurrentUser()?.roles || [];
  }

  /**
   * Check if user has any of the given roles
   * @param roles - Array of role names
   * @returns boolean
   */
  hasAnyRole(roles: string[]): boolean {
    if (!roles || roles.length === 0) return true;
    const userRoles = this.getUserRoles();
    return roles.some(role => userRoles.includes(role));
  }

  /**
   * Check if user has all of the given roles
   * @param roles - Array of role names
   * @returns boolean
   */
  hasAllRoles(roles: string[]): boolean {
    if (!roles || roles.length === 0) return true;
    const userRoles = this.getUserRoles();
    return roles.every(role => userRoles.includes(role));
  }

  /**
   * Get primary role of current user
   */
  getPrimaryRole(): string {
    const roles = this.getUserRoles();
    return roles.length > 0 ? roles[0] : 'User';
  }

  /**
   * Check if user is Cashier
   */
  isCashier(): boolean {
    return this.getUserRoles().includes('Cashier');
  }

  /**
   * Check if user is Manager
   */
  isManager(): boolean {
    return this.getUserRoles().includes('Manager');
  }

  /**
   * Check if user is Admin
   */
  isAdminUser(): boolean {
    return this.getUserRoles().includes('Admin');
  }

  /**
   * Get user role display name with icon
   */
  getRoleDisplay(): { name: string; icon: string; color: string } {
    const roles = this.getUserRoles();
    const roleMap: { [key: string]: { name: string; icon: string; color: string } } = {
      'Admin': { name: 'Administrator', icon: 'admin_panel_settings', color: '#d32f2f' },
      'Manager': { name: 'Manager', icon: 'manage_accounts', color: '#ed6c02' },
      'Cashier': { name: 'Cashier', icon: 'point_of_sale', color: '#2e7d32' }
    };

    if (roles.length === 0) {
      return { name: 'User', icon: 'person', color: '#9e9e9e' };
    }

    return roleMap[roles[0]] || { name: roles[0], icon: 'person', color: '#9e9e9e' };
  }

  /**
   * Check if user can access a specific module
   * @param module - Module name (e.g., 'purchase', 'users', 'reports')
   * @returns boolean
   */
  canAccessModule(module: string): boolean {
    const rolePermissions: { [key: string]: string[] } = {
      // Admin can access everything
      // Manager can access most things
      // Cashier can access limited things
    };

    const userRoles = this.getUserRoles();
    
    // Admin can access everything
    if (userRoles.includes('Admin')) return true;

    // Module permissions for non-admin users
    const allowedModules: { [key: string]: string[] } = {
      'dashboard': ['Admin', 'Manager', 'Cashier'],
      'pos': ['Admin', 'Manager', 'Cashier'],
      'sales': ['Admin', 'Manager', 'Cashier'],
      'sale-returns': ['Admin', 'Manager', 'Cashier'],
      'purchase': ['Admin', 'Manager'],
      'products': ['Admin', 'Manager'],
      'expenses': ['Admin', 'Manager'],
      'master': ['Admin', 'Manager'],
      'reports': ['Admin', 'Manager', 'Cashier'],
      'analytics': ['Admin'],
      'targets': ['Admin', 'Manager'],
      'alerts': ['Admin', 'Manager'],
      'users': ['Admin'],
      'audit': ['Admin'],
      'settings': ['Admin'],
      'profile': ['Admin', 'Manager', 'Cashier']
    };

    const allowedRoles = allowedModules[module] || [];
    return allowedRoles.some(role => userRoles.includes(role));
  }

  // ============ User Management (Admin Only) ============

  /**
   * Get all users with pagination and filters
   * GET /api/auth/users
   */
  getAllUsers(filter?: UserFilterRequest): Observable<ApiResponse<UserListResponse>> {
    return this.api.get<ApiResponse<UserListResponse>>('auth/users', filter);
  }

  /**
   * Get user by ID
   * GET /api/auth/users/{userId}
   */
  getUserById(userId: number): Observable<ApiResponse<AppUser>> {
    return this.api.get<ApiResponse<AppUser>>(`auth/users/${userId}`);
  }

  /**
   * Create new user (Admin only)
   * POST /api/auth/users
   */
  createUser(dto: CreateUserRequest): Observable<ApiResponse<AppUser>> {
    const registerDto = {
      fullName: dto.fullName,
      userName: dto.userName,
      email: dto.email,
      phone: dto.phone || '',
      address: dto.address || '',
      password: dto.password,
      roleName: dto.role
    };
    
    return this.api.post<ApiResponse<AppUser>>('auth/users', registerDto);
  }

  /**
   * Update user information (Admin only)
   * PUT /api/auth/users/{userId}
   */
  updateUser(userId: number, dto: UpdateUserRequest): Observable<ApiResponse<AppUser>> {
    return this.api.put<ApiResponse<AppUser>>(`auth/users/${userId}`, dto);
  }

  /**
   * Update user role (Admin only)
   * PUT /api/auth/users/{userId}/role
   */
  updateUserRole(userId: number, dto: UpdateUserRoleRequest): Observable<ApiResponse<boolean>> {
    return this.api.put<ApiResponse<boolean>>(`auth/users/${userId}/role`, dto);
  }

  /**
   * Toggle user active status (Admin only)
   * PATCH /api/auth/users/{userId}/toggle-status
   */
  toggleUserStatus(userId: number): Observable<ApiResponse<boolean>> {
    return this.api.patch<ApiResponse<boolean>>(`auth/users/${userId}/toggle-status`, {});
  }

  /**
   * Admin reset user password (Admin only)
   * POST /api/auth/users/{userId}/reset-password
   */
  adminResetPassword(userId: number, dto: AdminResetPasswordRequest): Observable<ApiResponse<boolean>> {
    return this.api.post<ApiResponse<boolean>>(`auth/users/${userId}/reset-password`, dto);
  }

  /**
   * Delete user (Admin only)
   * DELETE /api/auth/users/{userId}
   */
  deleteUser(userId: number): Observable<ApiResponse<boolean>> {
    return this.api.delete<ApiResponse<boolean>>(`auth/users/${userId}`);
  }

  // ============ User Self-Service ============

  changePassword(dto: ChangePasswordRequest): Observable<ApiResponse<boolean>> {
    return this.api.post<ApiResponse<boolean>>('auth/change-password', dto);
  }

  forgotPassword(email: string): Observable<ApiResponse<boolean>> {
    return this.api.post<ApiResponse<boolean>>('auth/forgot-password', { email });
  }

  resetPassword(dto: ResetPasswordRequest): Observable<ApiResponse<boolean>> {
    return this.api.post<ApiResponse<boolean>>('auth/reset-password', dto);
  }

  updateProfile(dto: UpdateUserRequest): Observable<ApiResponse<AppUser>> {
    const userId = this.getUserId();
    return this.updateUser(userId, dto);
  }

  // ============ Helper Methods ============

  refreshUserData(): void {
    const userId = this.getUserId();
    if (userId > 0) {
      this.getUserById(userId).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            const user = this.getCurrentUser();
            if (user) {
              const updatedUser = {
                ...user,
                fullName: res.data.fullName,
                email: res.data.email,
                phone: res.data.phone,
                address: res.data.address,
                roles: res.data.roles
              };
              localStorage.setItem(this.USER_KEY, JSON.stringify(updatedUser));
            }
          }
        },
        error: () => {
          // Silent fail
        }
      });
    }
  }

  clearAllData(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.clear();
  }
}