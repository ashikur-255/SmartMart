// src/app/core/services/report.service.ts

import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ApiResponse } from '../../models/auth.model';

// ═══════════════════════════════════════════════════════════════
//  ✅ ALL DTOs
// ═══════════════════════════════════════════════════════════════

// ─── Sales Report DTOs ──────────────────────────────────────
export interface SalesSummaryDto {
  date?: string;
  label: string;
  totalInvoices: number;
  subTotal?: number;
  discount?: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  invoices?: any[];
  totalSales?: number;
  totalDiscount?: number;
  netSales?: number;
  totalPaid?: number;
  totalDue?: number;
  grossProfit?: number;
}

export interface DailySalesReportDto {
  date: string;
  totalInvoices: number;
  totalSales: number;
  totalDiscount: number;
  netSales: number;
  totalPaid: number;
  totalDue: number;
  grossProfit: number;
  hourlySales: { hourLabel: string; invoices: number; amount: number }[];
  topProducts: { productName: string; qty: number; amount: number }[];
  invoices?: any[];
}

export interface HourlySalesDto {
  hour: number;
  hourLabel: string;
  invoices: number;
  amount: number;
}

export interface MonthlySalesReportDto {
  month: number;
  year: number;
  monthName: string;
  totalSales: number;
  totalProfit: number;
  totalOrders: number;
  totalPaid?: number;      // ✅ যোগ করুন
  totalDue?: number;       // ✅ যোগ করুন
  dailySales: SalesSummaryDto[];
  invoices?: any[];
}
export interface YearlySalesReportDto {
  year: number;
  totalSales: number;
  totalProfit: number;
  totalOrders: number;
  totalPaid?: number;
  totalDue?: number;
  monthlySales: MonthlySummaryDto[];
  invoices?: any[];
}

export interface MonthlySummaryDto {
  month: number;
  monthName: string;
  totalSales: number;
  totalProfit: number;
  totalOrders: number;
  paidAmount?: number;
  dueAmount?: number;
}

export interface ProductSalesReportDto {
  productId: number;
  productName: string;
  categoryName: string;
  uomName: string;
  totalQty: number;
  totalSales: number;
  totalCOGS: number;
  grossProfit: number;
  profitMargin: number;
}

export interface PaymentMethodReportDto {
  paymentMethod: number;
  paymentMethodName: string;
  totalTransactions: number;
  totalAmount: number;
  percentage: number;
}

// ─── Purchase Report DTOs ──────────────────────────────────
export interface PurchaseReportDto {
  fromDate: string;
  toDate: string;
  totalPurchases: number;
  totalAmount: number;
  totalPaid: number;
  totalDue: number;
  totalSuppliers: number;
  averagePurchaseAmount: number;
  supplierSummary: SupplierPurchaseSummaryDto[];
  items: PurchaseDetailReportDto[];
}

export interface SupplierPurchaseSummaryDto {
  supplierId: number;
  supplierName: string;
  phone?: string;
  email?: string;
  totalPurchases: number;
  totalAmount: number;
  totalPaid: number;
  totalDue: number;
  percentage: number;
}

export interface PurchaseDetailReportDto {
  purchaseId: number;
  purchaseNo: string;
  purchaseDate: string;
  supplierId: number;
  supplierName: string;
  supplierPhone?: string;
  supplierEmail?: string;
  supplierAddress?: string;
  subTotal: number;
  discountAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  status: string;
  notes?: string;
  paymentMethod?: string;
  paymentDate?: string;
  transactionRef?: string;
  items: PurchaseItemDetailDto[];
}

