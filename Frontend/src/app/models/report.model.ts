// src/app/models/report.model.ts

// ═══════════════════════════════════════════════════════════════
//  DASHBOARD DTO
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  SALES REPORT DTOs
// ═══════════════════════════════════════════════════════════════
export interface SalesSummaryDto {
  date: string;
  label: string;
  totalInvoices: number;
  subTotal: number;
  discount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  invoices?: any[];
}

export interface DailySalesReportDto {
  date: string;
  totalInvoices: number;
  totalSales: number;
  totalDiscount: number;
  netSales: number;
  totalPaid: number;
  totalDue: number;
  totalCOGS: number;
  grossProfit: number;
  hourlySales: HourlySalesDto[];
  topProducts: SaleItemSummaryDto[];
  invoices?: any[];
}

export interface HourlySalesDto {
  hour: number;
  hourLabel: string;
  invoices: number;
  amount: number;
}

export interface SaleItemSummaryDto {
  productId: number;
  productName: string;
  qty: number;
  amount: number;
}

export interface MonthlySalesReportDto {
  month: number;
  year: number;
  monthName: string;
  totalSales: number;
  totalProfit: number;
  totalOrders: number;
  totalPaid?: number;
  totalDue?: number;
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

// ═══════════════════════════════════════════════════════════════
//  ✅ PROFIT & LOSS DTO
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ PURCHASE REPORT DTOs
// ═══════════════════════════════════════════════════════════════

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
// ═══════════════════════════════════════════════════════════════
//  ✅ SUPPLIER DUE REPORT DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ CUSTOMER DUE REPORT DTOs
// ═══════════════════════════════════════════════════════════════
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
// ═══════════════════════════════════════════════════════════════
//  ✅ STOCK REPORT DTOs
// ═══════════════════════════════════════════════════════════════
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
  entryType: string; // "Purchase", "Adjustment", "Return", "Damage"
  quantity: number;
  previousStock: number;
  newStock: number;
  performedBy?: string;
  referenceNo?: string;
  note?: string;
}

// ═══════════════════════════════════════════════════════════════
//  ✅ EXPENSE REPORT DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ ACTIVITY REPORT DTOs
// ═══════════════════════════════════════════════════════════════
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

export interface ActivitySummaryDto {
  totalActivities: number;
  totalCreated: number;
  totalUpdated: number;
  totalDeleted: number;
  byEntity: { [key: string]: number };
  byAction: { [key: string]: number };
  byUser: { [key: string]: number };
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

// ═══════════════════════════════════════════════════════════════
//  ✅ SALES ANALYTICS DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ INVENTORY ANALYTICS DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ KPI DASHBOARD DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ TARGET MANAGEMENT DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ COMPARISON REPORT DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ ALERT SYSTEM DTOs
// ═══════════════════════════════════════════════════════════════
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

// ═══════════════════════════════════════════════════════════════
//  ✅ EXPORT DTOs
// ═══════════════════════════════════════════════════════════════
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