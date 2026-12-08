import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SweetToastContainerComponent } from './core/services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SweetToastContainerComponent],
  template: `
    <router-outlet></router-outlet>
    <app-sweet-toast-container></app-sweet-toast-container>
  `
})
export class AppComponent implements OnInit {
  ngOnInit(): void {
    const isDark = localStorage.getItem('darkMode') === 'true';
    document.body.classList.toggle('dark-mode', isDark);
    document.documentElement.classList.toggle('dark-mode', isDark);
  }
}