export interface PurchaseItemDetailDto {
  productId: number;
  productName: string;
  productCode?: string;
  categoryName?: string;
  brandName?: string;
  uomName?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

// ─── Supplier Due Report ────────────────────────────────────
export interface SupplierDueReportDto {
  supplierId: number;
  supplierName: string;
  phone?: string;
  email?: string;
  address?: string;
  openingDue: number;
  totalPurchase: number;
  totalPaid: number;
  currentDue: number;
}

// ─── Customer Due Report ────────────────────────────────────
export interface CustomerDueReportDto {
  customerId: number;
  customerName: string;
  phone?: string;
  email?: string;
  customerCode?: string;
  openingDue: number;
  totalSale: number;
  totalPaid: number;
  discount?: number;
  currentDue: number;
  lastTransactionDate?: Date;
  creditLimit?: number;
  dueDays?: number;
}

// ─── Stock Report ───────────────────────────────────────────
export interface StockReportDto {
  productId: number;
  productName: string;
  categoryName: string;
  brandName: string;
  uomShortName: string;
  barcode?: string;
  costPrice: number;
  sellingPrice: number;
  currentStock: number;
  reorderLevel: number;
  stockValue: number;
  isLowStock: boolean;
  lastStockEntryDate?: string;
  lastStockEntryBy?: string;
  totalStockEntries?: number;
  totalStockOut?: number;
  damagedStock?: number;
  stockTurnover?: number;
  stockHistory?: StockEntryHistoryDto[];
}

export interface StockEntryHistoryDto {
  entryDate: string;
  entryType: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  performedBy?: string;
  referenceNo?: string;
  note?: string;
}

// ─── Expense Report ─────────────────────────────────────────
export interface ExpenseReportDto {
  fromDate: string;
  toDate: string;
  totalExpense: number;
  byCategory: ExpenseCategorySummaryDto[];
  items: ExpenseItemDto[];
}

export interface ExpenseItemDto {
  expenseNo: string;
  categoryName: string;
  title: string;
  amount: number;
  expenseDate: string;
  paymentMethod: string;
}

// ─── Profit & Loss ──────────────────────────────────────────
export interface ProfitLossReportDto {
  fromDate: string;
  toDate: string;
  grossSales: number;
  salesDiscount: number;
  salesReturn: number;
  netSales: number;
  costOfGoodsSold: number;
  grossProfit: number;
  totalExpenses: number;
  expenseBreakdown: ExpenseCategorySummaryDto[];
  netProfit: number;
  profitMargin: number;
}

export interface ExpenseCategorySummaryDto {
  categoryName: string;
  amount: number;
  percentage: number;
}

// ─── Activity Report ────────────────────────────────────────
export interface ActivityTimelineDto {
  auditLogId: number;
  entityType: string;
  entityTypeName: string;
  entityId: number;
  action: string;
  actionName: string;
  performedBy: string;
  changedFields: string;
  additionalInfo: string;
  createdAt: string;
  timeAgo: string;
}

export interface EntityCountDto {
  total: number;
  created: number;
  updated: number;
  deleted: number;
  today: number;
  thisWeek: number;
  thisMonth: number;
  lastActivity?: string;
  timeline: ActivityTimelineDto[];
}

export interface ActivitySummaryDto {
  totalActivities: number;
  totalCreated: number;
  totalUpdated: number;
  totalDeleted: number;
  byEntity: { [key: string]: number };
  byAction: { [key: string]: number };
  byUser: { [key: string]: number };
}

export interface ActivitySummaryReportDto {
  reportDate: string;
  fromDate?: string;
  toDate?: string;
  products: EntityCountDto;
  suppliers: EntityCountDto;
  customers: EntityCountDto;
  sales: EntityCountDto;
  purchases: EntityCountDto;
  expenses: EntityCountDto;
  payments: EntityCountDto;
  returns: EntityCountDto;
  stockAdjustments: EntityCountDto;
  users: EntityCountDto;
  recentActivities: ActivityTimelineDto[];
  todayActivities: ActivityTimelineDto[];
  weekActivities: ActivityTimelineDto[];
  monthActivities: ActivityTimelineDto[];
  summary: ActivitySummaryDto;
}

export interface EntityActivityReportDto {
  entityType: string;
  entityTypeName: string;
  fromDate?: string;
  toDate?: string;
  totalActivities: number;
  created: number;
  updated: number;
  deleted: number;
  activities: ActivityTimelineDto[];
  activityByDay: { [key: string]: number };
  activityByUser: { [key: string]: number };
}

// ─── Sales Analytics ────────────────────────────────────────
export interface SalesAnalyticsDto {
  date: string;
  todaySales: number;
  yesterdaySales: number;
  weekSales: number;
  monthSales: number;
  yearSales: number;
  dayGrowthPercent: number;
  weekGrowthPercent: number;
  monthGrowthPercent: number;
  todayOrders: number;
  weekOrders: number;
  monthOrders: number;
  averageOrderValue: number;
  averageOrderValueGrowth: number;
  salesTrend: SalesTrendDto[];
  topProducts: TopProductDto[];
  peakHours: PeakHourDto[];
  salesByCategory: { [key: string]: number };
  forecast: SalesForecastDto;
  updatedAt?: string;
}

export interface SalesTrendDto {
  date: string;
  sales: number;
  orders: number;
  growthPercent: number;
}

export interface TopProductDto {
  productId: number;
  productName: string;
  quantity: number;
  revenue: number;
  profit: number;
  profitMargin: number;
  rank: number;
}

export interface PeakHourDto {
  hour: number;
  hourLabel: string;
  orders: number;
  amount: number;
  percentage: number;
}

export interface SalesForecastDto {
  forecastDate: string;
  predictedSales: number;
  lowerBound: number;
  upperBound: number;
  confidenceLevel: number;
  details: ForecastDetailDto[];
  suggestions: ForecastSuggestionDto[];
}

export interface ForecastDetailDto {
  period: string;
  predictedSales: number;
  actualSales: number;
  variance: number;
  variancePercent: number;
}

export interface ForecastSuggestionDto {
  type: string;
  message: string;
  priority: string;
  action: string;
}

// ─── Inventory Analytics ────────────────────────────────────
export interface InventoryAnalyticsDto {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  outOfStockProducts: number;
  lowStockProducts: number;
  overstockProducts: number;
  optimalStockProducts: number;
  totalStockValue: number;
  averageStockValue: number;
  totalCostPrice: number;
  totalSellingPrice: number;
  potentialRevenue: number;
  potentialProfit: number;
  profitMargin: number;
  stockTurnoverRate: number;
  averageDaysInStock: number;
  fastestMovingProducts: number;
  slowestMovingProducts: number;
  products: StockStatusDto[];
  alerts: StockAlertDto[];
  stockByCategory: { [key: string]: number };
  valueByCategory: { [key: string]: number };
  topMovements: TopProductMovementDto;
  updatedAt?: string;
}

export interface StockStatusDto {
  productId: number;
  productName: string;
  categoryName: string;
  brandName: string;
  uom: string;
  barcode: string;
  currentStock: number;
  reorderLevel: number;
  safetyStock: number;
  maxStock: number;
  quantityToOrder: number;
  daysInStock: number;
  costPrice: number;
  sellingPrice: number;
  stockValue: number;
  potentialProfit: number;
  status: string;
  statusColor: string;
  lastRestockDate?: string;
  nextRestockDate?: string;
  expiryDate?: string;
  isExpiring: boolean;
  monthlySales: number;
  monthlySalesQty: number;
  dailySales: number;
  dailySalesQty: number;
  daysUntilOutOfStock: number;
}

export interface StockAlertDto {
  productId: number;
  productName: string;
  alertType: string;
  message: string;
  severity: string;
  createdAt: string;
  isRead: boolean;
  actionLink: string;
}

export interface TopProductMovementDto {
  fastestMoving: StockStatusDto[];
  slowestMoving: StockStatusDto[];
  mostProfitable: StockStatusDto[];
  leastProfitable: StockStatusDto[];
}

// ─── KPI Dashboard ──────────────────────────────────────────
export interface KpiDashboardDto {
  todaySales: number;
  todayTarget: number;
  todayAchievementPercent: number;
  todayStatus: string;
  monthSales: number;
  monthTarget: number;
  monthAchievementPercent: number;
  monthStatus: string;
  yearSales: number;
  yearTarget: number;
  yearAchievementPercent: number;
  yearStatus: string;
  todayCustomers: number;
  totalCustomers: number;
  customerGrowthRate: number;
  newCustomersThisMonth: number;
  repeatCustomers: number;
  repeatCustomerRate: number;
  grossProfit: number;
  grossProfitMargin: number;
  netProfit: number;
  netProfitMargin: number;
  operatingExpense: number;
  operatingExpenseRatio: number;
  averageOrderValue: number;
  averageOrderValueGrowth: number;
  orderFulfillmentRate: number;
  orderAccuracyRate: number;
  returnRate: number;
  customerSatisfactionScore: number;
  averageResponseTime: number;
  stockTurnoverRate: number;
  daysOfInventory: number;
  inventoryValue: number;
  outOfStockItems: number;
  lowStockItems: number;
  totalEmployees: number;
  salesPerEmployee: number;
  profitPerEmployee: number;
  salesTrend: KpiTrendDto[];
  customerTrend: KpiTrendDto[];
  profitTrend: KpiTrendDto[];
  statusIndicators: KpiStatusDto[];
  alerts: KpiAlertDto[];
  updatedAt?: string;
}

export interface KpiTrendDto {
  period: string;
  value: number;
  growthPercent: number;
  status: string;
}

export interface KpiStatusDto {
  name: string;
  icon: string;
  currentValue: number;
  targetValue: number;
  achievementPercent: number;
  status: string;
  color: string;
}

export interface KpiAlertDto {
  type: string;
  message: string;
  severity: string;
  timestamp: string;
  actionLink: string;
}

// ─── Target Management ──────────────────────────────────────
export interface TargetDto {
  targetId: number;
  targetName: string;
  description: string;
  targetValue: number;
  achievedValue: number;
  achievementPercent: number;
  targetDate: string;
  createdAt: string;
  updatedAt?: string;
  period: string;
  category: string;
  status: string;
  priority: string;
  assigneeId?: number;
  assigneeName: string;
  progress: TargetProgressDto[];
  comments: TargetCommentDto[];
}

export interface TargetProgressDto {
  date: string;
  value: number;
  percent: number;
  note: string;
}

export interface TargetCommentDto {
  commentId: number;
  userName: string;
  comment: string;
  createdAt: string;
}

export interface CreateTargetDto {
  targetName: string;
  description: string;
  targetValue: number;
  targetDate: string;
  period: string;
  category: string;
  priority: string;
  assigneeId?: number;
}

export interface UpdateTargetProgressDto {
  targetId: number;
  achievedValue: number;
  note: string;
}

// ─── Comparison Report ──────────────────────────────────────
export interface ComparisonReportDto {
  comparisonType: string;
  period1Label: string;
  period2Label: string;
  period1Value: number;
  period2Value: number;
  difference: number;
  growthPercent: number;
  isPositive: boolean;
  trend: string;
  details: ComparisonDetailDto[];
  summaries: ComparisonSummaryDto[];
}

export interface ComparisonDetailDto {
  itemName: string;
  period1Value: number;
  period2Value: number;
  difference: number;
  growthPercent: number;
  isPositive: boolean;
}

export interface ComparisonSummaryDto {
  metric: string;
  period1Value: number;
  period2Value: number;
  growthPercent: number;
  status: string;
  icon: string;
}

// ─── Alert System ───────────────────────────────────────────
export interface AlertDto {
  alertId: number;
  alertType: string;
  alertMessage: string;
  severity: string;
  status: string;
  createdAt: string;
  resolvedAt?: string;
  relatedEntity: string;
  entityId: number;
  actionLink: string;
  actionText: string;
  assignedTo?: number;
  assignedToName: string;
  notes: string;
}

export interface AlertSummaryDto {
  totalAlerts: number;
  newAlerts: number;
  readAlerts: number;
  resolvedAlerts: number;
  criticalAlerts: number;
  highAlerts: number;
  mediumAlerts: number;
  lowAlerts: number;
  recentAlerts: AlertDto[];
}

export interface CreateAlertDto {
  alertType: string;
  alertMessage: string;
  severity: string;
  relatedEntity: string;
  entityId: number;
  actionLink: string;
  actionText: string;
  assignedTo?: number;
  notes: string;
}

export interface UpdateAlertStatusDto {
  alertId: number;
  status: string;
  notes: string;
}

// ─── Export ──────────────────────────────────────────────────
export interface ExportRequestDto {
  reportType: string;
  format: string;
  fromDate: string;
  toDate: string;
  customerId?: number;
  productId?: number;
  employeeId?: number;
  email: string;
  schedule: boolean;
  scheduleType: string;
  time: string;
  columns: string[];
  filters: { [key: string]: string };
}

export interface ExportResponseDto {
  fileName: string;
  filePath: string;
  fileSize: string;
  downloadUrl: string;
  generatedAt: string;
  success: boolean;
  message: string;
}

export interface ScheduledReportDto {
  scheduleId: number;
  reportType: string;
  format: string;
  scheduleType: string;
  time: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  lastRunAt?: string;
  nextRunAt?: string;
  recipients: string[];
  filters: { [key: string]: string };
}

// ─── Dashboard ──────────────────────────────────────────────
export interface DashboardDto {
  todaySales: number;
  todayProfit: number;
  todayInvoices: number;
  todayExpense: number;
  monthSales: number;
  monthProfit: number;
  monthInvoices: number;
  monthExpense: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalSupplierDue: number;
  totalCustomerDue: number;
  last7DaysSales: SalesSummaryDto[];
  topProducts: SaleItemSummaryDto[];
}

export interface SaleItemSummaryDto {
  productId: number;
  productName: string;
  qty: number;
  amount: number;
}

// ═══════════════════════════════════════════════════════════════
//  📋 REPORT SERVICE
// ═══════════════════════════════════════════════════════════════

@Injectable({ providedIn: 'root' })
export class ReportService {

