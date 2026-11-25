export interface Product {
  productId: number;
  productName: string;
  barcode?: string;
  sku?: string;
  categoryId: number;
  categoryName: string;
  brandId: number;
  brandName: string;
  uomId: number;
  uomName: string;
  supplierId: number;
  supplierName: string;
  costPrice: number;
  sellingPrice: number;
  wholesalePrice?: number;
  mrp?: number;
  currentStockQty: number;
  reorderLevel: number;
  isLowStock: boolean;
  isActive: boolean;
  imageUrl?: string;
}

export interface ProductSearch {
  productId: number;
  productName: string;
  barcode?: string;
  sellingPrice: number;
  currentStockQty: number;
  uomShortName: string;
  hasExpiry: boolean;
}