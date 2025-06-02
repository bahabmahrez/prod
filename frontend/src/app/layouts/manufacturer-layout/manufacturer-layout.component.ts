// src/app/layouts/manufacturer-layout/manufacturer-layout.component.ts
import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService, CurrentUser } from '../../core/services/auth.service'; // Adjust path
import { Observable } from 'rxjs';

@Component({
  selector: 'app-manufacturer-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule
  ],
  templateUrl: './manufacturer-layout.component.html',
  styleUrls: ['./manufacturer-layout.component.scss']
})
export class ManufacturerLayoutComponent {
  private authService = inject(AuthService);
  currentUser$: Observable<CurrentUser | null> = this.authService.currentUser$;
  currentYear = new Date().getFullYear();
  isSidenavOpen = true; // Or false, depending on default preference

  // Navigation items for approved manufacturers
  approvedNavItems = [
    { name: 'Dashboard', route: '/manufacturer/dashboard', icon: 'dashboard' },
    { name: 'My Products', route: '/manufacturer/products', icon: 'inventory_2' },
    { name: 'Add Product', route: '/manufacturer/products/new', icon: 'add_circle_outline' },
    { name: 'My Profile', route: '/manufacturer/profile', icon: 'account_circle' },
  ];

  // Navigation items for pending/resubmit status (could be simpler or just a message)
  // For now, we'll mostly rely on guards to direct to specific pages like 'pending' or 'resubmit'.
  // The layout will be generic, and the content area will show the status-specific page.

  constructor() {}

  toggleSidenav(): void {
    this.isSidenavOpen = !this.isSidenavOpen;
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}