  constructor(private api: ApiService) {}

  // ════════════════════════════════════════════════════════
  //  📊 DASHBOARD
  // ════════════════════════════════════════════════════════
  getDashboard(): Observable<ApiResponse<DashboardDto>> {
    return this.api.get<ApiResponse<DashboardDto>>('report/dashboard');
  }

  // ════════════════════════════════════════════════════════
  //  📈 SALES REPORTS
  // ════════════════════════════════════════════════════════
  getDailySales(date: string): Observable<ApiResponse<DailySalesReportDto>> {
    return this.api.get<ApiResponse<DailySalesReportDto>>(`report/sales/daily`, { date });
  }

  getMonthlySales(year: number, month: number): Observable<ApiResponse<MonthlySalesReportDto>> {
    return this.api.get<ApiResponse<MonthlySalesReportDto>>(`report/sales/monthly`, { year, month });
  }

  getYearlySales(year: number): Observable<ApiResponse<YearlySalesReportDto>> {
    return this.api.get<ApiResponse<YearlySalesReportDto>>(`report/sales/yearly`, { year });
  }

  getSalesByRange(from: string, to: string): Observable<ApiResponse<SalesSummaryDto[]>> {
    return this.api.get<ApiResponse<SalesSummaryDto[]>>(`report/sales/range`, { from, to });
  }

