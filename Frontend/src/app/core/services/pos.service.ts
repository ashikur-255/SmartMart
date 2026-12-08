// pos.service.ts - Fixed Version
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { ApiService } from './api.service';
import { ToastService } from './toast.service';
import { ApiResponse } from '../../models/auth.model';
import { Customer, Category } from '../../models/master.model';
import { ProductSearch } from '../../models/product.model';
import { CartItem, CreateSale, Sale, SalePayment } from '../../models/sale.model';

@Injectable({ providedIn: 'root' })
export class PosService {

  constructor(private api: ApiService, private toast: ToastService) {}

  // ═══════════════════════════════════════════════════════════
  //  PRODUCT
  // ═══════════════════════════════════════════════════════════

  /**
   * Get all products for POS quick-pick catalog
   * GET /api/product
   */
  getAllProducts(): Observable<ApiResponse<ProductSearch[]>> {
    return this.api.get<ApiResponse<ProductSearch[]>>('product');
  }

  /**
   * Get product by barcode (for scanning)
   * GET /api/product/barcode/{barcode}
   */
  getByBarcode(barcode: string): Observable<ApiResponse<ProductSearch>> {
    return this.api.get<ApiResponse<ProductSearch>>(`product/barcode/${barcode}`);
  }

  /**
   * Search product by keyword with optional category filter
   * GET /api/product/search?keyword=...&categoryId=...
   */
  searchProduct(params: { keyword: string; categoryId?: number | null }): Observable<ApiResponse<ProductSearch[]>> {
    let url = `product/search?keyword=${encodeURIComponent(params.keyword)}`;
    if (params.categoryId) {
      url += `&categoryId=${params.categoryId}`;
    }
    return this.api.get<ApiResponse<ProductSearch[]>>(url);
  }

  /**
   * Get product by ID
   * GET /api/product/{id}
   */
  getProductById(id: number): Observable<ApiResponse<ProductSearch>> {
    return this.api.get<ApiResponse<ProductSearch>>(`product/${id}`);
  }

  /**
   * Get low stock products (for alert)
   * GET /api/product/low-stock
   */
  getLowStockProducts(): Observable<ApiResponse<ProductSearch[]>> {
    return this.api.get<ApiResponse<ProductSearch[]>>('product/low-stock');
  }

  // ═══════════════════════════════════════════════════════════
  //  ✅ CATEGORY - FIXED
  // ═══════════════════════════════════════════════════════════

  /**
   * Get all categories
   * GET /api/category  (not /api/master/category)
   */
  getCategories(): Observable<ApiResponse<Category[]>> {
    // ✅ Fixed: Correct endpoint is 'category' (not 'master/category')
    return this.api.get<ApiResponse<Category[]>>('category');
  }

  // ═══════════════════════════════════════════════════════════
  //  CUSTOMER
  // ═══════════════════════════════════════════════════════════

  /**
   * Get all customers
   * GET /api/customer
   */
  getAllCustomers(): Observable<ApiResponse<Customer[]>> {
    return this.api.get<ApiResponse<Customer[]>>('customer');
  }

  /**
   * Search customer by phone
   * GET /api/customer?phone=...
   */
  searchCustomer(phone: string): Observable<ApiResponse<Customer[]>> {
    return this.api.get<ApiResponse<Customer[]>>(`customer?phone=${encodeURIComponent(phone)}`);
  }

  /**
   * Get customer by ID
   * GET /api/customer/{id}
   */
  getCustomerById(id: number): Observable<ApiResponse<Customer>> {
    return this.api.get<ApiResponse<Customer>>(`customer/${id}`);
  }

  // ═══════════════════════════════════════════════════════════
  //  SALE
  // ═══════════════════════════════════════════════════════════

  /**
   * Create a new sale
   * POST /api/sale
   */
  createSale(dto: CreateSale): Observable<ApiResponse<Sale>> {
    return this.api.post<ApiResponse<Sale>>('sale', dto);
  }

  /**
   * Get sale by ID
   * GET /api/sale/{id}
   */
  getSaleById(id: number): Observable<ApiResponse<Sale>> {
    return this.api.get<ApiResponse<Sale>>(`sale/${id}`);
  }

  /**
   * Get all sales (with optional date range)
   * GET /api/sale?from=...&to=...
   */
  getSales(from?: string, to?: string): Observable<ApiResponse<Sale[]>> {
    let url = 'sale';
    const params: string[] = [];
    if (from) params.push(`from=${from}`);
    if (to) params.push(`to=${to}`);
    if (params.length > 0) url += `?${params.join('&')}`;
    return this.api.get<ApiResponse<Sale[]>>(url);
  }

  /**
   * Get today's sales
   * GET /api/sale/today
   */
  getTodaySales(): Observable<ApiResponse<Sale[]>> {
    return this.api.get<ApiResponse<Sale[]>>('sale/today');
  }

  // ═══════════════════════════════════════════════════════════
  //  PAYMENT
  // ═══════════════════════════════════════════════════════════

  /**
   * Process payment (if separate endpoint)
   * POST /api/payment
   */
  processPayment(payments: SalePayment[]): Observable<ApiResponse<any>> {
    return this.api.post<ApiResponse<any>>('payment', { payments });
  }

