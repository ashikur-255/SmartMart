// src/app/app.routes.ts

import { Routes } from '@angular/router';
import { LayoutComponent } from './layout.component';
import { authGuard, adminGuard, managerGuard, roleGuard } from '../../core/guards/auth.guard';

export const LAYOUT_ROUTES: Routes = [
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      
      // ─── DASHBOARD (All Users) ──────────────────────────
      {
        path: 'dashboard',
        loadComponent: () =>
          import('../dashboard/dashboard.component').then(m => m.DashboardComponent)
      },
      
      // ─── PROFILE (All Users) ────────────────────────────
      {
        path: 'profile',
        loadComponent: () =>
          import('../profile/my-profile.component').then(m => m.MyProfileComponent)
      },
      
      // ─── POS (All Users) ─────────────────────────────────
      {
        path: 'pos',
        loadComponent: () =>
          import('../pos/pos.component').then(m => m.PosComponent)
      },
      
      // ─── SALES (All Users) ──────────────────────────────
      {
        path: 'sales/new',
        loadComponent: () =>
          import('../pos/pos.component').then(m => m.PosComponent)
      },
      {
        path: 'sales',
        loadComponent: () =>
          import('../sales/list/sale-list.component').then(m => m.SaleListComponent)
      },
     
      
      // ─── SALE RETURNS (All Users) ───────────────────────
      {
        path: 'sale-returns/new',
        redirectTo: 'sale-returns',
        pathMatch: 'full'
      },
      {
        path: 'sale-returns',
        loadComponent: () =>
          import('../sales/return/sale-return-list.component').then(m => m.SaleReturnListComponent)
      },
      
      
      // ════════════════════════════════════════════════════════════
      //  💰 REFUND MODULE (Admin Only)
      // ════════════════════════════════════════════════════════════
      
      // ─── REFUND LIST (Admin Only) ────────────────────────
      {
        path: 'refunds',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('../sales/refund/refund-list.component').then(m => m.RefundListComponent)
      },
      
      // ─── REFUND DETAILS (Admin Only) ────────────────────
      {
        path: 'refunds/:id',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('../sales/refund/refund-detail.component').then(m => m.RefundDetailComponent)
      },
      
      // ─── REFUND SUMMARY (Admin Only) ────────────────────
      {
        path: 'refund-summary',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('../sales/refund/refund-summary.component').then(m => m.RefundSummaryComponent)
      },
      
      // ─── PURCHASE (Admin + Manager) ──────────────────────
      // ✅ সঠিক Order: নতুন → detail → list
      {
        path: 'purchase/new',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/form/purchase-form.component').then(m => m.PurchaseFormComponent)
      },
      {
        path: 'purchase/:id',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/detail/purchase-detail.component').then(m => m.PurchaseDetailComponent)
      },
      {
        path: 'purchase',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/list/purchase-list.component').then(m => m.PurchaseListComponent)
      },
      
      // ─── PURCHASE RETURN (Admin + Manager) ──────────────
      // ✅ সঠিক Order: নতুন → detail → list
      {
        path: 'purchase-return/new',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/return/purchase-return-form.component').then(m => m.PurchaseReturnFormComponent)
      },
      {
        path: 'purchase-return/:id',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/return/purchase-return-detail.component').then(m => m.PurchaseReturnDetailComponent)
      },
      {
        path: 'purchase-return',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/return/purchase-return-list.component').then(m => m.PurchaseReturnListComponent)
      },
      
      // ─── PAYMENT HISTORY ──────────────────────────────────
      // ✅ সঠিক Order: specific → all
      {
        path: 'payment-history/:purchaseId',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/payment-history.component').then(m => m.PaymentHistoryComponent)
      },
      {
        path: 'payment-history',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../purchase/payment-history.component').then(m => m.PaymentHistoryComponent)
      },
      
      // ─── PRODUCTS (Admin + Manager) ──────────────────────
      {
        path: 'products',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../product/list/product-list.component').then(m => m.ProductListComponent)
      },
      {
        path: 'products/new',
        redirectTo: 'products',
        pathMatch: 'full'
      },
    
      
      // ─── EXPENSES (Admin + Manager) ──────────────────────
      {
        path: 'expenses',
        canActivate: [managerGuard],
        loadComponent: () =>
          import('../expense/list/expense-list.component').then(m => m.ExpenseListComponent)
      },
   
      
      // ─── MASTER DATA (Admin + Manager) ───────────────────
      {
        path: 'master',
        canActivate: [managerGuard],
        children: [
          {
            path: 'categories',
            loadComponent: () =>
              import('../master/category/category.component').then(m => m.CategoryComponent)
          },
          {
            path: 'brands',
            loadComponent: () =>
              import('../master/brand/brand.component').then(m => m.BrandComponent)
          },
          {
            path: 'suppliers',
            loadComponent: () =>
              import('../master/supplier/supplier.component').then(m => m.SupplierComponent)
          },
         
          {
            path: 'customers',
            loadComponent: () =>
              import('../master/customer/customer.component').then(m => m.CustomerComponent)
          },
          {
            path: 'units',
            loadComponent: () =>
              import('../master/unit/unit.component').then(m => m.UnitComponent)
          }
         
        ]
      },
      
      // ─── REPORTS ──────────────────────────────────────────
      {
        path: 'reports',
        children: [
          {
            path: 'sales',
            canActivate: [roleGuard(['Admin', 'Manager', 'Cashier'])],
            loadComponent: () =>
              import('../reports/sales/sales-report.component').then(m => m.SalesReportComponent)
          },
          {
            path: 'purchase',
            canActivate: [managerGuard],
            loadComponent: () =>
              import('../reports/purchase/purchase-report.component').then(m => m.PurchaseReportComponent)
          },
          {
            path: 'stock',
            canActivate: [managerGuard],
            loadComponent: () =>
              import('../reports/stock/stock-report.component').then(m => m.StockReportComponent)
          },
          {
            path: 'profit-loss',
            canActivate: [managerGuard],
            loadComponent: () =>
              import('../reports/profit-loss/profit-loss.component').then(m => m.ProfitLossComponent)
          },
          {
            path: 'customer-due',
            canActivate: [roleGuard(['Admin', 'Manager', 'Cashier'])],
            loadComponent: () =>
              import('../reports/customer-due/customer-due-report.component').then(m => m.CustomerDueReportComponent)
          },
          {
            path: 'supplier-due',
            canActivate: [managerGuard],
            loadComponent: () =>
              import('../reports/supplier-due/supplier-due-report.component').then(m => m.SupplierDueReportComponent)
          },
           {
            path: 'activity',
            canActivate: [adminGuard],
            loadComponent: () =>
              import('../reports/activity/activity-report.component').then(m => m.ActivityReportComponent)
          },
          {
            path: 'comparison',
            canActivate: [adminGuard],
            loadComponent: () =>
              import('../reports/comparison/comparison-report.component').then(m => m.ComparisonReportComponent)
          },

        ]
      },
      
      // ─── ANALYTICS (Only Admin) ──────────────────────────
      {
        path: 'analytics',
        canActivate: [adminGuard],
        children: [
          {
            path: 'sales',
            loadComponent: () =>
              import('../reports/analytics/sales-analytics.component').then(m => m.SalesAnalyticsComponent)
          },
          {
            path: 'inventory',
            loadComponent: () =>
              import('../reports/analytics/inventory-analytics.component').then(m => m.InventoryAnalyticsComponent)
          },
          {
            path: 'kpi',
            loadComponent: () =>
              import('../reports/analytics/kpi-dashboard.component').then(m => m.KpiDashboardComponent)
          }
        ]
      },
      
      // ─── TARGETS (Admin + Manager) ──────────────────────
      //{
      //  path: 'reports/targets',
      //  canActivate: [managerGuard],
      //  loadComponent: () =>
      //    import('../reports/targets/target-management.component').then(m => m.TargetManagementComponent)
      //},
      
      // ─── ALERTS (Admin + Manager) ────────────────────────
      //{
      //  path: 'reports/alerts',
      //  canActivate: [managerGuard],
      //  loadComponent: () =>
      //    import('../reports/alerts/alert-system.component').then(m => m.AlertSystemComponent)
      //},
      
      // ─── USER MANAGEMENT (Only Admin) ────────────────────
      {
        path: 'users',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('../users/list/user-list.component').then(m => m.UserListComponent)
      },
     
      
      // ─── AUDIT LOG (Only Admin) ──────────────────────────
      {
        path: 'audit',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('../audit/audit-log.component').then(m => m.AuditLogComponent)
      },
      
      // ─── SETTINGS (Only Admin) ───────────────────────────
      {
        path: 'settings',
        canActivate: [adminGuard],
        loadComponent: () =>
          import('../dashboard/settings/settings.component').then(m => m.SettingsComponent)
      }
    ]
  },
  
  // ─── Auth Routes (Outside Layout) ──────────────────────
  {
    path: 'login',
    loadComponent: () =>
      import('../auth/login/login.component').then(m => m.LoginComponent)
  },

  {
    path: 'reset-password',
    loadComponent: () =>
      import('../users/reset-password-modal.component').then(m => m.ResetPasswordModalComponent)
  },
  
 
];