  getSalesByProduct(from: string, to: string): Observable<ApiResponse<ProductSalesReportDto[]>> {
    return this.api.get<ApiResponse<ProductSalesReportDto[]>>(`report/sales/by-product`, { from, to });
  }

  getSalesByPayment(from: string, to: string): Observable<ApiResponse<PaymentMethodReportDto[]>> {
    return this.api.get<ApiResponse<PaymentMethodReportDto[]>>(`report/sales/by-payment`, { from, to });
  }

  // ════════════════════════════════════════════════════════
  //  💰 PROFIT & LOSS
  // ════════════════════════════════════════════════════════
  getProfitLoss(from: string, to: string): Observable<ApiResponse<ProfitLossReportDto>> {
    return this.api.get<ApiResponse<ProfitLossReportDto>>(`report/profit-loss`, { from, to });
  }

  // ════════════════════════════════════════════════════════
  //  🛒 PURCHASE REPORTS
  // ════════════════════════════════════════════════════════
  getPurchaseReport(from: string, to: string): Observable<ApiResponse<PurchaseReportDto>> {
    return this.api.get<ApiResponse<PurchaseReportDto>>(`report/purchase`, { from, to });
  }

  // ════════════════════════════════════════════════════════
  //  👤 SUPPLIER DUE
  // ════════════════════════════════════════════════════════
  getSupplierDueReport(): Observable<ApiResponse<SupplierDueReportDto[]>> {
    return this.api.get<ApiResponse<SupplierDueReportDto[]>>('report/supplier-due');
  }

