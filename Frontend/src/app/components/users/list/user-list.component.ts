// src/app/components/users/list/user-list.component.ts

import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatChipsModule } from '@angular/material/chips';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { AppUser } from '../../../models/auth.model';
import { AddUserModalComponent } from '../add-user-modal.component';
import { EditUserModalComponent } from '../edit-user-modal.component';
import { ResetPasswordModalComponent } from '../reset-password-modal.component';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatChipsModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTooltipModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatMenuModule
  ],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.css']
})
export class UserListComponent implements OnInit, AfterViewInit {
  allUsers: AppUser[] = [];
  dataSource = new MatTableDataSource<AppUser>([]);
  displayedColumns: string[] = [
    'fullName',
    'userName',
    'email',
    'phone',
    'roles',
    'status',
    'createdAt',
    'actions'
  ];

  availableRoles: string[] = ['Admin', 'Manager', 'Cashier'];

  isLoading = false;
  totalUsers = 0;
  filteredCount = 0;

  searchTerm = '';
  selectedRole = '';
  selectedStatus: '' | 'active' | 'inactive' = '';

  currentUserId = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  totalActive = 0;
  totalInactive = 0;
  totalAdmins = 0;
  totalManagers = 0;
  totalCashiers = 0;

  constructor(
    private authService: AuthService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId();
    this.loadUsers();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  loadUsers(): void {
    this.isLoading = true;

    this.authService.getAllUsers().subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res?.success) {
          const users: AppUser[] = Array.isArray(res.data)
            ? res.data
            : (res.data?.users || []);
          this.allUsers = users;
          this.updateStats(users);
          this.applyFilters();
        } else {
          this.toast.error(res?.message || 'Failed to load user list.');
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error loading users:', err);
        this.toast.error(err?.error?.message || err?.message || 'Failed to load user list.');
      }
    });
  }

  updateStats(users: AppUser[]): void {
    this.totalUsers = users.length;
    this.totalActive = users.filter(u => u.isActive).length;
    this.totalInactive = users.filter(u => !u.isActive).length;
    this.totalAdmins = users.filter(u => u.roles?.includes('Admin')).length;
    this.totalManagers = users.filter(u => u.roles?.includes('Manager')).length;
    this.totalCashiers = users.filter(u => u.roles?.includes('Cashier')).length;
  }

  applyFilters(): void {
    const term = this.searchTerm.trim().toLowerCase();

    const filtered = this.allUsers.filter(u => {
      const matchesTerm = !term ||
        (u.fullName || '').toLowerCase().includes(term) ||
        (u.userName || '').toLowerCase().includes(term) ||
        (u.email || '').toLowerCase().includes(term) ||
        (u.phone || '').toLowerCase().includes(term) ||
        (u.roles || []).join(' ').toLowerCase().includes(term);

      const matchesRole = !this.selectedRole ||
        (u.roles || []).includes(this.selectedRole);

      const matchesStatus = !this.selectedStatus ||
        (this.selectedStatus === 'active' && u.isActive) ||
        (this.selectedStatus === 'inactive' && !u.isActive);

      return matchesTerm && matchesRole && matchesStatus;
    });

    this.dataSource.data = filtered;
    this.filteredCount = filtered.length;
    if (this.paginator) {
      this.paginator.firstPage();
    }
  }

  clearFilter(): void {
    this.searchTerm = '';
    this.selectedRole = '';
    this.selectedStatus = '';
    this.applyFilters();
  }

  hasActiveFilters(): boolean {
    return !!(this.searchTerm.trim() || this.selectedRole || this.selectedStatus);
  }

  isCurrentUser(user: AppUser): boolean {
    return this.currentUserId > 0 && user.userId === this.currentUserId;
  }

  openAddUser(): void {
    const ref = this.dialog.open(AddUserModalComponent, {
      width: '520px',
      maxWidth: '94vw',
      disableClose: true,
      panelClass: 'add-user-dialog'
    });

    ref.afterClosed().subscribe(success => {
      if (success) {
        this.loadUsers();
      }
    });
  }

  openEditUser(user: AppUser): void {
    const ref = this.dialog.open(EditUserModalComponent, {
      width: '540px',
      maxWidth: '94vw',
      disableClose: true,
      data: { user },
      panelClass: 'edit-user-dialog'
    });

    ref.afterClosed().subscribe(success => {
      if (success) {
        this.loadUsers();
      }
    });
  }

  openResetPassword(user: AppUser): void {
    const ref = this.dialog.open(ResetPasswordModalComponent, {
      width: '440px',
      maxWidth: '94vw',
      disableClose: true,
      data: { user },
      panelClass: 'reset-password-dialog'
    });

    ref.afterClosed().subscribe(success => {
      if (success) {
        this.loadUsers();
      }
    });
  }

  async toggleStatus(user: AppUser, event?: any): Promise<void> {
    if (this.isCurrentUser(user)) {
      if (event?.source) event.source.checked = user.isActive;
      this.toast.warning('You cannot deactivate your own account.');
      return;
    }

    const action = user.isActive ? 'Deactivate' : 'Activate';
    const newStatus = user.isActive ? 'Inactive' : 'Active';

    const confirmed = await this.confirmService.ask({
      title: `${action} ${user.fullName}?`,
      message: user.isActive
        ? `${user.fullName} will no longer be able to log in.`
        : `${user.fullName} will be able to log in again.`,
      confirmText: action,
      cancelText: 'Cancel',
      type: user.isActive ? 'warning' : 'success'
    });

    if (!confirmed) {
      if (event?.source) {
        event.source.checked = user.isActive;
      }
      return;
    }

    this.authService.toggleUserStatus(user.userId).subscribe({
      next: (res: any) => {
        if (res?.success) {
          user.isActive = !user.isActive;
          this.updateStats(this.allUsers);
          this.applyFilters();
          this.toast.success(`${user.fullName} is now ${newStatus}.`);
        } else {
          if (event?.source) event.source.checked = user.isActive;
          this.toast.error(res?.message || 'Failed to update status.');
        }
      },
      error: (err) => {
        if (event?.source) event.source.checked = user.isActive;
        console.error('Error toggling status:', err);
        this.toast.error(err?.error?.message || err?.message || 'Status update failed.');
      }
    });
  }

  async changeRole(user: AppUser, newRole: string, event?: any): Promise<void> {
    const currentRole = user.roles?.[0] || 'Cashier';
    if (currentRole === newRole) return;

    const confirmed = await this.confirmService.ask({
      title: 'Change User Role?',
      message: `Change ${user.fullName}'s role from "${currentRole}" to "${newRole}"?`,
      confirmText: 'Change Role',
      cancelText: 'Cancel',
      type: 'warning'
    });

    if (!confirmed) {
      if (event?.source) {
        event.source.value = currentRole;
      }
      return;
    }

    this.authService.updateUserRole(user.userId, { roleName: newRole }).subscribe({
      next: (res: any) => {
        if (res?.success) {
          user.roles = [newRole];
          this.updateStats(this.allUsers);
          this.applyFilters();
          this.toast.success(`${user.fullName}'s role changed to ${newRole}.`);
        } else {
          if (event?.source) event.source.value = currentRole;
          this.toast.error(res?.message || 'Failed to update role.');
        }
      },
      error: (err) => {
        if (event?.source) event.source.value = currentRole;
        console.error('Error changing role:', err);
        this.toast.error(err?.error?.message || err?.message || 'Role update failed.');
      }
    });
  }

  async deleteUser(user: AppUser): Promise<void> {
    if (this.isCurrentUser(user)) {
      this.toast.warning('You cannot delete your own account.');
      return;
    }

    const confirmed = await this.confirmService.ask({
      title: `Delete ${user.fullName}?`,
      message: 'This action cannot be undone. All user access will be permanently removed.',
      confirmText: 'Delete User',
      cancelText: 'Cancel',
      type: 'danger'
    });

    if (!confirmed) return;

    this.isLoading = true;
    this.authService.deleteUser(user.userId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res?.success) {
          this.toast.success(`${user.fullName} deleted successfully.`);
          this.loadUsers();
        } else {
          this.toast.error(res?.message || 'Failed to delete user.');
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error deleting user:', err);
        this.toast.error(err?.error?.message || err?.message || 'User deletion failed.');
      }
    });
  }

  exportCsv(): void {
    const rows = this.dataSource.data;
    if (!rows.length) {
      this.toast.warning('No users available to export.');
      return;
    }

    const escapeCsv = (val: unknown): string => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = ['ID', 'Full Name', 'Username', 'Email', 'Phone', 'Role', 'Status', 'Joined Date'];
    const csvLines = [
      headers.join(','),
      ...rows.map(u => [
        u.userId,
        u.fullName,
        u.userName,
        u.email,
        u.phone || '',
        (u.roles || []).join('; '),
        u.isActive ? 'Active' : 'Inactive',
        u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-US') : ''
      ].map(escapeCsv).join(','))
    ];

    const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartmart-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast.success('User list exported to CSV.');
  }

  getUserInitials(user: AppUser): string {
    if (!user.fullName) return 'U';
    const names = user.fullName.trim().split(/\s+/);
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
  }

  getAvatarGradient(user: AppUser): string {
    if (!user.isActive) return 'linear-gradient(135deg, #64748b, #475569)';
    const role = user.roles?.[0] || '';
    if (role === 'Admin') return 'linear-gradient(135deg, #4f46e5, #7c3aed)';
    if (role === 'Manager') return 'linear-gradient(135deg, #d97706, #f59e0b)';
    return 'linear-gradient(135deg, #0284c7, #0ea5e9)';
  }

  getRoleClass(role: string): string {
    switch (role) {
      case 'Admin': return 'role-admin';
      case 'Manager': return 'role-manager';
      case 'Cashier': return 'role-cashier';
      default: return 'role-default';
    }
  }

  getRoleIcon(role: string): string {
    switch (role) {
      case 'Admin': return 'admin_panel_settings';
      case 'Manager': return 'manage_accounts';
      case 'Cashier': return 'point_of_sale';
      default: return 'person';
    }
  }

  getStatusColor(isActive: boolean): string {
    return isActive ? 'primary' : 'warn';
  }

  getStatusText(isActive: boolean): string {
    return isActive ? 'Active' : 'Inactive';
  }

  refresh(): void {
    this.loadUsers();
    this.toast.info('Refreshing user list...');
  }
}
