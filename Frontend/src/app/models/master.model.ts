export interface Category {
  categoryId: number;
  categoryName: string;
  parentCategoryId?: number;
  parentCategoryName?: string;
  description?: string;
  isActive: boolean;
}

export interface Brand {
  brandId: number;
  brandName: string;
  description?: string;
}

export interface UOM {
  uomId: number;
  uomName: string;
  shortName: string;
}

export interface Supplier {
  supplierId: number;
  supplierName: string;
  phone?: string;
  email?: string;
  address?: string;
  openingDue: number;
  currentDue: number;
}

export interface Customer {
  customerId: number;
  customerName: string;
  phone?: string;
  email?: string;
  address?: string;
  currentDue: number;
}