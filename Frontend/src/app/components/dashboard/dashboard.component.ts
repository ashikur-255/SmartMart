// src/app/components/dashboard/dashboard.component.ts

import { Component, OnInit, OnDestroy, AfterViewInit, ElementRef, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil, catchError, of, finalize, forkJoin, timeout } from 'rxjs';
import { Chart, registerables } from 'chart.js';

// ✅ Material Imports
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';

import { DashboardService } from '../../core/services/dashboard.service';
import { SaleReturnService } from '../../core/services/sale-expense.service';
import { AuthService } from '../../core/services/auth.service';
import { SaleDetailModalComponent } from '../sales/list/sale-detail-modal.component';
import { 
  DashboardStats, 
  RecentOrder, 
  TopProduct,
  SalesDataPoint,
  CategoryDataPoint,
  ActivityItem
} from '../../models/dashboard.model';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatDialogModule,
    MatTooltipModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('salesChart') salesChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('categoryChart') categoryChartRef!: ElementRef<HTMLCanvasElement>;

  // ─── Stats ──────────────────────────────────────────────────
  stats: DashboardStats = {
    totalProducts: 0,
    todaySales: 0,
    todayPurchases: 0,
    lowStockCount: 0,
    totalCustomers: 0,
    totalSuppliers: 0,
    totalOrders: 0
  };

  // ─── Data ──────────────────────────────────────────────────
  recentOrders: RecentOrder[] = [];
  topProducts: TopProduct[] = [];
  recentReturns: any[] = [];
  activities: ActivityItem[] = [];

  // ─── Metrics ──────────────────────────────────────────────
  todaySales = 0;
  todayOrders = 0;
  weeklySales = 0;
  monthlySales = 0;
  yearlySales = 0;
  salesGrowth = 0;
  orderGrowth = 0;
  returnCount = 0;
  returnAmount = 0;
  averageOrderValue = 0;

  // ─── Chart Data ───────────────────────────────────────────
  salesDataPoints: SalesDataPoint[] = [];
  categoryDataPoints: CategoryDataPoint[] = [];

  // ─── UI State ─────────────────────────────────────────────
  loading = true;
  hasError = false;
  errorMessage = '';
  fullName = 'User';
  roles: string[] = [];
  currentDate = new Date();
  selectedPeriod: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'weekly';
  isMobile = false;

  // ─── Chart Colors ─────────────────────────────────────────
  private readonly chartColors = [
    '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', 
    '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
    '#6366f1', '#84cc16', '#06b6d4', '#d946ef'
  ];

  // ─── Chart Instances ──────────────────────────────────────
  private salesChart: Chart | null = null;
  private categoryChart: Chart | null = null;
  private destroy$ = new Subject<void>();
  private chartInitialized = false;

  constructor(
    private dashboardService: DashboardService,
    private returnService: SaleReturnService,
    private authService: AuthService,
    private dialog: MatDialog,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUserData();
    this.loadAllData();
    this.checkScreenSize();
  }

  ngAfterViewInit(): void {
    // Charts will be initialized after data loads
  }

  @HostListener('window:smartmart-theme-change')
  onThemeChange(): void {
    if (!this.loading) {
      setTimeout(() => {
        this.initSalesChart();
        this.initCategoryChart();
      }, 50);
    }
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const tag = (event.target as HTMLElement)?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (!event.ctrlKey) return;

    const key = event.key.toLowerCase();
    if (event.shiftKey && key === 'r') {
      event.preventDefault();
      this.goToReports();
    } else if (!event.shiftKey && key === 'p' && this.canManageInventory) {
      event.preventDefault();
      this.goToNewPurchase();
    } else if (!event.shiftKey && key === 'n' && this.canManageInventory) {
      event.preventDefault();
      this.goToAddProduct();
    } else if (!event.shiftKey && key === 'r') {
      event.preventDefault();
      this.goToNewReturn();
    }
  }

  get canManageInventory(): boolean {
    return this.authService.hasAnyRole(['Admin', 'Manager']);
  }

  get isDarkMode(): boolean {
    return document.body.classList.contains('dark-mode');
  }

  @HostListener('window:resize')
  onResize(): void {
    this.checkScreenSize();
    if (this.salesChart) {
      this.salesChart.resize();
    }
    if (this.categoryChart) {
      this.categoryChart.resize();
    }
  }

  // ─── Load User Data ──────────────────────────────────────
  loadUserData(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.fullName = user.fullName || 'User';
      this.roles = user.roles || [];
    }
  }

  // ─── Load All Data ──────────────────────────────────────
  loadAllData(): void {
    this.loading = true;
    this.hasError = false;
    this.errorMessage = '';

    console.log('🔄 Loading dashboard data...');

    forkJoin({
      stats: this.dashboardService.getStats().pipe(
        timeout(30000),
        catchError(err => {
          console.error('❌ Stats API error:', err);
          this.hasError = true;
          this.errorMessage = 'Failed to load statistics';
          return of(null);
        })
      ),
      orders: this.dashboardService.getRecentOrders(10).pipe(
        timeout(30000),
        catchError(err => {
          console.error('❌ Orders API error:', err);
          return of(null);
        })
      ),
      products: this.dashboardService.getTopProducts(6).pipe(
        timeout(30000),
        catchError(err => {
          console.error('❌ Products API error:', err);
          return of(null);
        })
      ),
      returns: this.returnService.getAll().pipe(
        timeout(30000),
        catchError(err => {
          console.error('❌ Returns API error:', err);
          return of(null);
        })
      )
    })
    .pipe(
      takeUntil(this.destroy$),
      finalize(() => {
        this.loading = false;
        console.log('✅ Dashboard load complete');
        setTimeout(() => this.initializeCharts(), 300);
      })
    )
    .subscribe({
      next: (results) => {
        // ─── Stats ─────────────────────────────────────────────
        if (results.stats?.success && results.stats.data) {
          this.stats = results.stats.data;
          this.calculateMetrics(results.stats.data);
          console.log('📊 Stats loaded:', this.stats);
        } else {
          console.warn('⚠️ No stats data');
        }

        // ─── Orders ─────────────────────────────────────────────
if (results.orders?.success && results.orders.data) {
    this.recentOrders = results.orders.data.map((order: any) => ({
        ...order,
        // ✅ Use saleDate or createdAt
        createdAt: order.createdAt || order.saleDate || order.SaleDate || new Date().toISOString()
    }));
    console.log('📦 Orders loaded:', this.recentOrders.length);
    console.log('📋 First Order:', this.recentOrders[0]);
    
    // Check if any order is from today
    const today = new Date().toDateString();
    const todayOrders = this.recentOrders.filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate.toDateString() === today;
    });
    console.log('📊 Today Orders:', todayOrders.length);
    
    // Calculate today orders
    this.todayOrders = todayOrders.length;
    
    // Calculate weekly sales
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    this.weeklySales = this.recentOrders
        .filter(o => new Date(o.createdAt) >= weekAgo)
        .reduce((sum, o) => sum + (o.amount || 0), 0);
    
    console.log('📊 Today Orders:', this.todayOrders);
    console.log('📊 Weekly Sales:', this.weeklySales);
} else {
    console.warn('⚠️ No orders data');
    this.recentOrders = [];
    this.todayOrders = 0;
    this.weeklySales = 0;
}

        // ─── Products ──────────────────────────────────────────
        if (results.products?.success && results.products.data) {
          this.topProducts = results.products.data;
          console.log('📦 Products loaded:', this.topProducts.length);
        } else {
          console.warn('⚠️ No products data');
          this.topProducts = [];
        }

        // ─── Returns ────────────────────────────────────────────
        if (results.returns?.success && results.returns.data) {
          this.recentReturns = results.returns.data.slice(0, 5);
          this.returnCount = results.returns.data.length;
          this.returnAmount = results.returns.data.reduce((sum, r) => sum + (r.totalReturnAmount || 0), 0);
          console.log('📦 Returns loaded:', this.returnCount);
        } else {
          console.warn('⚠️ No returns data');
          this.recentReturns = [];
          this.returnCount = 0;
          this.returnAmount = 0;
        }

        // ─── Generate Data for Charts ──────────────────────────
        this.generateSalesData();
        this.generateCategoryData();
        this.generateActivities();
      },
      error: (err) => {
        console.error('❌ Dashboard error:', err);
        this.hasError = true;
        this.errorMessage = 'Failed to load dashboard data';
        this.loading = false;
      }
    });
  }

  // ─── Calculate Metrics ──────────────────────────────────
  calculateMetrics(stats: DashboardStats): void {
    this.todaySales = stats.todaySales || 0;
    this.monthlySales = stats.totalOrders * 1500 || 0;
    this.yearlySales = this.monthlySales * 12 || 0;
    this.averageOrderValue = stats.totalOrders > 0 
      ? Math.round(stats.todaySales / stats.totalOrders) 
      : 0;
    
    this.salesGrowth = 0;
    this.orderGrowth = 0;
  }

  // ─── Generate Sales Data ────────────────────────────────
  generateSalesData(): void {
    const labels: string[] = [];
    const salesData: number[] = [];
    const orderData: number[] = [];

    console.log('📊 Generating sales data with', this.recentOrders.length, 'orders');

    if (this.recentOrders.length === 0) {
      // No orders - show empty chart
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (let i = 0; i < 7; i++) {
        labels.push(days[i]);
        salesData.push(0);
        orderData.push(0);
      }
      this.salesDataPoints = labels.map((label, index) => ({
        label,
        sales: 0,
        orders: 0
      }));
      console.log('📊 No orders, showing empty chart');
      return;
    }

    if (this.selectedPeriod === 'daily') {
      // Daily - 8 hours
      for (let i = 0; i < 8; i++) {
        const hour = i * 3;
        labels.push(`${hour}:00`);
        const hourOrders = this.recentOrders.filter(o => {
          const date = new Date(o.createdAt);
          return date.getHours() >= hour && date.getHours() < hour + 3;
        });
        salesData.push(hourOrders.reduce((sum, o) => sum + (o.amount || 0), 0));
        orderData.push(hourOrders.length);
      }
    } else if (this.selectedPeriod === 'weekly') {
      // Weekly - 7 days
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        labels.push(days[date.getDay()]);
        
        const dayOrders = this.recentOrders.filter(o => {
          const orderDate = new Date(o.createdAt);
          return orderDate.toDateString() === date.toDateString();
        });
        salesData.push(dayOrders.reduce((sum, o) => sum + (o.amount || 0), 0));
        orderData.push(dayOrders.length);
      }
    } else if (this.selectedPeriod === 'monthly') {
      // Monthly - 4 weeks
      for (let i = 3; i >= 0; i--) {
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - (i * 7 + 7));
        const weekEnd = new Date();
        weekEnd.setDate(weekEnd.getDate() - (i * 7));
        labels.push(`Week ${4 - i}`);
        
        const weekOrders = this.recentOrders.filter(o => {
          const orderDate = new Date(o.createdAt);
          return orderDate >= weekStart && orderDate < weekEnd;
        });
        salesData.push(weekOrders.reduce((sum, o) => sum + (o.amount || 0), 0));
        orderData.push(weekOrders.length);
      }
    } else {
      // Yearly - 12 months
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const currentMonth = new Date().getMonth();
      for (let i = 11; i >= 0; i--) {
        const monthIndex = (currentMonth - i + 12) % 12;
        labels.push(months[monthIndex]);
        
        const monthOrders = this.recentOrders.filter(o => {
          const orderDate = new Date(o.createdAt);
          return orderDate.getMonth() === monthIndex;
        });
        salesData.push(monthOrders.reduce((sum, o) => sum + (o.amount || 0), 0));
        orderData.push(monthOrders.length);
      }
    }

    this.salesDataPoints = labels.map((label, index) => ({
      label,
      sales: salesData[index] || 0,
      orders: orderData[index] || 0
    }));

    console.log('📊 Sales Data Points:', this.salesDataPoints);
  }

  // ─── Generate Category Data ─────────────────────────────
  generateCategoryData(): void {
    const categoryMap = new Map<string, number>();
    
    this.topProducts.forEach(product => {
      const category = product.category || 'Other';
      const value = categoryMap.get(category) || 0;
      categoryMap.set(category, value + (product.sales || 0));
    });

    console.log('📊 Category Map:', categoryMap);

    const labels = Array.from(categoryMap.keys());
    const values = Array.from(categoryMap.values());
    
    const sorted = labels.map((label, index) => ({
      label,
      value: values[index]
    })).sort((a, b) => b.value - a.value);

    this.categoryDataPoints = sorted.map((item, index) => ({
      label: item.label,
      value: item.value,
      color: this.chartColors[index % this.chartColors.length]
    }));

    if (this.categoryDataPoints.length === 0) {
      this.categoryDataPoints = [
        { label: 'No Data', value: 1, color: '#e2e8f0' }
      ];
    }
    
    console.log('📊 Category Data Points:', this.categoryDataPoints);
  }

  // ─── Generate Activities ────────────────────────────────
  generateActivities(): void {
    const activities: ActivityItem[] = [];

    // Orders
    this.recentOrders.slice(0, 3).forEach((order, index) => {
      const orderDate = new Date(order.createdAt);
      activities.push({
        id: `order-${index}`,
        type: 'order',
        icon: 'receipt',
        iconColor: '#3b82f6',
        title: `New Order ${order.orderNo}`,
        description: `Amount: ৳${(order.amount || 0).toLocaleString()}`,
        time: this.getTimeAgo(orderDate),
        timeValue: orderDate.getTime(),
        route: `/sales/${order.id}`
      });
    });

    // Products
    this.topProducts.slice(0, 2).forEach((product, index) => {
      activities.push({
        id: `product-${index}`,
        type: 'product',
        icon: 'inventory_2',
        iconColor: '#22c55e',
        title: `Popular: ${product.name || 'Product'}`,
        description: `${product.sales || 0} units sold`,
        time: 'Popular',
        timeValue: Date.now() - (index * 3600000),
        route: '/products'
      });
    });

    // Returns
    this.recentReturns.slice(0, 2).forEach((ret, index) => {
      const returnDate = new Date(ret.createdAt || ret.returnDate || Date.now());
      activities.push({
        id: `return-${index}`,
        type: 'return',
        icon: 'assignment_return',
        iconColor: '#f59e0b',
        title: `Return ${ret.returnNumber || 'RET-' + (1000 + index)}`,
        description: `Amount: ৳${(ret.totalReturnAmount || 0).toLocaleString()}`,
        time: this.getTimeAgo(returnDate),
        timeValue: returnDate.getTime(),
        route: `/sale-returns/${ret.saleReturnId || ret.returnId || ret.id}`
      });
    });

    this.activities = activities
      .sort((a, b) => b.timeValue - a.timeValue)
      .slice(0, 10);
    
    console.log('📊 Activities generated:', this.activities.length);
  }

  // ─── Initialize Charts ──────────────────────────────────
  initializeCharts(): void {
    if (this.chartInitialized) return;
    this.chartInitialized = true;
    
    setTimeout(() => {
      this.initSalesChart();
      this.initCategoryChart();
    }, 100);
  }

  initSalesChart(): void {
    if (!this.salesChartRef || this.salesDataPoints.length === 0) return;

    const ctx = this.salesChartRef.nativeElement.getContext('2d');
    if (!ctx) return;
    
    if (this.salesChart) {
      this.salesChart.destroy();
    }

    const labels = this.salesDataPoints.map(d => d.label);
    const salesData = this.salesDataPoints.map(d => d.sales);
    const orderData = this.salesDataPoints.map(d => d.orders);

    this.salesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Sales (৳)',
            data: salesData,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#3b82f6',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            yAxisID: 'y'
          },
          {
            label: 'Orders',
            data: orderData,
            borderColor: '#8b5cf6',
            backgroundColor: 'rgba(139, 92, 246, 0.1)',
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#8b5cf6',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: 'index'
        },
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              usePointStyle: true,
              padding: 20,
              color: this.isDarkMode ? '#cbd5e1' : '#475569',
              font: { size: 12, weight: 'bold' }
            }
          },
          tooltip: {
            backgroundColor: this.isDarkMode ? 'rgba(30,41,59,0.96)' : 'rgba(255,255,255,0.95)',
            titleColor: this.isDarkMode ? '#f8fafc' : '#0f172a',
            bodyColor: this.isDarkMode ? '#cbd5e1' : '#475569',
            borderColor: this.isDarkMode ? '#334155' : '#e2e8f0',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || '';
                let value = context.parsed.y;
                if (context.dataset.label?.includes('Sales')) {
                  return label + ': ৳' + value.toLocaleString();
                }
                return label + ': ' + value;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            position: 'left',
            grid: { color: this.isDarkMode ? 'rgba(148,163,184,0.12)' : 'rgba(0,0,0,0.05)' },
            ticks: {
              font: { size: 11 },
              color: this.isDarkMode ? '#94a3b8' : '#64748b',
              callback: function(value: any) {
                return '৳' + value.toLocaleString();
              }
            }
          },
          y1: {
            beginAtZero: true,
            position: 'right',
            grid: { display: false },
            ticks: {
              font: { size: 11 },
              color: this.isDarkMode ? '#94a3b8' : '#64748b'
            }
          },
          x: {
            grid: { display: false },
            ticks: {
              font: { size: 11 },
              color: this.isDarkMode ? '#94a3b8' : '#64748b'
            }
          }
        }
      }
    });
  }

  initCategoryChart(): void {
    if (!this.categoryChartRef || this.categoryDataPoints.length === 0) return;

    const ctx = this.categoryChartRef.nativeElement.getContext('2d');
    if (!ctx) return;
    
    if (this.categoryChart) {
      this.categoryChart.destroy();
    }

    const labels = this.categoryDataPoints.map(d => d.label);
    const data = this.categoryDataPoints.map(d => d.value);
    const colors = this.categoryDataPoints.map(d => d.color);

    this.categoryChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors,
          borderColor: this.isDarkMode ? '#1e293b' : '#ffffff',
          borderWidth: 3,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 16,
              font: { size: 12, weight: 'bold' },
              color: this.isDarkMode ? '#cbd5e1' : '#475569'
            }
          },
          tooltip: {
            backgroundColor: this.isDarkMode ? 'rgba(30,41,59,0.96)' : 'rgba(255,255,255,0.95)',
            titleColor: this.isDarkMode ? '#f8fafc' : '#0f172a',
            bodyColor: this.isDarkMode ? '#cbd5e1' : '#475569',
            borderColor: this.isDarkMode ? '#334155' : '#e2e8f0',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function(context: any) {
                let total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
                let percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : '0';
                return context.label + ': ' + percentage + '%';
              }
            }
          }
        }
      }
    });
  }

  // ─── Period Change ──────────────────────────────────────
  changePeriod(period: 'daily' | 'weekly' | 'monthly' | 'yearly'): void {
    this.selectedPeriod = period;
    this.generateSalesData();
    setTimeout(() => this.initSalesChart(), 100);
  }

  // ─── Helper Methods ──────────────────────────────────────
  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }
  