  // ════════════════════════════════════════════════════════
  //  👤 CUSTOMER DUE
  // ════════════════════════════════════════════════════════
  getCustomerDueReport(): Observable<ApiResponse<CustomerDueReportDto[]>> {
    return this.api.get<ApiResponse<CustomerDueReportDto[]>>('report/customer-due');
  }

  // ════════════════════════════════════════════════════════
  //  📦 STOCK REPORTS
  // ════════════════════════════════════════════════════════
  getStockReport(): Observable<ApiResponse<StockReportDto[]>> {
    return this.api.get<ApiResponse<StockReportDto[]>>('report/stock');
  }

  getLowStockReport(): Observable<ApiResponse<StockReportDto[]>> {
    return this.api.get<ApiResponse<StockReportDto[]>>('report/stock/low');
  }

  // ════════════════════════════════════════════════════════
  //  💸 EXPENSE REPORT
  // ════════════════════════════════════════════════════════
  getExpenseReport(from: string, to: string): Observable<ApiResponse<ExpenseReportDto>> {
    return this.api.get<ApiResponse<ExpenseReportDto>>(`report/expense`, { from, to });
  }

  // ════════════════════════════════════════════════════════
  //  ✅ ACTIVITY REPORTS
  // ════════════════════════════════════════════════════════
  getActivitySummary(from: string, to: string): Observable<ApiResponse<ActivitySummaryReportDto>> {
    return this.api.get<ApiResponse<ActivitySummaryReportDto>>(`report/activity-summary`, { fromDate: from, toDate: to });
  }

