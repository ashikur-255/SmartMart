// src/app/layout/layout.component.ts

import { Component, OnInit, OnDestroy, HostListener, Renderer2 } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, Router, NavigationEnd, RouterModule } from '@angular/router';
import { filter, takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';

// Angular Material
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatBadgeModule } from '@angular/material/badge';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

interface NavItem {
  label: string;
  icon: string;
  route?: string;
  adminOnly: boolean;
  children?: { label: string; icon: string; route: string; adminOnly?: boolean }[];
  expanded?: boolean;
}

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterModule,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    MatTooltipModule,
    MatBadgeModule,
    MatSlideToggleModule // ✅ Added for dark mode toggle
  ],
  templateUrl: './layout.component.html',
  styleUrls: ['./layout.component.css']
})
export class LayoutComponent implements OnInit, OnDestroy {

  sidebarOpen = true;
  currentRoute = '';
  fullName = '';
  isAdmin = false;
  notificationCount = 3;
  isMobile: boolean = false;
  darkMode: boolean = false; // ✅ Added dark mode state

  navItems: NavItem[] = [
    // ─── Dashboard ──────────────────────────────────────────────
    {
      label: 'Dashboard',
      icon: 'dashboard',
      route: '/dashboard',
      adminOnly: false
    },
    
    // ─── POS ─────────────────────────────────────────────────────
    {
      label: 'POS Billing',
      icon: 'point_of_sale',
      route: '/pos',
      adminOnly: false
    },
    
    // ─── Sales ──────────────────────────────────────────────────
    {
      label: 'Sales',
      icon: 'receipt_long',
      adminOnly: false,
      expanded: false,
      children: [
        { label: 'Sale List', icon: 'list', route: '/sales' },
        { label: 'New Sale', icon: 'add', route: '/sales/new' },
        { label: 'Sale Returns', icon: 'assignment_return', route: '/sale-returns' }
      ]
    },

    // ─── Purchase ───────────────────────────────────────────────
    {
      label: 'Purchase',
      icon: 'shopping_cart',
      adminOnly: true,
      expanded: false,
      children: [
        { label: 'Purchase List', icon: 'list', route: '/purchase' },
        { label: 'New Purchase', icon: 'add', route: '/purchase/new' },
        { label: 'Purchase Returns', icon: 'assignment_return', route: '/purchase-return' },

      ]
    },
    
    // ─── Products ───────────────────────────────────────────────
    {
      label: 'Products',
      icon: 'inventory_2',
      route: '/products',
      adminOnly: true
    },
    
    // ─── Expenses ──────────────────────────────────────────────
    {
      label: 'Expenses',
      icon: 'payments',
      route: '/expenses',
      adminOnly: true
    },
    
    // ─── Master Data ────────────────────────────────────────────
    {
      label: 'Master Data',
      icon: 'settings',
      adminOnly: true,
      expanded: false,
      children: [
        { label: 'Categories', icon: 'category', route: '/master/categories' },
        { label: 'Brands', icon: 'branding_watermark', route: '/master/brands' },
        { label: 'Suppliers', icon: 'local_shipping', route: '/master/suppliers' },
        { label: 'Customers', icon: 'people', route: '/master/customers' },
        { label: 'Units', icon: 'straighten', route: '/master/units' }
      ]
    },
    
    // ─── Reports ──────────────────────────────────────────────────
    {
      label: 'Reports',
      icon: 'bar_chart',
      adminOnly: false,
      expanded: false,
      children: [
        { label: 'Sales Report', icon: 'trending_up', route: '/reports/sales' },
        { label: 'Purchase Report', icon: 'shopping_bag', route: '/reports/purchase' },
        { label: 'Stock Report', icon: 'inventory', route: '/reports/stock' },
        { label: 'Profit & Loss', icon: 'account_balance', route: '/reports/profit-loss' },
        { label: 'Customer Due', icon: 'people', route: '/reports/customer-due' },
        { label: 'Supplier Due', icon: 'people_outline', route: '/reports/supplier-due' },
        { label: 'Activity Report', icon: 'history', route: '/reports/activity' },
        { label: 'Comparison Report', icon: 'compare_arrows', route: '/reports/comparison' }
      ]
    },
    
    // ─── Analytics ──────────────────────────────────────────────
    {
      label: 'Analytics',
      icon: 'analytics',
      adminOnly: true,
      expanded: false,
      children: [
        { label: 'Sales Analytics', icon: 'trending_up', route: '/analytics/sales' },
        { label: 'Inventory Analytics', icon: 'inventory', route: '/analytics/inventory' },
        { label: 'KPI Dashboard', icon: 'dashboard', route: '/analytics/kpi' }
      ]
    },
    
    // ✅ ─── Refund Management (NEW) ─────────────────────────────
    {
      label: 'Refund Management',
      icon: 'payments',
      adminOnly: true,
      expanded: false,
      children: [
        { label: 'All Refunds', icon: 'list', route: '/refunds', adminOnly: true },
        { label: 'Refund Summary', icon: 'analytics', route: '/refund-summary', adminOnly: true }
      ]
    },
    
    // ─── User Management ────────────────────────────────────────
    {
      label: 'User Management',
      icon: 'people',
      adminOnly: true,
      expanded: false,
      children: [
        { label: 'All Users', icon: 'people', route: '/users' },
        { label: 'My Profile', icon: 'person', route: '/profile' },
        { label: 'Audit Log', icon: 'history', route: '/audit' }
      ]
    },
    
    // ─── Settings ────────────────────────────────────────────────
    {
      label: 'Settings',
      icon: 'settings_applications',
      adminOnly: true,
      expanded: false,
      children: [
        { label: 'General Settings', icon: 'settings', route: '/settings' },
        { label: 'Profile', icon: 'person', route: '/profile' }
      ]
    }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    public auth: AuthService,
    private router: Router,
    private toast: ToastService,
    private renderer: Renderer2 // ✅ Added for dark mode
  ) {
    // ✅ Load dark mode preference from localStorage
    const savedMode = localStorage.getItem('darkMode');
    this.darkMode = savedMode === 'true';
    this.applyDarkMode(this.darkMode);
  }

