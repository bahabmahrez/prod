// src/app/features/admin/dashboard/dashboard.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list'; // Or use CSS Grid
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, forkJoin, of } from 'rxjs';
import { catchError, finalize, map, tap } from 'rxjs/operators';

import { AuthService, CurrentUser } from '../../../core/services/auth.service';
import { AdminService, AdminDashboardStats, NotificationSummary } from '../../../core/services/admin.service'; // Import AdminService and types
import { Manufacturer } from '../../../core/models/manufacturer.model';
// import { ToastrService } from 'ngx-toastr';

interface DashboardStatCard {
  title: string;
  value: string | number;
  icon: string;
  colorClass: string;
  routerLink?: string;
  queryParams?: object;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatGridListModule,
    MatIconModule,
    MatButtonModule,
    MatListModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  private authService = inject(AuthService);
  private adminService = inject(AdminService);
  // private toastr = inject(ToastrService);

  currentUser$: Observable<CurrentUser | null> = this.authService.currentUser$;
  isLoading = true;

  statCards: DashboardStatCard[] = [];
  recentPendingManufacturers: Manufacturer[] = [];
  recentNotifications: NotificationSummary[] = [];
  unreadNotificationTotal = 0;

  constructor() { }

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.isLoading = true;

    const stats$ = this.adminService.getDashboardStats().pipe(
      catchError(err => {
        console.error("Error loading dashboard stats", err);
        // this.toastr.error("Could not load dashboard statistics.", "Error");
        return of(null); // Return null or a default stats object on error
      })
    );

    const pendingManufacturers$ = this.adminService.getRecentPendingManufacturers(5).pipe(
      map(response => response.manufacturers), // We just need the array of manufacturers
      catchError(err => {
        console.error("Error loading pending manufacturers", err);
        // this.toastr.error("Could not load pending manufacturers.", "Error");
        return of([]); // Return empty array on error
      })
    );

    const notifications$ = this.adminService.getRecentUnreadNotifications(5).pipe(
      tap(response => this.unreadNotificationTotal = response.unreadCount),
      map(response => response.notifications), // We just need the array of notifications
      catchError(err => {
        console.error("Error loading recent notifications", err);
        // this.toastr.error("Could not load recent notifications.", "Error");
        return of([]); // Return empty array on error
      })
    );

    forkJoin({
      stats: stats$,
      pendingManufacturers: pendingManufacturers$,
      notifications: notifications$
    }).pipe(
      finalize(() => this.isLoading = false)
    ).subscribe(({ stats, pendingManufacturers, notifications }) => {
      if (stats) {
        this.populateStatCards(stats);
      } else {
        // Handle case where stats failed to load but other calls might succeed
        this.statCards = [{ title: 'Stats Error', value: 'N/A', icon: 'error_outline', colorClass: 'bg-red' }];
      }
      this.recentPendingManufacturers = pendingManufacturers;
      this.recentNotifications = notifications;
    });
  }

  private populateStatCards(stats: AdminDashboardStats): void {
    this.statCards = [
      { title: 'Total Users', value: stats.users.total, icon: 'people_alt', colorClass: 'bg-blue', routerLink: '/admin/users' },
      { title: 'Total Products', value: stats.products.total, icon: 'inventory_2', colorClass: 'bg-green', routerLink: '/admin/products' },
      { title: 'Pending Verifications', value: stats.manufacturersVerification.pending, icon: 'pending_actions', colorClass: 'bg-orange', routerLink: '/admin/manufacturer-verification', queryParams: {status: 'pending'}},
      { title: 'Approved Manufacturers', value: stats.manufacturersVerification.approved, icon: 'verified_user', colorClass: 'bg-teal', routerLink: '/admin/manufacturer-verification', queryParams: {status: 'approved'}},
      { title: 'Total Categories', value: stats.categories.total, icon: 'category', colorClass: 'bg-purple', routerLink: '/admin/categories' },
      { title: 'Unread Notifications', value: this.unreadNotificationTotal, icon: 'notification_important', colorClass: 'bg-red', routerLink: '/admin/notifications' }
    ];
  }

   getContactInfo(manufacturer: Manufacturer): string {
    if (typeof manufacturer.userAccount === 'object' && manufacturer.userAccount !== null) {
      return manufacturer.userAccount.email || manufacturer.userAccount.username || 'N/A';
    }
    return manufacturer.companyEmail || 'N/A';
  }
}