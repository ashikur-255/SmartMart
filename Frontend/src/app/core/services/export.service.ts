// src/app/core/services/export.service.ts

import { Injectable } from '@angular/core';
import { ToastService } from './toast.service';
import { ReportService } from './report.service';

// ─── Interfaces ──────────────────────────────────────────────────

export interface ExportColumn {
  key: string;
  label: string;
  format?: (value: any) => string;
}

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

@Injectable({ providedIn: 'root' })
export class ExportService {

  private pdfMakeInstance: any = null;

  constructor(
    private toast: ToastService,
    private reportService: ReportService
  ) {}

  // ════════════════════════════════════════════════════════════════
  //  LOCAL EXPORT METHODS
  // ════════════════════════════════════════════════════════════════

  exportToCsv(data: any[], columns: ExportColumn[], filename: string = 'export'): void {
    if (!data || data.length === 0) {
      this.toast.warning('No data to export.');
      return;
    }

    try {
      const headers = columns.map(c => c.label).join(',');
      
      const rows = data.map(row => {
        return columns.map(col => {
          let value = row[col.key];
          if (col.format) {
            value = col.format(value);
          }
          let strValue = value?.toString() || '';
          if (strValue.includes(',') || strValue.includes('"') || strValue.includes('\n')) {
            strValue = `"${strValue.replace(/"/g, '""')}"`;
          }
          return strValue;
        }).join(',');
      });
      
      const csv = [headers, ...rows].join('\n');
      this.downloadFile(csv, `${filename}.csv`, 'text/csv');
      this.toast.success(`✅ CSV downloaded: ${filename}.csv`);
      
    } catch (error) {
      console.error('Export error:', error);
      this.toast.error('Failed to export CSV.');
    }
  }

  async exportToExcel(data: any[], columns: ExportColumn[], filename: string): Promise<void> {
    try {
      const XLSX = await import('xlsx');

      const mappedData = data.map(row => {
        const obj: any = {};
        columns.forEach(col => {
          let value = row[col.key];
          
          if (value instanceof Date || (typeof value === 'string' && value.includes('T'))) {
            try {
              const d = new Date(value);
              if (!isNaN(d.getTime())) {
                value = this.formatDate(d);
              }
            } catch {}
          }
          if (typeof value === 'number') {
            value = Math.round(value * 100) / 100;
          }
          if (typeof value === 'boolean') {
            value = value ? 'Yes' : 'No';
          }
          obj[col.label] = value !== undefined && value !== null ? value : '';
        });
        return obj;
      });

      const worksheet = XLSX.utils.json_to_sheet(mappedData);
      
      // Auto column width
      const colWidths: { wch: number }[] = columns.map(col => ({
        wch: Math.max(col.label.length * 1.2, 12)
      }));
      worksheet['!cols'] = colWidths;
      
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
      XLSX.writeFile(workbook, `${filename}.xlsx`);
      
      this.toast.success(`✅ Excel downloaded: ${filename}.xlsx`);
    } catch (error) {
      console.error('Excel Export Error:', error);
      this.toast.error('Excel export failed. Please try again.');
    }
  }

