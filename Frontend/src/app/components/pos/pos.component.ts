// src/app/components/pos/pos.component.ts

import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PosService } from '../../core/services/pos.service';
import { MasterService } from '../../core/services/master.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Customer, Category } from '../../models/master.model';
import { CartItem, CreateSale, Sale } from '../../models/sale.model';
import { ExportService } from '../../core/services/export.service';

interface PaymentLine {
  paymentMethod: number;
  amount: number;
  transactionRef?: string;
  label: string;
}

@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    CommonModule, FormsModule, RouterModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatAutocompleteModule,
    MatDividerModule, MatDialogModule,
    MatProgressSpinnerModule, MatTooltipModule
  ],
  templateUrl: './pos.component.html',
  styleUrls: ['./pos.component.css']
})
export class PosComponent implements OnInit {

  @ViewChild('barcodeInput') barcodeInput!: ElementRef;

  // ─── Product & Cart ───
  barcodeValue = '';
  searchKeyword = '';
  allProducts: any[] = [];
  searchResults: any[] = [];
  loadingProducts = false;
  searching = false;
  cart: CartItem[] = [];
  customers: Customer[] = [];
  customerSearch = '';
  categories: Category[] = [];
  selectedCustomer: Customer | null = null;
  selectedCustomerId: number | null = null;
  selectedCategoryId: number | null = null;
  globalDiscount = 0;
  submitting = false;

  // ─── New Customer Form ──────────────────────────────────────
  showNewCustomerForm = false;
  newCustomer = {
    customerName: '',
    phone: '',
    email: '',
    address: ''
  };
  savingCustomer = false;

  // ─── Payment ───
  paymentMethods = [
    { value: 1, label: 'Cash',    icon: 'payments' },
    { value: 2, label: 'Card',    icon: 'credit_card' },
    { value: 3, label: 'bKash',   icon: 'smartphone' },
    { value: 4, label: 'Nagad',   icon: 'qr_code_2' },
    { value: 5, label: 'Rocket',  icon: 'rocket_launch' },
    { value: 6, label: 'Due',     icon: 'account_balance_wallet' }
  ];

  payments: PaymentLine[] = [];

  // ─── Loading States ──────────────────────────────────────
  loadingCategories = false;
  loadingCustomers = false;

  constructor(
    private posService: PosService,
    private masterService: MasterService,
    private toast: ToastService,
    private confirmService: ConfirmService,
    private exportService: ExportService,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.loadCustomers();
    this.loadCategories();
    this.loadProducts();
    this.resetPayment();
    setTimeout(() => this.focusBarcode(), 300);
  }

  loadProducts(): void {
    this.loadingProducts = true;
    this.posService.getAllProducts().subscribe({
      next: (res: any) => {
        this.loadingProducts = false;
        const list = res?.success && Array.isArray(res.data)
          ? res.data
          : (Array.isArray(res?.data?.items) ? res.data.items : []);
        this.allProducts = list.filter((p: any) => p.isActive !== false);
        this.applyCatalogFilter();
      },
      error: () => {
        this.loadingProducts = false;
        this.allProducts = [];
      }
    });
  }

  get catalogProducts(): any[] {
    const q = this.searchKeyword.trim().toLowerCase();
    return this.allProducts.filter(p => {
      const catMatch = !this.selectedCategoryId || Number(p.categoryId) === Number(this.selectedCategoryId);
      if (!catMatch) return false;
      if (!q) return true;
      return (p.productName || '').toLowerCase().includes(q)
        || (p.barcode || '').toLowerCase().includes(q)
        || (p.categoryName || '').toLowerCase().includes(q);
    });
  }

  applyCatalogFilter(): void {
    if (this.searchKeyword.trim().length > 0) {
      this.searchResults = this.catalogProducts;
    } else {
      this.searchResults = [];
    }
  }

  getCartQty(productId: number): number {
    return this.cart.find(i => i.productId === productId)?.quantity || 0;
  }

  selectCategory(catId: number | null): void {
    this.selectedCategoryId = catId;
    this.onCategoryChange();
  }

  // ═══════════════════════════════════════════════════════════════
  //  LOAD CUSTOMERS
  // ═══════════════════════════════════════════════════════════════

