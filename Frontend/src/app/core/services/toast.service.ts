import { Component, Injectable, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { BehaviorSubject, Subscription } from 'rxjs';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface SweetToastItem {
  id: number;
  type: ToastType;
  title: string;
  message: string;
  duration: number;
  leaving?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private counter = 0;
  private toasts$ = new BehaviorSubject<SweetToastItem[]>([]);
  private timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly items$ = this.toasts$.asObservable();

  private cleanMessage(msg: string): string {
    return (msg || '')
      .replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF✅❌⚠️🧾📋📦💰🔄🗑️🎉]+\s*/gu, '')
      .trim();
  }

  private push(type: ToastType, title: string, msg: string, duration = 2000): void {
    const clean = this.cleanMessage(msg);
    if (!clean) return;

    const id = ++this.counter;
    const item: SweetToastItem = { id, type, title, message: clean, duration };

    // Cap visible stack at 3 cleanly
    const current = this.toasts$.value.slice(-2);
    this.toasts$.next([...current, item]);

    const t = setTimeout(() => this.dismiss(id), duration);
    this.timers.set(id, t);
  }

  dismiss(id: number): void {
    const existing = this.timers.get(id);
    if (existing) {
      clearTimeout(existing);
      this.timers.delete(id);
    }

    const list = this.toasts$.value;
    if (!list.some(x => x.id === id)) return;

    this.toasts$.next(list.map(x => x.id === id ? { ...x, leaving: true } : x));
    setTimeout(() => {
      this.toasts$.next(this.toasts$.value.filter(x => x.id !== id));
    }, 180);
  }

  success(msg: string, title = 'Success'): void {
    this.push('success', title, msg, 2000);
  }

  error(msg: string, title = 'Error'): void {
    this.push('error', title, msg, 2000);
  }

  info(msg: string, title = 'Notice'): void {
    this.push('info', title, msg, 2000);
  }

  warning(msg: string, title = 'Warning'): void {
    this.push('warning', title, msg, 2000);
  }
}

@Component({
  selector: 'app-sweet-toast-container',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  template: `
    <div class="swal-toast-stack" *ngIf="items.length > 0" aria-live="polite">
      <div *ngFor="let item of items; trackBy: trackById"
           class="swal-toast"
           [ngClass]="['swal-' + item.type, item.leaving ? 'is-leaving' : '']">
        <div class="swal-accent"></div>

        <div class="swal-toast-icon">
          <mat-icon>{{ getIcon(item.type) }}</mat-icon>
        </div>

        <div class="swal-toast-body">
          <div class="swal-toast-title">{{ item.title }}</div>
          <div class="swal-toast-msg">{{ item.message }}</div>
        </div>

        <button type="button" class="swal-toast-close" (click)="toastService.dismiss(item.id)" aria-label="Close">
          <mat-icon>close</mat-icon>
        </button>

        <div class="swal-toast-progress" [style.animation-duration.ms]="item.duration"></div>
      </div>
    </div>
  `,
  styles: [`
    .swal-toast-stack {
      position: fixed;
      top: 76px;
      right: 20px;
      z-index: 10050;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    }

    .swal-toast {
      pointer-events: auto;
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      width: 360px;
      max-width: calc(100vw - 32px);
      padding: 13px 14px 16px 16px;
      border-radius: 14px;
      background: #ffffff;
      color: #0f172a;
      border: 1px solid #e2e8f0;
      box-shadow: 0 16px 40px rgba(15, 23, 42, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06);
      overflow: hidden;
      transition: opacity 0.18s ease, transform 0.18s ease;
    }

    .swal-toast.is-leaving {
      opacity: 0;
      transform: translateX(18px);
    }

    .swal-accent {
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 4px;
    }

    .swal-success .swal-accent { background: #10b981; }
    .swal-error   .swal-accent { background: #ef4444; }
    .swal-warning .swal-accent { background: #f59e0b; }
    .swal-info    .swal-accent { background: #3b82f6; }

    .swal-toast-icon {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .swal-toast-icon mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .swal-success .swal-toast-icon { background: rgba(16, 185, 129, 0.14); color: #059669; }
    .swal-error   .swal-toast-icon { background: rgba(239, 68, 68, 0.14); color: #dc2626; }
    .swal-warning .swal-toast-icon { background: rgba(245, 158, 11, 0.16); color: #d97706; }
    .swal-info    .swal-toast-icon { background: rgba(59, 130, 246, 0.14); color: #2563eb; }

    .swal-toast-body {
      flex: 1;
      min-width: 0;
    }

    .swal-toast-title {
      font-size: 13px;
      font-weight: 700;
      line-height: 1.25;
      color: #0f172a;
      margin-bottom: 2px;
    }

    .swal-toast-msg {
      font-size: 13px;
      font-weight: 500;
      line-height: 1.35;
      color: #475569;
      word-break: break-word;
    }

    .swal-toast-close {
      border: none;
      background: transparent;
      color: #94a3b8;
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
    }

    .swal-toast-close:hover {
      background: #f1f5f9;
      color: #0f172a;
    }

    .swal-toast-close mat-icon {
      font-size: 17px;
      width: 17px;
      height: 17px;
    }

    .swal-toast-progress {
      position: absolute;
      left: 0;
      bottom: 0;
      height: 3px;
      width: 100%;
      transform-origin: left center;
      animation-name: swalBarShrink;
      animation-timing-function: linear;
      animation-fill-mode: forwards;
    }

    @keyframes swalBarShrink {
      from { transform: scaleX(1); }
      to   { transform: scaleX(0); }
    }

    .swal-success .swal-toast-progress { background: linear-gradient(90deg, #10b981, #059669); }
    .swal-error   .swal-toast-progress { background: linear-gradient(90deg, #f43f5e, #dc2626); }
    .swal-warning .swal-toast-progress { background: linear-gradient(90deg, #fbbf24, #d97706); }
    .swal-info    .swal-toast-progress { background: linear-gradient(90deg, #60a5fa, #2563eb); }

    :host-context(.dark-mode) .swal-toast {
      background: #1e293b;
      color: #f8fafc;
      border-color: #334155;
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.48);
    }

    :host-context(.dark-mode) .swal-toast-title {
      color: #f8fafc;
    }

    :host-context(.dark-mode) .swal-toast-msg {
      color: #cbd5e1;
    }

    :host-context(.dark-mode) .swal-toast-close:hover {
      background: #334155;
      color: #f8fafc;
    }

    @media (max-width: 600px) {
      .swal-toast-stack {
        top: 68px;
        right: 12px;
        left: 12px;
      }
      .swal-toast {
        width: 100%;
        max-width: 100%;
      }
    }
  `]
})
export class SweetToastContainerComponent implements OnInit, OnDestroy {
  items: SweetToastItem[] = [];
  private sub?: Subscription;

  constructor(public toastService: ToastService) {}

  ngOnInit(): void {
    this.sub = this.toastService.items$.subscribe(list => {
      this.items = list;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  getIcon(type: ToastType): string {
    switch (type) {
      case 'success': return 'check_circle';
      case 'error':   return 'error_outline';
      case 'warning': return 'warning_amber';
      default:        return 'info';
    }
  }

  trackById(_index: number, item: SweetToastItem): number {
    return item.id;
  }
}