  // ─── COMPLETE PDF EXPORT WITH PROFESSIONAL DESIGN ──────────────
  async exportToPdf(data: any[], columns: ExportColumn[], title: string, filename: string): Promise<void> {
    try {
      console.log('📊 Exporting to PDF:', { dataLength: data.length, columns: columns.length, title });
      
      if (!data || data.length === 0) {
        this.toast.warning('No data to export.');
        return;
      }
      
      const pdfMake = await this.loadPdfMake();

      // ─── Company Info ──────────────────────────────────────────
      const companyInfo = {
        name: 'SmartMart POS',
        address: 'House #123, Road #45, Dhaka 1212',
        city: 'Dhaka, Bangladesh',
        phone: '+880 1234-567890',
        email: 'info@smartmart.com',
        website: 'www.smartmart.com'
      };

      const colors = {
        primary: '#1a237e',
        secondary: '#283593',
        grayText: '#64748b',
        border: '#d1d5db',
        white: '#ffffff',
        lightBg: '#f8fafc',
        headerBg: '#1e293b',
        darkText: '#0f172a',
        success: '#16a34a',
        warning: '#f59e0b',
        danger: '#dc2626',
        info: '#2563eb',
        accent: '#7c3aed'
      };

      // ─── Dynamic Column Width Calculation ──────────────────────
      const pageWidth = 515;
      const margin = 30;
      const availableWidth = pageWidth - (margin * 2);
      
      const getColumnPriority = (key: string): 'small' | 'medium' | 'large' => {
        const smallKeys = ['sl', 'sn', 'id', 'qty', 'quantity', 'stock', 'reorderLevel', 'hour', 'invoices', 'totalOrders', 'percentage'];
        const largeKeys = ['customer', 'customerName', 'product', 'productName', 'name', 'supplier', 'supplierName', 'address', 'email', 'category', 'brand', 'description'];
        
        const keyLower = key.toLowerCase();
        if (smallKeys.some(k => keyLower.includes(k))) return 'small';
        if (largeKeys.some(k => keyLower.includes(k))) return 'large';
        return 'medium';
      };

      const getColumnSize = (key: string, label: string): number => {
        const priority = getColumnPriority(key);
        const labelLength = label.length;
        const dataLength = data.reduce((max, row) => {
          const val = row[key]?.toString() || '';
          return Math.max(max, val.length);
        }, 0);
        
        const baseSize = Math.max(labelLength * 1.5, dataLength * 0.8);
        
        if (priority === 'small') return Math.max(35, Math.min(60, baseSize));
        if (priority === 'large') return Math.max(80, Math.min(130, baseSize));
        return Math.max(50, Math.min(90, baseSize));
      };

      let totalWidthNeeded = columns.reduce((sum, col) => sum + getColumnSize(col.key, col.label), 0);
      let columnWidths = columns.map(col => {
        const size = getColumnSize(col.key, col.label);
        return Math.round((size / totalWidthNeeded) * availableWidth);
      });
      columnWidths = columnWidths.map(w => Math.max(w, 35));
      
      const totalWidth = columnWidths.reduce((sum, w) => sum + w, 0);
      if (totalWidth < availableWidth) {
        const diff = availableWidth - totalWidth;
        const lastIndex = columnWidths.length - 1;
        columnWidths[lastIndex] += diff;
      }

      // ─── Build Table Body ──────────────────────────────────────
      const headerRow = columns.map((col) => ({
        text: col.label.toUpperCase(),
        style: 'tableHeader',
        alignment: this.getAlignment(col.key)
      }));

      const bodyRows = data.map(row => {
        return columns.map(col => {
          let value = row[col.key];
          
          if (col.format) {
            value = col.format(value);
          } else if (value instanceof Date || (typeof value === 'string' && value.includes('T'))) {
            try {
              const d = new Date(value);
              if (!isNaN(d.getTime())) {
                value = this.formatDate(d);
              }
            } catch {}
          }
          
          if (typeof value === 'number') {
            const isCurrency = this.isCurrencyColumn(col.key);
            const isPercentage = col.key.toLowerCase().includes('percentage') || col.key.toLowerCase().includes('margin');
            
            if (isCurrency) {
              return {
                text: `TK ${value.toFixed(2)}`,
                style: 'tableCellCurrency',
                alignment: 'right'
              };
            } else if (isPercentage) {
              return {
                text: `${value.toFixed(1)}%`,
                style: 'tableCell',
                alignment: 'right'
              };
            }
            return {
              text: value.toFixed(0),
              style: 'tableCell',
              alignment: 'right'
            };
          }
          
          if (typeof value === 'boolean') {
            return {
              text: value ? 'Yes' : 'No',
              style: 'tableCell',
              alignment: 'center'
            };
          }
          
          return {
            text: value?.toString() || '-',
            style: 'tableCell',
            alignment: this.getAlignment(col.key)
          };
        });
      });

      // ─── Add Summary Row ──────────────────────────────────────
      let totalRow = null;
      if (data.length > 1) {
        const numericKeys = columns.filter(col => 
          data.some(row => typeof row[col.key] === 'number')
        );
        
        totalRow = columns.map(col => {
          if (col.key === 'sl' || col.key === 'sn' || col.key === 'id') {
            return {
              text: '',
              style: 'totalRow',
              alignment: 'center'
            };
          }
          
          const isNumeric = numericKeys.some(k => k.key === col.key);
          if (isNumeric) {
            const sum = data.reduce((acc, row) => acc + (parseFloat(row[col.key]) || 0), 0);
            const isCurrency = this.isCurrencyColumn(col.key);
            const isPercentage = col.key.toLowerCase().includes('percentage') || col.key.toLowerCase().includes('margin');
            
            if (isCurrency) {
              return {
                text: `TK ${sum.toFixed(2)}`,
                style: 'totalRowCurrency',
                alignment: 'right'
              };
            } else if (isPercentage) {
              const avg = data.length > 0 ? sum / data.length : 0;
              return {
                text: `${avg.toFixed(1)}%`,
                style: 'totalRow',
                alignment: 'right'
              };
            }
            return {
              text: sum.toFixed(0),
              style: 'totalRow',
              alignment: 'right'
            };
          }
          
          if (col.key === 'label' || col.key === 'monthName' || col.key === 'month') {
            return {
              text: 'TOTAL',
              style: 'totalRowLabel',
              alignment: 'left'
            };
          }
          
          return {
            text: '',
            style: 'totalRow',
            alignment: this.getAlignment(col.key)
          };
        });
      }

      const tableBody = [headerRow, ...bodyRows];
      if (totalRow) {
        tableBody.push(totalRow);
      }

      // ─── Build Document Definition ─────────────────────────────
      const docDefinition: any = {
        pageSize: 'A4',
        pageMargins: [margin, 90, margin, 40],
        
        header: function() {
          return {
            columns: [
              {
                stack: [
                  { text: companyInfo.name, style: 'companyName' },
                  { text: companyInfo.address, style: 'companyAddress' },
                  { text: companyInfo.city, style: 'companyAddress' },
                  { text: `${companyInfo.phone} | ${companyInfo.email}`, style: 'companyAddress' },
                  { text: companyInfo.website, style: 'companyAddress' }
                ],
                width: '55%'
              },
              {
                stack: [
                  { 
                    text: title, 
                    style: 'reportTitle',
                    alignment: 'right'
                  },
                  { 
                    text: `Generated: ${new Date().toLocaleString('en-GB', { 
                      day: '2-digit', 
                      month: 'short', 
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}`, 
                    style: 'reportDate',
                    alignment: 'right'
                  },
                  { 
                    text: `Records: ${data.length}`,
                    style: 'reportSubtitle',
                    alignment: 'right'
                  }
                ],
                width: '45%'
              }
            ],
            margin: [margin, 15, margin, 10]
          };
        },
        
        content: [
          {
            canvas: [
              { 
                type: 'line', 
                x1: 0, 
                y1: 0, 
                x2: pageWidth - (margin * 2), 
                y2: 0, 
                lineWidth: 2, 
                lineColor: colors.primary 
              }
            ],
            margin: [0, 0, 0, 15]
          },
          
          {
            table: {
              headerRows: 1,
              widths: columnWidths,
              body: tableBody
            },
            layout: {
              fillColor: (rowIndex: number) => {
                if (rowIndex === 0) return colors.headerBg;
                if (rowIndex === tableBody.length - 1 && totalRow) return colors.lightBg;
                return rowIndex % 2 === 0 ? colors.white : colors.lightBg;
              },
              hLineWidth: (rowIndex: number, node: any) => {
                if (rowIndex === 0) return 2;
                if (rowIndex === node.table.body.length) return 2;
                if (rowIndex === node.table.body.length - 1 && totalRow) return 2;
                return 0.5;
              },
              hLineColor: (rowIndex: number) => {
                if (rowIndex === 0) return colors.primary;
                if (rowIndex === tableBody.length - 1 && totalRow) return colors.primary;
                return colors.border;
              },
              vLineWidth: () => 0,
              paddingLeft: () => 4,
              paddingRight: () => 4,
              paddingTop: () => 3,
              paddingBottom: () => 3
            },
            margin: [0, 0, 0, 15]
          },
          
          {
            text: 'This is a computer-generated report. For any queries, please contact the administrator.',
            style: 'footerNote',
            alignment: 'center',
            margin: [0, 10, 0, 0]
          }
        ],
        
        styles: {
          companyName: { 
            fontSize: 18, 
            bold: true, 
            color: colors.primary 
          },
          companyAddress: { 
            fontSize: 8, 
            color: colors.grayText, 
            margin: [0, 1, 0, 1] 
          },
          reportTitle: { 
            fontSize: 16, 
            bold: true, 
            color: colors.primary, 
            letterSpacing: 0.5 
          },
          reportDate: { 
            fontSize: 9, 
            color: colors.grayText, 
            margin: [0, 4, 0, 2] 
          },
          reportSubtitle: {
            fontSize: 9,
            color: colors.grayText,
            margin: [0, 0, 0, 0]
          },
          tableHeader: { 
            fontSize: 7, 
            bold: true, 
            color: colors.white, 
            fillColor: colors.headerBg, 
            margin: [2, 4, 2, 4], 
            letterSpacing: 0.3 
          },
          tableCell: { 
            fontSize: 7.5, 
            color: colors.darkText, 
            margin: [2, 3, 2, 3] 
          },
          tableCellCurrency: {
            fontSize: 7.5,
            color: colors.darkText,
            margin: [2, 3, 2, 3],
            bold: true
          },
          totalRowLabel: { 
            fontSize: 8, 
            bold: true, 
            color: colors.primary, 
            margin: [2, 4, 2, 4] 
          },
          totalRow: { 
            fontSize: 8, 
            bold: true, 
            color: colors.darkText, 
            margin: [2, 4, 2, 4] 
          },
          totalRowCurrency: {
            fontSize: 8,
            bold: true,
            color: colors.primary,
            margin: [2, 4, 2, 4]
          },
          footerNote: { 
            fontSize: 7.5, 
            color: colors.grayText, 
            italics: true 
          }
        },
        
        footer: (currentPage: number, pageCount: number) => ({
          columns: [
            {
              text: `Page ${currentPage} of ${pageCount}`,
              alignment: 'left',
              fontSize: 7,
              color: colors.grayText
            },
            {
              text: `SmartMart POS v1.0`,
              alignment: 'right',
              fontSize: 7,
              color: colors.grayText
            }
          ],
          margin: [margin, 5, margin, 0]
        })
      };

      pdfMake.createPdf(docDefinition).download(`${filename}.pdf`);
      this.toast.success(`✅ PDF downloaded: ${filename}.pdf`);
      
    } catch (error) {
      console.error('PDF Export Error:', error);
      this.toast.error('PDF export failed. Please try again.');
    }
  }