  ngOnInit(): void {
    this.fullName = this.auth.getFullName();
    this.isAdmin = this.auth.isAdmin();
    this.checkScreenSize();

    this.router.events
      .pipe(
        filter(e => e instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((e: any) => {
        this.currentRoute = e.urlAfterRedirects;
        if (this.isMobile) {
          this.sidebarOpen = false;
        }
      });

    this.currentRoute = this.router.url;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('window:resize', ['$event'])
  onResize(event: Event): void {
    this.checkScreenSize();
  }

  private checkScreenSize(): void {
    const width = window.innerWidth;
    this.isMobile = width < 900;
    if (this.isMobile) {
      this.sidebarOpen = false;
    } else {
      this.sidebarOpen = true;
    }
  }

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  toggleExpand(item: NavItem): void {
    item.expanded = !item.expanded;
  }

  isActive(route?: string): boolean {
    if (!route) return false;
    if (route === '/dashboard') return this.currentRoute === '/dashboard';
    return this.currentRoute.startsWith(route);
  }

  isGroupActive(item: NavItem): boolean {
    return item.children?.some(c => this.isActive(c.route)) ?? false;
  }

  canShow(item: NavItem): boolean {
    if (!item.adminOnly) return true;
    return this.isAdmin;
  }

  // ✅ Check if child item can be shown (with adminOnly support)
  canShowChild(child: { adminOnly?: boolean }): boolean {
    if (!child.adminOnly) return true;
    return this.isAdmin;
  }

  navigate(route: string): void {
    if (this.isMobile) {
      this.sidebarOpen = false;
    }
    this.router.navigate([route]);
  }

  logout(): void {
    this.auth.logout();
    this.toast.success('Logged out successfully');
  }

  getInitial(): string {
    return this.fullName?.charAt(0)?.toUpperCase() || 'U';
  }

  // ✅ Dark Mode Toggle Method
  toggleDarkMode(): void {
    this.darkMode = !this.darkMode;
    this.applyDarkMode(this.darkMode);
    localStorage.setItem('darkMode', String(this.darkMode));
  }

  // ✅ Apply Dark Mode to DOM
  private applyDarkMode(enabled: boolean): void {
    if (enabled) {
      this.renderer.addClass(document.body, 'dark-mode');
      this.renderer.addClass(document.documentElement, 'dark-mode');
    } else {
      this.renderer.removeClass(document.body, 'dark-mode');
      this.renderer.removeClass(document.documentElement, 'dark-mode');
    }
    window.dispatchEvent(new CustomEvent('smartmart-theme-change', { detail: { darkMode: enabled } }));
  }
}