/**
 * Calculate product percentage for progress bar
 */
getProductPercentage(index: number): number {
  if (!this.topProducts || this.topProducts.length === 0) return 0;
  
  const maxSales = Math.max(...this.topProducts.map(p => p.sales || 0));
  if (maxSales === 0) return 0;
  
  const product = this.topProducts[index];
  if (!product) return 0;
  
  const percentage = (product.sales / maxSales) * 100;
  return Math.max(percentage, 5);
}

  getInitials(name: string): string {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  }

  getStatusClass(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Paid': 'status-paid',
      'Completed': 'status-completed',
      'Pending': 'status-pending',
      'Processing': 'status-processing',
      'Approved': 'status-approved',
      'Rejected': 'status-rejected',
      'Cancelled': 'status-cancelled',
      'Unknown': 'status-pending'
    };
    return statusMap[status] || 'status-pending';
  }

  getStatusIcon(status: string): string {
    const statusMap: { [key: string]: string } = {
      'Paid': 'check_circle',
      'Completed': 'check_circle',
      'Pending': 'schedule',
      'Processing': 'pending',
      'Approved': 'verified',
      'Rejected': 'cancel',
      'Cancelled': 'cancel',
      'Unknown': 'help'
    };
    return statusMap[status] || 'pending';
  }

  getTimeAgo(date: Date): string {
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    if (diff < 604800) return Math.floor(diff / 86400) + 'd ago';
    return date.toLocaleDateString();
  }

  checkScreenSize(): void {
    this.isMobile = window.innerWidth < 768;
  }

  getRoleDisplay(): string {
    return this.roles.join(', ') || 'User';
  }

  // ─── Navigation ──────────────────────────────────────────
  goToSales(): void { this.router.navigate(['/sales']); }
  goToProducts(): void {
    this.router.navigate([this.canManageInventory ? '/products' : '/pos']);
  }
  goToAddProduct(): void {
    if (this.canManageInventory) {
      this.router.navigate(['/products'], { queryParams: { open: 'new' } });
    } else {
      this.router.navigate(['/pos']);
    }
  }
  goToLowStock(): void {
    this.router.navigate([this.canManageInventory ? '/reports/stock' : '/pos']);
  }
  goToPos(): void { this.router.navigate(['/pos']); }
  goToNewPurchase(): void {
    this.router.navigate([this.canManageInventory ? '/purchase/new' : '/pos']);
  }
  goToReturns(): void { this.router.navigate(['/sale-returns']); }
  goToCustomers(): void {
    this.router.navigate([this.canManageInventory ? '/master/customers' : '/pos']);
  }
  goToReports(): void { this.router.navigate(['/reports/sales']); }
  goToProfile(): void { this.router.navigate(['/profile']); }
  goToSuppliers(): void {
    this.router.navigate([this.canManageInventory ? '/master/suppliers' : '/pos']);
  }
  goToNewReturn(): void {
    this.router.navigate(['/sale-returns'], { queryParams: { open: 'new' } });
  }

  goToOrderDetail(order: any): void {
    const saleId = order?.saleId || order?.id;
    if (saleId) {
      this.dialog.open(SaleDetailModalComponent, {
        width: '680px',
        maxWidth: '95vw',
        data: { saleId, invoiceNo: order?.orderNo }
      });
    } else {
      this.goToSales();
    }
  }

  goToReturnDetail(returnId: number): void {
    if (returnId && this.authService.isAdmin()) {
      this.router.navigate(['/refunds', returnId]);
    } else {
      this.router.navigate(['/sale-returns']);
    }
  }

  logout(): void {
    this.authService.logout();
  }

  // ─── Refresh ─────────────────────────────────────────────
  refresh(): void {
    this.chartInitialized = false;
    this.loadAllData();
  }

  // ─── Navigate To ─────────────────────────────────────────
  navigateTo(route: string): void {
    if (route) {
      this.router.navigate([route]);
    }
  }

  // ─── Lifecycle ──────────────────────────────────────────
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    
    if (this.salesChart) {
      this.salesChart.destroy();
      this.salesChart = null;
    }
    if (this.categoryChart) {
      this.categoryChart.destroy();
      this.categoryChart = null;
    }
  }
}