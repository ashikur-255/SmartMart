// src/app/core/services/confirm.service.ts

import { Injectable } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, firstValueFrom } from 'rxjs';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog.component';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
  type?: 'info' | 'warning' | 'danger' | 'success';
}

@Injectable({
  providedIn: 'root'
})
export class ConfirmService {

  constructor(private dialog: MatDialog) {}

  async ask(options: ConfirmOptions): Promise<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '430px',
      maxWidth: '92vw',
      disableClose: true,
      panelClass: ['swal-dialog-panel'],
      data: {
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        showCancel: options.showCancel !== false,
        type: options.type || 'info'
      }
    });

    const result = await firstValueFrom(dialogRef.afterClosed());
    return result === true;
  }

  async alert(options: Omit<ConfirmOptions, 'showCancel' | 'cancelText'>): Promise<void> {
    await this.ask({
      ...options,
      confirmText: options.confirmText || 'OK',
      showCancel: false
    });
  }

  confirm(options: ConfirmOptions): Observable<boolean> {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '430px',
      maxWidth: '92vw',
      disableClose: true,
      panelClass: ['swal-dialog-panel'],
      data: {
        title: options.title,
        message: options.message,
        confirmText: options.confirmText || 'Confirm',
        cancelText: options.cancelText || 'Cancel',
        showCancel: options.showCancel !== false,
        type: options.type || 'info'
      }
    });

    return dialogRef.afterClosed();
  }
}
