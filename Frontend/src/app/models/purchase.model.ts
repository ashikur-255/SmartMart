export interface PurchaseReturnHistory {
  purchaseReturnHistoryId: number;
  previousStatus: number;
  previousStatusDisplay: string;
  newStatus: number;
  newStatusDisplay: string;
  note: string | null;
  amountChanged: number | null;
  createdAt: string;
  createdBy: string;
}