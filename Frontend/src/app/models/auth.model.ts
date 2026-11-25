// src/app/models/auth.model.ts

// ============ Existing Interfaces ============

export interface LoginRequest {
  userName: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresAt: string;
  userId: number;
  fullName: string;
  userName: string;
  roles: string[];
  email?: string;
  phone?: string;
  address?: string;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors: string[];
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
}

export interface UpdateUserRoleRequest {
  roleName: string;
}

export interface AdminResetPasswordRequest {
  newPassword: string;
}

export interface AppUser {
  userId: number;
  userName: string;
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  roles: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

// ============ New Interfaces ============

export interface CreateUserRequest {
  fullName: string;
  userName: string;
  email: string;
  phone?: string;
  address?: string;
  password: string;
  role: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UserFilterRequest {
  searchTerm?: string;
  role?: string;
  isActive?: boolean;
  pageNumber?: number;
  pageSize?: number;
}

export interface UserListResponse {
  users: AppUser[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}