  // ─── Helper Methods ──────────────────────────────────────────
  
  private getAlignment(key: string): 'left' | 'center' | 'right' {
    const keyLower = key.toLowerCase();
    if (['sl', 'sn', 'id', 'qty', 'quantity', 'stock', 'reorderLevel', 'invoices', 'totalOrders', 'percentage', 'amount'].some(k => keyLower.includes(k))) {
      return 'center';
    }
    if (['total', 'grandTotal', 'paid', 'due', 'price', 'cost', 'value', 'profit', 'margin', 'discount', 'subTotal', 'lineTotal', 'totalAmount', 'totalPaid', 'totalDue', 'currentDue', 'openingDue', 'stockValue', 'sellingPrice', 'unitPrice', 'unitCost'].some(k => keyLower.includes(k))) {
      return 'right';
    }
    return 'left';
  }

  private isCurrencyColumn(key: string): boolean {
    const keyLower = key.toLowerCase();
    const currencyKeys = [
      'total', 'grandTotal', 'paid', 'due', 'price', 'cost', 'value', 
      'profit', 'margin', 'discount', 'subTotal', 'lineTotal', 
      'totalAmount', 'totalPaid', 'totalDue', 'currentDue', 
      'openingDue', 'stockValue', 'sellingPrice', 'unitPrice', 
      'unitCost', 'amount', 'revenue', 'sales', 'expense', 
      'gross', 'net', 'grandtotal', 'paidamount', 'dueamount',
      'totalSales', 'totalPurchases', 'totalReturnAmount', 
      'refundAmount', 'subtotal', 'linetotal', 'totalcost',
      'grand_total', 'paid_amount', 'due_amount'
    ];
    return currencyKeys.some(k => keyLower.includes(k));
  }

