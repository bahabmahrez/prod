// src/app/layouts/admin-layout/admin-layout.component.ts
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
import { MatBadgeModule } from '@angular/material/badge'; // For notification count
// Import a service to fetch notification count if you have one, or do it in dashboard
// import { AdminNotificationService } from '../../core/services/admin-notification.service';

@Component({
  selector: 'app-admin-layout',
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
    MatButtonModule,
    MatBadgeModule // Added
  ],
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})
export class AdminLayoutComponent {
  public authService = inject(AuthService); // Made public for template
  // private adminNotificationService = inject(AdminNotificationService); // If you create this
  currentUser$: Observable<CurrentUser | null> = this.authService.currentUser$;
  currentYear = new Date().getFullYear();
  isSidenavOpen = true;

  // Placeholder for unread notification count - will be fetched by dashboard or dedicated service
  unreadNotificationCount$: Observable<number>; // = this.adminNotificationService.unreadCount$;

  adminNavItems = [
    { name: 'Dashboard', route: '/admin/dashboard', icon: 'admin_panel_settings' },
    { name: 'Verify Manufacturers', route: '/admin/manufacturer-verification', icon: 'fact_check' },
    { name: 'Manage Users', route: '/admin/users', icon: 'manage_accounts' },
    { name: 'Manage Products', route: '/admin/products', icon: 'inventory_2' },
    { name: 'Manage Categories', route: '/admin/categories', icon: 'category' },
    { name: 'Notifications', route: '/admin/notifications', icon: 'notifications' }
  ];

  constructor() {
    // Example: Initialize notification count if you have a dedicated service
    // this.unreadNotificationCount$ = this.adminNotificationService.unreadCount$;
    // this.adminNotificationService.fetchUnreadCount(); // Trigger initial fetch

    // For now, let's use a placeholder observable if no service exists yet
    this.unreadNotificationCount$ = new Observable(subscriber => subscriber.next(0)); // Placeholder
  }

  toggleSidenav(): void {
    this.isSidenavOpen = !this.isSidenavOpen;
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}