// src/app/models/sale.model.ts

export interface CartItem {
  productId: number;
  productName: string;
  barcode?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  uomShortName: string;
  currentStockQty: number;
}

export interface CreateSaleItem {
  productId: number;
  quantity: number;
  discount: number;
  unitPrice?: number;
}

export interface CreateSalePayment {
  paymentMethod: number;
  amount: number;
  transactionRef?: string;
}

export interface CreateSale {
  customerId?: number;
  discountAmount: number;
  items: CreateSaleItem[];
  payments: CreateSalePayment[];
}

export interface Sale {
  saleId: number;
  invoiceNo: string;
  customerId?: number; 
  customerName: string;
  saleDate: string;
  subTotal: number;
  discountAmount: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  saleStatus: number;
  items: SaleItem[];
  payments: SalePayment[];
}

export interface SaleItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
}

export interface SalePayment {
  paymentMethod: number;
  amount: number;
  transactionRef?: string;
}

// ── Sale Return Enums (Match Backend 0-based) ──────────────

export enum RefundMethod {
  Cash = 1,
  Bkash = 2,
  Nagad = 3,
  Rocket = 4,
  BankTransfer = 5,
  StoreCredit = 6
}

export enum ReturnStatus {
  Pending = 1,
  Approved = 2,
  Rejected = 3,
  Completed = 4,
  Cancelled = 5,
  Returned = 6
}

export enum ReturnReason {
  Damaged = 1,
  WrongItem = 2,
  SizeIssue = 3,
  QualityIssue = 4,
  LateDelivery = 5,
  CustomerRequest = 6,
  Other = 7
}

export enum ReturnType {
  Full = 1,
  Partial = 2
}

export enum ProductCondition {
  New = 1,
  Used = 2,
  Damaged = 3,
  Opened = 4
}

// ── Sale Return Interfaces ──────────────────────────────────

export interface SaleReturnItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  returnAmount?: number;
}

export interface SaleReturn {
  saleReturnId: number;
  saleId: number;
  invoiceNo: string;
  returnNumber: string;
  returnDate: string;
  returnType: ReturnType;
  status: ReturnStatus;
  totalReturnAmount: number;
  refundAmount?: number;
  reason: ReturnReason;
  reasonNote?: string;
  customerNote?: string;
  customerId?: number;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  refundMethod: RefundMethod;
  refundTransactionId?: string;
  refundDate?: string;
  refundNote?: string;
  isRefundProcessed?: boolean;
  isDeleted?: boolean;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
  items: SaleReturnItem[];
}

export interface SaleReturnList {
  saleReturnId: number;
  returnNumber: string;
  returnDate: string;
  customerName: string;
  totalReturnAmount: number;
  refundAmount?: number;
  status: ReturnStatus;
  returnType: ReturnType;
  itemCount: number;
  createdAt: string;
  isRefundProcessed?: boolean;
}

export interface CreateReturnDetailDto {
  productId: number;
  returnQuantity: number;
  returnAmount: number;
  reason: ReturnReason;
  reasonNote?: string;
  condition: ProductCondition;
}

export interface CreateSaleReturn {
  saleId: number;
  returnType: ReturnType;
  reason: ReturnReason;
  reasonNote?: string;
  customerNote?: string;
  refundMethod: RefundMethod;
  returnDetails: CreateReturnDetailDto[];
}

export interface SaleReturnResponse {
  success: boolean;
  message: string;
  data: SaleReturn;
  cashRefundAmount?: number;
}

export interface SaleReturnFilter {
  saleId?: number;
  customerId?: number;
  status?: ReturnStatus;
  returnType?: ReturnType;
  fromDate?: string;
  toDate?: string;
  minAmount?: number;
  maxAmount?: number;
  searchTerm?: string;
  pageNumber: number;
  pageSize: number;
}

// ─── Refund DTOs ────────────────────────────────────────────

export interface ProcessRefundDto {
  saleReturnId: number;
  refundAmount: number;
  refundMethod: RefundMethod;
  refundTransactionId?: string;
  refundNote?: string;
  updateCustomerDue?: boolean;
}

export interface RefundResponseDto {
  saleReturnId: number;
  returnNumber: string;
  refundAmount: number;
  refundMethod: RefundMethod;
  refundTransactionId?: string;
  refundDate: string;
  refundNote?: string;
  isSuccess: boolean;
  message?: string;
  customerCurrentDue: number;
}

export interface RefundSummaryDto {
  totalRefunds: number;
  totalRefundAmount: number;
  averageRefundAmount?: number;
  cashRefunds: number;
  onlineRefunds: number;
  storeCredits: number;
  refundMethods: RefundMethodSummaryDto[];
  dailyTrend?: { dateLabel: string; count: number; amount: number }[];
  recentRefunds?: any[];
}

export interface RefundMethodSummaryDto {
  method: RefundMethod;
  methodDisplay: string;
  count: number;
  totalAmount: number;
  percentage?: number;
}

// ─── Detail & History ───────────────────────────────────────

export interface SaleReturnDetailItem {
  saleReturnDetailId: number;
  productId: number;
  productName: string;
  productCode?: string;
  returnQuantity: number;
  unitPrice: number;
  returnAmount: number;
  refundAmount?: number;
  reason: ReturnReason;
  reasonNote?: string;
  condition: ProductCondition;
  isRestocked: boolean;
  restockedAt?: string;
}

export interface SaleReturnHistory {
  saleReturnHistoryId: number;
  previousStatus: ReturnStatus;
  newStatus: ReturnStatus;
  note?: string;
  amountChanged?: number;
  createdAt: string;
  createdBy: string;
}

export interface SaleReturnDetailResponse extends SaleReturn {
  history: SaleReturnHistory[];
  details: SaleReturnDetailItem[];
}
export interface CreateSaleReturnDetail {
  productId: number;
  returnQuantity: number;
  returnAmount: number;
  reason: ReturnReason;
  reasonNote?: string;
  condition: ProductCondition;
}