  getEntityActivity(entityType: string, from: string, to: string): Observable<ApiResponse<EntityActivityReportDto>> {
    return this.api.get<ApiResponse<EntityActivityReportDto>>(`report/entity-activity/${entityType}`, { fromDate: from, toDate: to });
  }

  // ════════════════════════════════════════════════════════
  //  📊 SALES ANALYTICS
  // ════════════════════════════════════════════════════════
  getSalesAnalytics(date?: string): Observable<ApiResponse<SalesAnalyticsDto>> {
    return this.api.get<ApiResponse<SalesAnalyticsDto>>('report/sales-analytics', { date });
  }

  // ════════════════════════════════════════════════════════
  //  📦 INVENTORY ANALYTICS
  // ════════════════════════════════════════════════════════
  getInventoryAnalytics(): Observable<ApiResponse<InventoryAnalyticsDto>> {
    return this.api.get<ApiResponse<InventoryAnalyticsDto>>('report/inventory-analytics');
  }

  // ════════════════════════════════════════════════════════
  //  🎯 KPI DASHBOARD
  // ════════════════════════════════════════════════════════
  getKpiDashboard(): Observable<ApiResponse<KpiDashboardDto>> {
    return this.api.get<ApiResponse<KpiDashboardDto>>('report/kpi-dashboard');
  }

  
// ✅ sendDueReminder যোগ করুন
sendDueReminder(customerId: number): Observable<ApiResponse<any>> {
  return this.api.post<ApiResponse<any>>('report/send-reminder', { customerId });
}
  // ════════════════════════════════════════════════════════
  //  🎯 TARGET MANAGEMENT
  // ════════════════════════════════════════════════════════
  getTargets(period?: string, category?: string): Observable<ApiResponse<TargetDto[]>> {
    return this.api.get<ApiResponse<TargetDto[]>>('report/targets', { period, category });
  }

  createTarget(data: CreateTargetDto): Observable<ApiResponse<TargetDto>> {
    return this.api.post<ApiResponse<TargetDto>>('report/targets', data);
  }

  updateTargetProgress(data: UpdateTargetProgressDto): Observable<ApiResponse<TargetDto>> {
    return this.api.patch<ApiResponse<TargetDto>>('report/targets/progress', data);
  }

  // ════════════════════════════════════════════════════════
  //  📊 COMPARISON REPORT
  // ════════════════════════════════════════════════════════
  getComparison(type: string, period1: number, period2: number): Observable<ApiResponse<ComparisonReportDto>> {
    return this.api.get<ApiResponse<ComparisonReportDto>>('report/comparison', { type, period1, period2 });
  }

  // ════════════════════════════════════════════════════════
  //  🔔 ALERT SYSTEM
  // ════════════════════════════════════════════════════════
  getAlerts(status?: string): Observable<ApiResponse<AlertSummaryDto | AlertDto[]>> {
    if (status) {
      return this.api.get<ApiResponse<AlertDto[]>>('report/alerts', { status });
    }
    return this.api.get<ApiResponse<AlertSummaryDto>>('report/alerts');
  }

  createAlert(data: CreateAlertDto): Observable<ApiResponse<AlertDto>> {
    return this.api.post<ApiResponse<AlertDto>>('report/alerts', data);
  }

  updateAlertStatus(data: UpdateAlertStatusDto): Observable<ApiResponse<AlertDto>> {
    return this.api.patch<ApiResponse<AlertDto>>('report/alerts/status', data);
  }

  generateAutoAlerts(): Observable<ApiResponse<string>> {
    return this.api.post<ApiResponse<string>>('report/alerts/generate', {});
  }

  // ════════════════════════════════════════════════════════
  //  📋 EXPORT
  // ════════════════════════════════════════════════════════
  exportReport(data: ExportRequestDto): Observable<ApiResponse<ExportResponseDto>> {
    return this.api.post<ApiResponse<ExportResponseDto>>('report/export', data);
  }

  getScheduledReports(): Observable<ApiResponse<ScheduledReportDto[]>> {
    return this.api.get<ApiResponse<ScheduledReportDto[]>>('report/scheduled-reports');
  }

  createScheduledReport(data: ScheduledReportDto): Observable<ApiResponse<ScheduledReportDto>> {
    return this.api.post<ApiResponse<ScheduledReportDto>>('report/scheduled-reports', data);
  }

  cancelScheduledReport(scheduleId: number): Observable<ApiResponse<boolean>> {
    return this.api.delete<ApiResponse<boolean>>(`report/scheduled-reports/${scheduleId}`);
  }
}