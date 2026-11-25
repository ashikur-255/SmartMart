import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class ToastService {

  constructor(private snackBar: MatSnackBar) {}

  success(msg: string): void {
    this.snackBar.open(msg, '✕', {
      duration: 3000,
      panelClass: ['toast-success'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  error(msg: string): void {
    this.snackBar.open(msg, '✕', {
      duration: 4000,
      panelClass: ['toast-error'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  info(msg: string): void {
    this.snackBar.open(msg, '✕', {
      duration: 3000,
      panelClass: ['toast-info'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }

  // ✅ warning মেথড যোগ করা হলো
  warning(msg: string): void {
    this.snackBar.open(msg, '✕', {
      duration: 3500,
      panelClass: ['toast-warning'],
      horizontalPosition: 'right',
      verticalPosition: 'top'
    });
  }
}