  loadCustomers(): void {
    console.log('📤 Loading customers...');
    this.loadingCustomers = true;
    this.posService.getAllCustomers().subscribe({
      next: (res) => {
        this.loadingCustomers = false;
        console.log('📥 Customer Response:', res);
        
        if (res.success && res.data) {
          if (Array.isArray(res.data)) {
            this.customers = res.data;
          } else {
            this.customers = (res.data as any)?.items || [];
          }
          
          console.log(`✅ Loaded ${this.customers.length} customers`);
          
          if (this.customers.length > 0) {
            console.log('🔍 First Customer:', this.customers[0]);
            console.log('🔍 Customer ID:', this.customers[0].customerId);
            console.log('🔍 Customer Name:', this.customers[0].customerName);
          }
        } else {
          this.customers = [];
          console.warn('⚠️ No customers found');
        }
      },
      error: (err) => {
        this.loadingCustomers = false;
        this.customers = [];
        console.error('❌ Error loading customers:', err);
        this.toast.error('Failed to load customers');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  LOAD CATEGORIES
  // ═══════════════════════════════════════════════════════════════

  loadCategories(): void {
    console.log('📤 Loading categories...');
    this.loadingCategories = true;
    this.posService.getCategories().subscribe({
      next: (res) => {
        this.loadingCategories = false;
        console.log('📥 Category Response:', res);
        
        if (res.success && res.data) {
          if (Array.isArray(res.data)) {
            this.categories = res.data;
          } else {
            this.categories = (res.data as any)?.items || [];
          }
          console.log(`✅ Loaded ${this.categories.length} categories`);
        } else {
          this.categories = [];
          console.warn('⚠️ No categories found');
        }
      },
      error: (err) => {
        this.loadingCategories = false;
        this.categories = [];
        console.error('❌ Error loading categories:', err);
        this.toast.error('Failed to load categories');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  CUSTOMER SELECTION - FIXED
  // ═══════════════════════════════════════════════════════════════

  get filteredCustomers(): Customer[] {
    const q = (typeof this.customerSearch === 'string' ? this.customerSearch : this.selectedCustomer?.customerName || '')
      .trim()
      .toLowerCase();
    if (!q || q === 'walk-in customer' || (this.selectedCustomer && q === (this.selectedCustomer.customerName || '').toLowerCase())) {
      return this.customers;
    }
    return this.customers.filter(c =>
      (c.customerName || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.address || '').toLowerCase().includes(q)
    );
  }

  displayCustomer = (val: Customer | string | null): string => {
    if (!val) return '';
    return typeof val === 'string' ? val : (val.customerName || '');
  };

  onCustomerSearchChange(val: any): void {
    if (typeof val !== 'string') return;
    if (this.selectedCustomer && val.trim().toLowerCase() !== (this.selectedCustomer.customerName || '').trim().toLowerCase()) {
      this.selectedCustomer = null;
      this.selectedCustomerId = null;
    }
  }

  onCustomerOptionSelected(c: Customer | null): void {
    this.selectCustomer(c);
  }

  clearCustomerSelection(): void {
    this.customerSearch = '';
    this.selectCustomer(null);
  }

  /**
   * Customer Selection - Called when customer is selected from autocomplete
   */
  selectCustomer(customer: Customer | null): void {
    if (customer) {
      const customerId = customer.customerId;
      if (customerId) {
        this.selectedCustomer = customer;
        this.selectedCustomerId = customerId;
        this.customerSearch = customer.customerName || '';
      } else {
        this.selectedCustomer = null;
        this.selectedCustomerId = null;
        this.customerSearch = '';
        this.toast.error('Invalid customer data');
      }
    } else {
      this.selectedCustomer = null;
      this.selectedCustomerId = null;
      this.customerSearch = '';
    }
  }

  /**
   * Alternative: Called when customer ID changes directly
   */
  onCustomerIdChange(customerId: number | null): void {
    console.log('🔍 Customer ID changed to:', customerId);
    this.selectedCustomerId = customerId;
    
    if (customerId) {
      // ✅ Only customerId
      const customer = this.customers.find(c => c.customerId === customerId);
      this.selectedCustomer = customer || null;
      console.log('✅ Found customer:', this.selectedCustomer);
    } else {
      this.selectedCustomer = null;
      console.log('👤 Walk-in Customer');
    }
  }

  // ═══════════════════════════════════════════════════════════════
  //  NEW CUSTOMER
  // ═══════════════════════════════════════════════════════════════

  toggleNewCustomerForm(): void {
    this.showNewCustomerForm = !this.showNewCustomerForm;
    if (!this.showNewCustomerForm) {
      this.resetNewCustomerForm();
    }
  }

  resetNewCustomerForm(): void {
    this.newCustomer = {
      customerName: '',
      phone: '',
      email: '',
      address: ''
    };
  }

  saveNewCustomer(): void {
    if (!this.newCustomer.customerName.trim()) {
      this.toast.warning('Please enter customer name.');
      return;
    }

    console.log('📤 Saving new customer:', this.newCustomer);
    this.savingCustomer = true;
    this.masterService.createCustomer(this.newCustomer).subscribe({
      next: (res) => {
        this.savingCustomer = false;
        console.log('📥 New customer response:', res);
        
        if (res.success) {
          this.toast.success('Customer added successfully!');
          this.loadCustomers();
          
          // Find and select the newly added customer
          setTimeout(() => {
            // ✅ Only customerName
            const newCustomer = this.customers.find(c => 
              c.customerName === this.newCustomer.customerName
            );
            if (newCustomer) {
              this.selectCustomer(newCustomer);
            }
          }, 500);
          
          this.showNewCustomerForm = false;
          this.resetNewCustomerForm();
        } else {
          this.toast.error(res.message || 'Failed to add customer.');
        }
      },
      error: (err) => {
        this.savingCustomer = false;
        console.error('❌ Error saving customer:', err);
        this.toast.error('Something went wrong. Please try again.');
      }
    });
  }

  // ═══════════════════════════════════════════════════════════════
  //  PAYMENT METHODS
  // ═══════════════════════════════════════════════════════════════

  resetPayment(): void {
    this.payments = [{
      paymentMethod: 1,
      amount: this.grandTotal,
      label: 'Cash'
    }];
  }

  // ─── Getters ──────────────────────────────────────────────
  get subTotal(): number {
    return this.cart.reduce((s, i) => s + (i.unitPrice * i.quantity), 0);
  }

  get totalItemDiscount(): number {
    return this.cart.reduce((s, i) => s + (i.discount || 0), 0);
  }

  get grandTotal(): number {
    return Math.max(0, this.subTotal - this.totalItemDiscount - this.globalDiscount);
  }

  get totalItems(): number {
    return this.cart.reduce((s, i) => s + i.quantity, 0);
  }

  // ─── Payment helpers ────────────────────────────────────
  get totalPaid(): number {
    return this.payments.reduce((s, p) => s + (p.amount || 0), 0);
  }

  get changeAmount(): number {
    const c = this.totalPaid - this.grandTotal;
    return c > 0 ? c : 0;
  }

  get dueAmount(): number {
    const d = this.grandTotal - this.totalPaid;
    return d > 0 ? d : 0;
  }

  isMethodSelected(method: number): boolean {
    return this.payments.some(p => p.paymentMethod === method);
  }

  selectPaymentMethod(method: number): void {
    this.payments = [{
      paymentMethod: method,
      amount: this.grandTotal,
      label: this.paymentMethods.find(m => m.value === method)?.label || ''
    }];
  }

  addPaymentLine(): void {
    const remaining = this.grandTotal - this.totalPaid;
    this.payments.push({
      paymentMethod: 1,
      amount: remaining > 0 ? remaining : 0,
      label: 'Cash'
    });
  }

  removePaymentLine(i: number): void {
    this.payments.splice(i, 1);
  }

  updatePaymentLabel(line: PaymentLine): void {
    line.label = this.paymentMethods.find(m => m.value === line.paymentMethod)?.label || '';
  }

  onPaymentAmountChange(): void {
    // Totals update reactively
  }

  canCompleteSale(): boolean {
    if (this.payments.some(p => !p.amount || p.amount <= 0)) return false;
    if (this.dueAmount > 0 && !this.selectedCustomer) return false;
    return true;
  }

  // ═══════════════════════════════════════════════════════════════
  //  ✅ COMPLETE SALE
  // ═══════════════════════════════════════════════════════════════

  scrollToPayment(): void {
    document.getElementById('pos-payment-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  completeSale(): void {
    console.log('═══════════════════════════════════════════════════════');
    console.log('🛒 COMPLETE SALE CALLED');
    console.log('📊 Selected Customer:', this.selectedCustomer);
    console.log('📊 Selected Customer ID:', this.selectedCustomerId);
    
    // ─── Validate ─────────────────────────────────────────────
    if (this.cart.length === 0) {
      console.warn('⚠️ Cart is empty!');
      this.toast.warning('Cart is empty. Add items first.');
      return;
    }

    if (!this.canCompleteSale()) {
      console.warn('⚠️ Cannot complete sale - payment validation failed');
      this.toast.warning('Please fix payment errors.');
      return;
    }

    // ─── Get Customer ID ──────────────────────────────────────
    let customerId: number | undefined = undefined;
    
    // Try from selectedCustomerId
    if (this.selectedCustomerId) {
      customerId = this.selectedCustomerId;
      console.log('✅ Customer ID from selectedCustomerId:', customerId);
    }
    
    // Try from selectedCustomer object
    if (!customerId && this.selectedCustomer) {
      // ✅ Only customerId
      customerId = this.selectedCustomer.customerId;
      console.log('✅ Customer ID from selectedCustomer:', customerId);
    }
    
    if (!customerId) {
      console.log('👤 Walk-in Customer (No ID)');
    }
    
    console.log('📌 Final Customer ID:', customerId);

    // ─── Build DTO ─────────────────────────────────────────────
    this.submitting = true;
    
    const dto: CreateSale = {
      customerId: customerId,
      discountAmount: this.globalDiscount,
      items: this.cart.map(i => ({
        productId: i.productId,
        quantity: i.quantity,
        discount: i.discount || 0,
        unitPrice: i.unitPrice
      })),
      payments: this.payments.map(p => ({
        paymentMethod: p.paymentMethod,
        amount: p.amount,
        transactionRef: p.transactionRef
      }))
    };

    console.log('📦 Final DTO:', JSON.stringify(dto, null, 2));

    // ─── Send to API ────────────────────────────────────────────
    this.posService.createSale(dto).subscribe({
    next: (res) => {
      this.submitting = false;
      console.log('📥 Sale Response:', res);
      
      if (res.success) {
        console.log(`✅ Sale Completed! Invoice: ${res.data.invoiceNo}`);
        this.toast.success(`Invoice #${res.data.invoiceNo} completed.`);
        
        // Print invoice as PDF using ExportService
        setTimeout(() => {
          this.printInvoice(res.data);
        }, 300);
        
        // Clear cart cleanly after sale completion
        setTimeout(() => {
          this.clearCart(true);
          this.resetPayment();
        }, 500);
        
      } else {
        console.error('❌ Sale Failed:', res.message);
        this.toast.error(res.message || 'Sale failed');
      }
    },
    error: (err) => {
      this.submitting = false;
      console.error('❌ Sale Error:', err);
      this.toast.error('Sale could not be completed. Please try again.');
    }
  });
    
    console.log('═══════════════════════════════════════════════════════');
  }

  // ═══════════════════════════════════════════════════════════════
  //  PRODUCT & CART METHODS
  // ═══════════════════════════════════════════════════════════════

  onBarcodeEnter(): void {
    console.log('📱 Barcode entered:', this.barcodeValue);
    
    if (!this.barcodeValue.trim()) {
      console.warn('⚠️ Empty barcode');
      return;
    }
    
    this.posService.getByBarcode(this.barcodeValue.trim()).subscribe({
      next: (res) => {
        console.log('📥 Barcode response:', res);
        if (res.success) {
          console.log('✅ Product found:', res.data);
          this.addToCart(res.data);
          this.barcodeValue = '';
          this.focusBarcode();
        } else {
          console.warn('⚠️ Product not found:', res.message);
          this.toast.error(res.message || 'Product not found');
          this.barcodeValue = '';
        }
      },
      error: (err) => {
        console.error('❌ Barcode error:', err);
        this.toast.error('Product not found');
        this.barcodeValue = '';
      }
    });
  }

  onSearch(): void {
    if (this.allProducts.length > 0) {
      this.applyCatalogFilter();
      return;
    }
    if (this.searchKeyword.length < 1) {
      this.searchResults = [];
      return;
    }
    
    this.searching = true;
    const params: any = { keyword: this.searchKeyword };
    if (this.selectedCategoryId) params.categoryId = this.selectedCategoryId;
    
    this.posService.searchProduct(params).subscribe({
      next: (res) => {
        this.searching = false;
        this.searchResults = res.success ? res.data : [];
      },
      error: () => {
        this.searching = false;
        this.searchResults = [];
      }
    });
  }

  selectFromSearch(product: any): void {
    console.log('🛒 Selected product from search:', product);
    this.addToCart(product);
    this.searchKeyword = '';
    this.searchResults = [];
    this.focusBarcode();
  }

  addToCart(product: any): void {
    console.log('🛒 Adding to cart:', product.productName);
    
    if (product.currentStockQty <= 0) {
      console.warn('⚠️ Out of stock:', product.productName);
      this.toast.error(`Out of stock: ${product.productName}`);
      return;
    }
    
    const existing = this.cart.find(i => i.productId === product.productId);
    if (existing) {
      if (existing.quantity >= product.currentStockQty) {
        console.warn('⚠️ Not enough stock:', product.productName);
        this.toast.error(`Only ${product.currentStockQty} in stock`);
        return;
      }
      existing.quantity++;
      this.recalcLine(existing);
      console.log(`✅ Quantity increased: ${existing.productName} x${existing.quantity}`);
    } else {
      this.cart.push({
        productId: product.productId,
        productName: product.productName,
        barcode: product.barcode,
        quantity: 1,
        unitPrice: product.sellingPrice,
        discount: 0,
        lineTotal: product.sellingPrice,
        uomShortName: product.uomShortName,
        currentStockQty: product.currentStockQty
      });
      console.log(`✅ New item added: ${product.productName}`);
    }
    
    this.updatePaymentAmounts();
    this.toast.success(`${product.productName} added to cart`);
  }

  increaseQty(item: CartItem): void {
    if (item.quantity >= item.currentStockQty) {
      this.toast.error(`Only ${item.currentStockQty} in stock`);
      return;
    }
    item.quantity++;
    this.recalcLine(item);
    this.updatePaymentAmounts();
  }

  decreaseQty(item: CartItem): void {
    if (item.quantity <= 1) {
      this.removeItem(item);
      return;
    }
    item.quantity--;
    this.recalcLine(item);
    this.updatePaymentAmounts();
  }

  updateQty(item: CartItem, val: string): void {
    const qty = parseInt(val);
    if (!qty || qty <= 0) {
      this.removeItem(item);
      return;
    }
    item.quantity = Math.min(qty, item.currentStockQty);
    this.recalcLine(item);
    this.updatePaymentAmounts();
  }

  updateDiscount(item: CartItem, val: string): void {
    const discount = parseFloat(val) || 0;
    item.discount = Math.max(0, Math.min(discount, item.unitPrice * item.quantity));
    this.recalcLine(item);
    this.updatePaymentAmounts();
  }

  removeItem(item: CartItem): void {
    console.log('🗑️ Removing item:', item.productName);
    this.cart = this.cart.filter(i => i.productId !== item.productId);
    this.updatePaymentAmounts();
    this.toast.info(`${item.productName} removed`);
  }

  async clearCart(skipConfirm = false): Promise<void> {
    if (this.cart.length === 0) return;

    if (!skipConfirm) {
      const confirmed = await this.confirmService.ask({
        title: 'Clear Cart?',
        message: 'Remove all items from the current POS cart?',
        confirmText: 'Clear Cart',
        cancelText: 'Keep Items',
        type: 'warning'
      });
      if (!confirmed) return;
    }

    this.cart = [];
    this.selectedCustomer = null;
    this.selectedCustomerId = null;
    this.customerSearch = '';
    this.globalDiscount = 0;
    this.resetPayment();
    this.focusBarcode();
    if (!skipConfirm) {
      this.toast.info('Cart cleared');
    }
  }

  private recalcLine(item: CartItem): void {
    item.lineTotal = Math.max(0, (item.unitPrice * item.quantity) - (item.discount || 0));
  }

  holdOrder(): void {
    this.toast.info('Order hold feature coming soon.');
  }

  focusBarcode(): void {
    setTimeout(() => this.barcodeInput?.nativeElement?.focus({ preventScroll: true }), 100);
  }

  // ─── Apply Discount ─────────────────────────────────────
  applyGlobalDiscount(): void {
    const maxDiscount = this.subTotal;
    if (this.globalDiscount > maxDiscount) {
      this.globalDiscount = maxDiscount;
      this.toast.warning(`Discount adjusted to max ${maxDiscount}`);
    }
    if (this.globalDiscount < 0) this.globalDiscount = 0;
    this.updatePaymentAmounts();
  }

  private updatePaymentAmounts(): void {
    this.resetPayment();
  }

  // ─── Category Helper Methods ────────────────────────────
  getCategoryName(categoryId: number): string {
    const category = this.categories.find(c => c.categoryId === categoryId);
    return category ? category.categoryName : 'Unknown';
  }

  clearCategoryFilter(): void {
    this.selectedCategoryId = null;
    this.onCategoryChange();
    this.focusBarcode();
  }

  onCategoryChange(): void {
    this.searchResults = [];
    if (this.searchKeyword && this.searchKeyword.length >= 1) {
      this.onSearch();
    }
    this.focusBarcode();
  }

  // ─── ✅ Print Invoice as PDF ──────────────────────────────────────
  async printInvoice(sale: any): Promise<void> {
    console.log('🖨️ Generating invoice PDF:', sale.invoiceNo);
    
    try {
      // ✅ Check if sale has items
      if (!sale.items || sale.items.length === 0) {
        this.toast.warning('No items to print');
        return;
      }
      
      // ✅ Generate PDF using ExportService
      await this.exportService.generateInvoicePDF(sale, `invoice-${sale.invoiceNo}`);
      
      this.toast.success(`Invoice PDF generated: ${sale.invoiceNo}`);
      
    } catch (error) {
      console.error('❌ Invoice PDF error:', error);
      this.toast.error('Failed to generate invoice PDF. Downloading HTML instead.');
      
      // ✅ Fallback: Download as HTML
      this.downloadInvoiceHTML(sale);
    }
  }

  // ✅ Download invoice as HTML (Fallback)
  downloadInvoiceHTML(sale: any): void {
    try {
      const html = this.generateInvoiceHTML(sale);
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${sale.invoiceNo}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.toast.success('Invoice downloaded as HTML!');
    } catch (error) {
      console.error('❌ Download error:', error);
      this.toast.error('Could not print or download invoice');
    }
  }

  // ✅ Generate Invoice HTML
  generateInvoiceHTML(sale: any): string {
    const rows = sale.items.map((i: any) =>
      `<tr>
        <td style="padding:6px 4px;border-bottom:1px solid #eee;">${i.productName}</td>
        <td style="padding:6px 4px;text-align:center;border-bottom:1px solid #eee;">${i.quantity}</td>
        <td style="padding:6px 4px;text-align:right;border-bottom:1px solid #eee;">৳${i.unitPrice.toFixed(2)}</td>
        <td style="padding:6px 4px;text-align:right;border-bottom:1px solid #eee;">৳${i.lineTotal.toFixed(2)}</td>
      </tr>`
    ).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Invoice - ${sale.invoiceNo}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Arial, sans-serif; 
            font-size: 13px; 
            padding: 20px; 
            max-width: 400px; 
            margin: 0 auto; 
            background: #fff;
          }
          .text-center { text-align: center; }
          .shop-name { font-size: 22px; font-weight: bold; color: #1a237e; }
          .shop-sub { font-size: 12px; color: #666; margin-top: 2px; }
          .divider { border-top: 1px dashed #ccc; margin: 10px 0; }
          .invoice-title { font-size: 16px; font-weight: bold; color: #1a237e; margin-top: 5px; }
          .invoice-meta { font-size: 11px; color: #888; margin-top: 3px; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          th { 
            background: #f0f4f8; 
            padding: 8px 6px; 
            font-size: 11px; 
            text-transform: uppercase;
            color: #444;
            font-weight: 600;
            border-bottom: 2px solid #ddd;
          }
          td { padding: 6px 4px; }
          .total-row { font-weight: bold; font-size: 14px; }
          .grand-total { font-size: 18px; font-weight: bold; color: #1a237e; }
          .amount-paid { color: #16a34a; font-weight: bold; }
          .amount-due { color: #dc2626; font-weight: bold; }
          .footer { text-align: center; margin-top: 15px; color: #888; font-size: 12px; border-top: 1px dashed #ccc; padding-top: 12px; }
          .no-print { text-align: center; margin-top: 15px; }
          .no-print button { 
            padding: 8px 18px; 
            margin: 0 5px;
            border: none; 
            border-radius: 5px; 
            cursor: pointer; 
            font-size: 13px;
            font-weight: 500;
          }
          .btn-print { background: #1a237e; color: white; }
          .btn-close { background: #dc2626; color: white; }
          @media print {
            .no-print { display: none; }
            body { padding: 10px; font-size: 12px; }
            .divider { border-color: #999; }
            th { background: #e8e8e8; }
          }
          @media (max-width: 400px) {
            body { padding: 12px; }
            table { font-size: 11px; }
            .grand-total { font-size: 16px; }
          }
        </style>
      </head>
      <body>
        <div class="text-center">
          <div class="shop-name">SmartMart POS</div>
          <div class="shop-sub">Point of Sale System</div>
        </div>
        <div class="divider"></div>
        <div class="text-center">
          <div class="invoice-title">${sale.invoiceNo}</div>
          <div class="invoice-meta">${new Date(sale.saleDate).toLocaleString('en-US', { 
            day: '2-digit', month: 'short', year: 'numeric', 
            hour: '2-digit', minute: '2-digit' 
          })}</div>
        </div>
        <div class="divider"></div>
        <table>
          <thead>
            <tr>
              <th style="text-align:left;">Product</th>
              <th style="text-align:center;">Qty</th>
              <th style="text-align:right;">Price</th>
              <th style="text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="divider"></div>
        <table style="margin-top:0; border: none;">
          <tr>
            <td style="border:none;padding:3px 6px;">Subtotal</td>
            <td style="border:none;padding:3px 6px;text-align:right;">৳${sale.subTotal.toFixed(2)}</td>
          </tr>
          ${sale.discountAmount > 0 ? `
          <tr>
            <td style="border:none;padding:3px 6px;">Discount</td>
            <td style="border:none;padding:3px 6px;text-align:right;color:#dc2626;">-৳${sale.discountAmount.toFixed(2)}</td>
          </tr>` : ''}
          <tr style="border-top:2px solid #1a237e;">
            <td style="border:none;padding:6px 6px;font-size:16px;font-weight:bold;">Grand Total</td>
            <td style="border:none;padding:6px 6px;text-align:right;font-size:20px;font-weight:bold;color:#1a237e;">৳${sale.grandTotal.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="border:none;padding:3px 6px;">Paid</td>
            <td style="border:none;padding:3px 6px;text-align:right;color:#16a34a;font-weight:bold;">৳${sale.paidAmount.toFixed(2)}</td>
          </tr>
          ${sale.dueAmount > 0 ? `
          <tr>
            <td style="border:none;padding:3px 6px;">Due</td>
            <td style="border:none;padding:3px 6px;text-align:right;color:#dc2626;font-weight:bold;">৳${sale.dueAmount.toFixed(2)}</td>
          </tr>` : ''}
        </table>
        <div class="divider"></div>
        <div class="footer">
          Thank you for your purchase!<br>
          Have a great day!
        </div>
        <div class="no-print">
          <button class="btn-print" onclick="window.print()">Print / Save as PDF</button>
          <button class="btn-close" onclick="window.close()">Close</button>
        </div>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 500);
          };
          window.onafterprint = function() {
            setTimeout(function() {
              if (!window.closed) {
                window.close();
              }
            }, 1000);
          };
        <\/script>
      </body>
      </html>
    `;
  }

  // ─── TrackBy ────────────────────────────────────────────
  trackByCategory(index: number, cat: Category): number {
    return cat.categoryId || index;
  }

  trackByProduct(index: number, product: any): number {
    return product.productId || index;
  }

  trackByCustomer(index: number, cust: Customer): number {
    return cust.customerId || index;
  }

  trackByCartItem(index: number, item: CartItem): number {
    return item.productId || index;
  }
}