  // ═══════════════════════════════════════════════════════════
  //  INVENTORY / STOCK
  // ═══════════════════════════════════════════════════════════

  /**
   * Check stock availability for multiple products
   * POST /api/product/check-stock
   */
  checkStock(productIds: number[]): Observable<ApiResponse<{ productId: number; available: number }[]>> {
    return this.api.post<ApiResponse<{ productId: number; available: number }[]>>('product/check-stock', { productIds });
  }

  // ═══════════════════════════════════════════════════════════
  //  INVOICE / PRINT
  // ═══════════════════════════════════════════════════════════

  /**
   * Generate invoice HTML for printing
   * (Client-side generation - no API call)
   */
  generateInvoiceHTML(sale: Sale): string {
    const items = sale.items.map((item: any) =>
      `<tr>
        <td style="padding:4px 2px;border-bottom:1px solid #eee;">${item.productName}</td>
        <td style="padding:4px 2px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
        <td style="padding:4px 2px;border-bottom:1px solid #eee;text-align:right;">৳${(item.unitPrice || 0).toFixed(2)}</td>
        <td style="padding:4px 2px;border-bottom:1px solid #eee;text-align:right;">৳${(item.lineTotal || 0).toFixed(2)}</td>
      </tr>`
    ).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${sale.invoiceNo || sale.saleId}</title>
        <style>
          body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; padding: 15px; max-width: 350px; margin: 0 auto; color: #1a1a2e; }
          .c { text-align: center; }
          .shop { font-size: 20px; font-weight: bold; color: #1a237e; }
          .sub { color: #555; font-size: 11px; }
          table { width: 100%; border-collapse: collapse; margin: 8px 0; }
          th { background: #f0f2f5; padding: 6px 2px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
          td { padding: 5px 2px; border-bottom: 1px solid #eee; }
          .hr { border-top: 1px dashed #999; margin: 8px 0; }
          .grand { font-size: 16px; font-weight: bold; color: #1a237e; }
          .footer { text-align: center; margin-top: 15px; color: #888; font-size: 11px; border-top: 1px dashed #ddd; padding-top: 10px; }
          .due-red { color: #dc2626; font-weight: bold; }
          .paid-green { color: #16a34a; }
          .row { display: flex; justify-content: space-between; padding: 3px 0; }
        </style>
      </head>
      <body>
        <div class="c">
          <div class="shop">🛒 SmartMart</div>
          <div class="sub">Point of Sale System</div>
        </div>
        <div class="hr"></div>
        <div class="c">
          <b>${sale.invoiceNo || 'INV-' + sale.saleId}</b><br>
          <small>${new Date(sale.saleDate).toLocaleString()}</small>
        </div>
        <div class="hr"></div>
        <table>
          <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
          <tbody>${items}</tbody>
        </table>
        <div class="hr"></div>
        <div>
          <div class="row"><span>Subtotal</span><span>৳${(sale.subTotal || 0).toFixed(2)}</span></div>
          ${sale.discountAmount > 0 ? `<div class="row"><span>Discount</span><span>-৳${(sale.discountAmount || 0).toFixed(2)}</span></div>` : ''}
          <div class="row grand"><span>Grand Total</span><span>৳${(sale.grandTotal || 0).toFixed(2)}</span></div>
          <div class="row"><span>Paid</span><span class="paid-green">৳${(sale.paidAmount || 0).toFixed(2)}</span></div>
          ${(sale.dueAmount || 0) > 0 ? `<div class="row"><span>Due</span><span class="due-red">৳${(sale.dueAmount || 0).toFixed(2)}</span></div>` : ''}
        </div>
        <div class="footer">Thank you! Come again 😊</div>
      </body>
      </html>
    `;
  }

  /**
   * Print invoice (opens print dialog)
   */
  printInvoice(sale: Sale): void {
    const html = this.generateInvoiceHTML(sale);
    const win = window.open('', '_blank', 'width=380,height=600');
    if (!win) {
      this.toast.warning('Please allow popups for printing.');
      return;
    }
    win.document.write(html);
    win.document.close();
    win.onload = () => {
      win.print();
      setTimeout(() => win.close(), 500);
    };
  }

  // ═══════════════════════════════════════════════════════════
  //  UTILITY / HELPERS
  // ═══════════════════════════════════════════════════════════

  /**
   * Calculate cart totals (client-side)
   */
  calculateTotals(cart: CartItem[]): { subTotal: number; totalDiscount: number; grandTotal: number; totalItems: number } {
    const subTotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
    const totalDiscount = cart.reduce((sum, item) => sum + (item.discount || 0), 0);
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const grandTotal = Math.max(0, subTotal - totalDiscount);
    return { subTotal, totalDiscount, grandTotal, totalItems };
  }

  /**
   * Validate stock before checkout
   */
  validateStock(cart: CartItem[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    cart.forEach(item => {
      if (item.quantity > item.currentStockQty) {
        errors.push(`${item.productName}: Only ${item.currentStockQty} in stock`);
      }
    });
    return { valid: errors.length === 0, errors };
  }
}