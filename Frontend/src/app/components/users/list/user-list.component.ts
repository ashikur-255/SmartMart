// src/app/components/user-list/user-list.component.ts

import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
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
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { AppUser, UserFilterRequest } from '../../../models/auth.model';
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
    MatInputModule
  ],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.css']
})
export class UserListComponent implements OnInit, AfterViewInit {
  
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
  
  searchTerm = '';
  selectedRole = '';
  
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  
  totalActive = 0;
  totalInactive = 0;
  totalAdmins = 0;
  totalCashiers = 0;

  constructor(
    private authService: AuthService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    
    this.dataSource.filterPredicate = (data: AppUser, filter: string) => {
      const searchTerm = filter.toLowerCase();
      return (
        data.fullName.toLowerCase().includes(searchTerm) ||
        data.userName.toLowerCase().includes(searchTerm) ||
        data.email.toLowerCase().includes(searchTerm) ||
        data.phone?.toLowerCase().includes(searchTerm) ||
        data.roles.join(' ').toLowerCase().includes(searchTerm)
      );
    };
  }

  loadUsers(): void {
    this.isLoading = true;
    
    const filter: UserFilterRequest = {
      searchTerm: this.searchTerm || undefined,
      role: this.selectedRole || undefined,
      pageNumber: this.paginator?.pageIndex ? this.paginator.pageIndex + 1 : 1,
      pageSize: this.paginator?.pageSize || 10
    };

    this.authService.getAllUsers(filter).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.success) {
          const users = res.data?.users || res.data || [];
          this.dataSource.data = users;
          this.totalUsers = res.data?.totalCount || users.length;
          this.updateStats(users);
        } else {
          this.toast.error(res.message || 'Failed to load users');
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error loading users:', err);
        this.toast.error('User list লোড করা যায়নি।');
      }
    });
  }

  updateStats(users: AppUser[]): void {
    this.totalActive = users.filter(u => u.isActive).length;
    this.totalInactive = users.filter(u => !u.isActive).length;
    this.totalAdmins = users.filter(u => u.roles.includes('Admin')).length;
    this.totalCashiers = users.filter(u => u.roles.includes('Cashier')).length;
  }

  applyFilter(): void {
    this.dataSource.filter = this.searchTerm.trim().toLowerCase();
  }

  clearFilter(): void {
    this.searchTerm = '';
    this.selectedRole = '';
    this.dataSource.filter = '';
    this.loadUsers();
  }

  onRoleFilterChange(role: string): void {
    this.selectedRole = role;
    this.loadUsers();
  }

  openAddUser(): void {
    const ref = this.dialog.open(AddUserModalComponent, {
      width: '500px',
      maxWidth: '90vw',
      disableClose: true,
      panelClass: 'add-user-dialog'
    });
    
    ref.afterClosed().subscribe(success => {
      if (success) {
        this.loadUsers();
        this.toast.success('New user added successfully!');
      }
    });
  }

  openEditUser(user: AppUser): void {
    const ref = this.dialog.open(EditUserModalComponent, {
      width: '520px',
      maxWidth: '90vw',
      disableClose: true,
      data: { user },
      panelClass: 'edit-user-dialog'
    });
    
    ref.afterClosed().subscribe(success => {
      if (success) {
        this.loadUsers();
        this.toast.success(`${user.fullName} updated successfully!`);
      }
    });
  }

  openResetPassword(user: AppUser): void {
    const ref = this.dialog.open(ResetPasswordModalComponent, {
      width: '450px',
      maxWidth: '90vw',
      disableClose: true,
      data: { user },
      panelClass: 'reset-password-dialog'
    });
    
    ref.afterClosed().subscribe(success => {
      if (success) {
        this.toast.success(`Password reset for ${user.fullName}`);
      }
    });
  }

  async toggleStatus(user: AppUser): Promise<void> {
    const action = user.isActive ? 'Deactivate' : 'Activate';
    const newStatus = user.isActive ? 'Inactive' : 'Active';
    
    const confirmed = await this.confirmService.ask({
      title: `${action} ${user.fullName}?`,
      message: user.isActive
        ? `⚠️ ${user.fullName} will no longer be able to login.`
        : `✅ ${user.fullName} will be able to login again.`,
      confirmText: action,
      cancelText: 'Cancel',
      type: user.isActive ? 'warning' : 'success'
    });
    
    if (!confirmed) return;

    this.authService.toggleUserStatus(user.userId).subscribe({
      next: (res: any) => {
        if (res.success) {
          user.isActive = !user.isActive;
          this.updateStats(this.dataSource.data);
          this.toast.success(`${user.fullName} is now ${newStatus}`);
        } else {
          this.toast.error(res.message || 'Failed to update status');
        }
      },
      error: (err) => {
        console.error('Error toggling status:', err);
        this.toast.error(err?.error?.message || 'Status update failed');
      }
    });
  }

  async changeRole(user: AppUser, newRole: string): Promise<void> {
    const currentRole = user.roles[0];
    if (currentRole === newRole) return;

    const confirmed = await this.confirmService.ask({
      title: 'Change User Role?',
      message: `Change ${user.fullName}'s role from "${currentRole}" to "${newRole}"?`,
      confirmText: 'Change Role',
      cancelText: 'Cancel',
      type: 'warning'
    });
    
    if (!confirmed) {
      // Reset the select value
      const selectElement = document.querySelector(`[data-user-id="${user.userId}"]`) as HTMLSelectElement;
      if (selectElement) {
        selectElement.value = currentRole;
      }
      return;
    }

    this.authService.updateUserRole(user.userId, { roleName: newRole }).subscribe({
      next: (res: any) => {
        if (res.success) {
          user.roles = [newRole];
          this.updateStats(this.dataSource.data);
          this.toast.success(`${user.fullName}'s role changed to ${newRole}`);
        } else {
          this.toast.error(res.message || 'Failed to update role');
        }
      },
      error: (err) => {
        console.error('Error changing role:', err);
        this.toast.error(err?.error?.message || 'Role update failed');
        user.roles = [currentRole];
      }
    });
  }

  async deleteUser(user: AppUser): Promise<void> {
    const confirmed = await this.confirmService.ask({
      title: `Delete ${user.fullName}?`,
      message: `⚠️ This action cannot be undone. All user data will be permanently removed.`,
      confirmText: 'Delete User',
      cancelText: 'Cancel',
      type: 'danger'
    });
    
    if (!confirmed) return;

    this.isLoading = true;
    this.authService.deleteUser(user.userId).subscribe({
      next: (res: any) => {
        this.isLoading = false;
        if (res.success) {
          this.toast.success(`${user.fullName} deleted successfully`);
          this.loadUsers();
        } else {
          this.toast.error(res.message || 'Failed to delete user');
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error deleting user:', err);
        this.toast.error(err?.error?.message || 'User deletion failed');
      }
    });
  }

  getUserInitials(user: AppUser): string {
    if (!user.fullName) return 'U';
    const names = user.fullName.trim().split(' ');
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

  getStatusColor(isActive: boolean): string {
    return isActive ? 'primary' : 'warn';
  }

  getStatusText(isActive: boolean): string {
    return isActive ? 'Active' : 'Inactive';
  }

  onPageChange(): void {
    this.loadUsers();
  }

  refresh(): void {
    this.loadUsers();
    this.toast.info('Refreshing user list...');
  }
}