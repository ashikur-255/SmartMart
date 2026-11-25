// src/app/models/dashboard.model.ts

export interface DashboardStats {
  totalProducts: number;
  todaySales: number;
  todayPurchases: number;
  lowStockCount: number;
  totalCustomers: number;
  totalSuppliers: number;
  totalOrders: number;
}

export interface RecentOrder {
  id: number;
  orderNo: string;
  amount: number;
  status: string;
  customerName: string;
  createdAt: string;
}

export interface TopProduct {
  id: number;
  name: string;
  sales: number;
  category: string;
  quantity: number;
}

export interface SalesDataPoint {
  label: string;
  sales: number;
  orders: number;
}

export interface CategoryDataPoint {
  label: string;
  value: number;
  color: string;
}

export interface ActivityItem {
  id: string;
  type: string;
  icon: string;
  iconColor: string;
  title: string;
  description: string;
  time: string;
  timeValue: number;
  route: string;
}