  // ─── Backend Export Methods ──────────────────────────────────

  exportViaBackend(request: ExportRequestDto): Promise<void> {
    return new Promise((resolve, reject) => {
      this.toast.info('Generating export...');
      
      this.reportService.exportReport(request).subscribe({
        next: (res: any) => {
          if (res.success && res.data) {
            this.downloadFileFromUrl(res.data.downloadUrl, res.data.fileName);
            this.toast.success(`✅ ${res.data.fileName} downloaded successfully!`);
            resolve();
          } else {
            this.toast.error(res.message || 'Export failed.');
            reject(res.message);
          }
        },
        error: (err: any) => {
          console.error('Export error:', err);
          this.toast.error('Failed to export. Please try again.');
          reject(err);
        }
      });
    });
  }

  scheduleReport(data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      this.reportService.createScheduledReport(data).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.toast.success('Report scheduled successfully!');
            resolve();
          } else {
            this.toast.error(res.message || 'Failed to schedule report.');
            reject(res.message);
          }
        },
        error: (err: any) => {
          this.toast.error('Failed to schedule report.');
          reject(err);
        }
      });
    });
  }

  getScheduledReports(): Promise<ScheduledReportDto[]> {
    return new Promise((resolve, reject) => {
      this.reportService.getScheduledReports().subscribe({
        next: (res: any) => {
          if (res.success) {
            resolve(res.data);
          } else {
            reject(res.message);
          }
        },
        error: (err: any) => {
          reject(err);
        }
      });
    });
  }

  cancelScheduledReport(scheduleId: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.reportService.cancelScheduledReport(scheduleId).subscribe({
        next: (res: any) => {
          if (res.success) {
            this.toast.success('Scheduled report cancelled.');
            resolve();
          } else {
            this.toast.error(res.message || 'Failed to cancel.');
            reject(res.message);
          }
        },
        error: (err: any) => {
          this.toast.error('Failed to cancel.');
          reject(err);
        }
      });
    });
  }

  // ─── PDF Invoice Generation (For POS) ────────────────────────

  async generateInvoicePDF(saleData: any, filename: string = 'invoice'): Promise<void> {
    try {
      const pdfMake = await this.loadPdfMake();

      const companyInfo = {
        name: 'SmartMart POS',
        address: 'House #123, Road #45, Dhaka 1212',
        phone: '+880 1234-567890',
        email: 'info@smartmart.com',
        website: 'www.smartmart.com'
      };

      const items = saleData.items || [];
      const rows = items.map((item: any) => {
        return [
          { text: item.productName || 'Product', style: 'itemName' },
          { text: item.quantity || 0, style: 'itemQty', alignment: 'center' },
          { text: `TK ${(item.unitPrice || 0).toFixed(2)}`, style: 'itemPrice', alignment: 'right' },
          { text: `TK ${(item.lineTotal || item.total || 0).toFixed(2)}`, style: 'itemTotal', alignment: 'right' }
        ];
      });

      // Add total rows
      rows.push([
        { text: '', style: 'itemName' },
        { text: '', style: 'itemQty' },
        { text: 'SUBTOTAL', style: 'totalLabel', alignment: 'right' },
        { text: `TK ${(saleData.subTotal || 0).toFixed(2)}`, style: 'totalAmount', alignment: 'right' }
      ]);

      if (saleData.discountAmount && saleData.discountAmount > 0) {
        rows.push([
          { text: '', style: 'itemName' },
          { text: '', style: 'itemQty' },
          { text: 'DISCOUNT', style: 'totalLabel', alignment: 'right' },
          { text: `-TK ${(saleData.discountAmount || 0).toFixed(2)}`, style: 'totalAmount', alignment: 'right' }
        ]);
      }

      rows.push([
        { text: '', style: 'itemName' },
        { text: '', style: 'itemQty' },
        { text: 'GRAND TOTAL', style: 'grandTotalLabel', alignment: 'right' },
        { text: `TK ${(saleData.grandTotal || 0).toFixed(2)}`, style: 'grandTotalAmount', alignment: 'right' }
      ]);

      if (saleData.paidAmount && saleData.paidAmount > 0) {
        rows.push([
          { text: '', style: 'itemName' },
          { text: '', style: 'itemQty' },
          { text: 'PAID', style: 'totalLabel', alignment: 'right' },
          { text: `TK ${(saleData.paidAmount || 0).toFixed(2)}`, style: 'paidAmount', alignment: 'right' }
        ]);
      }

      if (saleData.dueAmount && saleData.dueAmount > 0) {
        rows.push([
          { text: '', style: 'itemName' },
          { text: '', style: 'itemQty' },
          { text: 'DUE', style: 'dueLabel', alignment: 'right' },
          { text: `TK ${(saleData.dueAmount || 0).toFixed(2)}`, style: 'dueAmount', alignment: 'right' }
        ]);
      }

      const docDefinition: any = {
        pageSize: 'A5',
        pageMargins: [15, 50, 15, 20],
        
        header: function() {
          return {
            columns: [
              {
                stack: [
                  { text: companyInfo.name, style: 'companyName' },
                  { text: companyInfo.address, style: 'companyAddress' },
                  { text: companyInfo.phone, style: 'companyAddress' },
                  { text: companyInfo.email, style: 'companyAddress' }
                ],
                alignment: 'center',
                width: '100%'
              }
            ],
            margin: [15, 8, 15, 5]
          };
        },
        
        content: [
          {
            canvas: [
              { 
                type: 'line', 
                x1: 0, 
                y1: 0, 
                x2: 485, 
                y2: 0, 
                lineWidth: 1, 
                lineColor: '#1a237e' 
              }
            ],
            margin: [0, 0, 0, 8]
          },
          
          {
            columns: [
              {
                text: `Invoice: ${saleData.invoiceNo || 'N/A'}`,
                style: 'invoiceNo'
              },
              {
                text: `Date: ${new Date(saleData.saleDate || Date.now()).toLocaleString()}`,
                style: 'invoiceDate',
                alignment: 'right'
              }
            ],
            margin: [0, 0, 0, 6]
          },
          
          {
            text: `Customer: ${saleData.customerName || 'Walk-in Customer'}`,
            style: 'customerName',
            margin: [0, 0, 0, 8]
          },
          
          {
            table: {
              headerRows: 1,
              widths: ['*', 'auto', 'auto', 'auto'],
              body: [
                [
                  { text: 'Product', style: 'tableHeader' },
                  { text: 'Qty', style: 'tableHeader', alignment: 'center' },
                  { text: 'Price', style: 'tableHeader', alignment: 'right' },
                  { text: 'Total', style: 'tableHeader', alignment: 'right' }
                ],
                ...rows
              ]
            },
            layout: {
              fillColor: (rowIndex: number) => {
                if (rowIndex === 0) return '#1e293b';
                if (rowIndex === rows.length - 1) return '#f8fafc';
                if (rowIndex === rows.length - 2 && saleData.discountAmount > 0) return '#f8fafc';
                return rowIndex % 2 === 0 ? '#f8fafc' : '#ffffff';
              },
              hLineWidth: (rowIndex: number, node: any) => {
                if (rowIndex === 0) return 1;
                if (rowIndex === node.table.body.length) return 1;
                if (rowIndex === node.table.body.length - 1) return 2;
                return 0.5;
              },
              hLineColor: (rowIndex: number) => {
                if (rowIndex === 0) return '#1a237e';
                if (rowIndex === rows.length - 1) return '#1a237e';
                return '#d1d5db';
              },
              vLineWidth: () => 0,
              paddingLeft: () => 3,
              paddingRight: () => 3,
              paddingTop: () => 3,
              paddingBottom: () => 3
            }
          },
          
          {
            text: '\nThank you for your purchase! 🙏',
            style: 'footerNote',
            alignment: 'center',
            margin: [0, 8, 0, 0]
          },
          
          {
            text: 'This is a computer-generated invoice. For queries, contact support.',
            style: 'footerSmall',
            alignment: 'center',
            margin: [0, 3, 0, 0]
          }
        ],
        
        styles: {
          companyName: { fontSize: 16, bold: true, color: '#1a237e', alignment: 'center' },
          companyAddress: { fontSize: 7, color: '#64748b', alignment: 'center', margin: [0, 1, 0, 1] },
          invoiceNo: { fontSize: 11, bold: true, color: '#1a237e' },
          invoiceDate: { fontSize: 8, color: '#64748b' },
          customerName: { fontSize: 10, bold: true, color: '#0f172a' },
          tableHeader: { fontSize: 8, bold: true, color: '#ffffff', fillColor: '#1e293b' },
          itemName: { fontSize: 9, color: '#0f172a' },
          itemQty: { fontSize: 9, color: '#0f172a', alignment: 'center' },
          itemPrice: { fontSize: 9, color: '#0f172a', alignment: 'right' },
          itemTotal: { fontSize: 9, color: '#0f172a', alignment: 'right' },
          totalLabel: { fontSize: 9, bold: true, color: '#475569', alignment: 'right' },
          totalAmount: { fontSize: 9, bold: true, color: '#0f172a', alignment: 'right' },
          grandTotalLabel: { fontSize: 11, bold: true, color: '#1a237e', alignment: 'right' },
          grandTotalAmount: { fontSize: 13, bold: true, color: '#1a237e', alignment: 'right' },
          paidAmount: { fontSize: 9, bold: true, color: '#16a34a', alignment: 'right' },
          dueLabel: { fontSize: 9, bold: true, color: '#dc2626', alignment: 'right' },
          dueAmount: { fontSize: 9, bold: true, color: '#dc2626', alignment: 'right' },
          footerNote: { fontSize: 10, color: '#475569', alignment: 'center' },
          footerSmall: { fontSize: 7, color: '#94a3b8', alignment: 'center' }
        }
      };

      pdfMake.createPdf(docDefinition).download(`${filename}.pdf`);
      this.toast.success(`✅ Invoice PDF downloaded: ${filename}.pdf`);
      
    } catch (error) {
      console.error('Invoice PDF Error:', error);
      this.toast.error('Failed to generate invoice PDF.');
    }
  }

  // ─── Private Helpers ──────────────────────────────────────────

  private async loadPdfMake(): Promise<any> {
    if (this.pdfMakeInstance) {
      return this.pdfMakeInstance;
    }

    try {
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/pdfmake.min.js';
        script.onload = () => {
          const vfsScript = document.createElement('script');
          vfsScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.7/vfs_fonts.js';
          vfsScript.onload = () => {
            const pdfMake = (window as any).pdfMake;
            if (pdfMake) {
              this.pdfMakeInstance = pdfMake;
              resolve(pdfMake);
            } else {
              reject(new Error('pdfMake not found'));
            }
          };
          vfsScript.onerror = () => reject(new Error('Failed to load vfs_fonts.js'));
          document.head.appendChild(vfsScript);
        };
        script.onerror = () => reject(new Error('Failed to load pdfmake.min.js'));
        document.head.appendChild(script);
      });
      
    } catch (error) {
      console.error('Failed to load pdfmake:', error);
      throw new Error('PDF library could not be loaded.');
    }
  }

  private formatDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  formatCurrency(amount: number): string {
    return `TK ${amount.toFixed(2)}`;
  }

  formatDateTime(date: Date): string {
    const formattedDate = this.formatDate(date);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${formattedDate} ${hours}:${minutes}`;
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: `${mimeType};charset=utf-8;` });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  }

  private downloadFileFromUrl(url: string, fileName: string): void {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}