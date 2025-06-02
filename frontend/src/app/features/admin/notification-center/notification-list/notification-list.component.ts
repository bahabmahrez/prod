// src/app/features/admin/notification-center/notification-list/notification-list.component.ts
import { Component, OnInit, ViewChild, AfterViewInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router'; // Router for navigation if needed
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, Sort, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox'; // For marking as read
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar'; // For table loading shade
import { MatTooltipModule } from '@angular/material/tooltip'; // For tooltips
// import { ToastrService } from 'ngx-toastr';

import { AdminService, AdminNotification, NotificationListResponse } from '../../../../core/services/admin.service';
import { finalize, tap, catchError, of, startWith, switchMap } from 'rxjs';
import { ReplaceUnderscorePipe } from '../../../../shared/pipes/replace-underscore.pipe';

@Component({
  selector: 'app-notification-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatTooltipModule,
    ReplaceUnderscorePipe,
    DatePipe
  ],
  templateUrl: './notification-list.component.html',
  styleUrls: ['./notification-list.component.scss']
})
export class NotificationListComponent implements OnInit, AfterViewInit {
  private adminService = inject(AdminService);
  private fb = inject(FormBuilder);
  private router = inject(Router); // For navigating to related entities
  // private toastr = inject(ToastrService);

  displayedColumns: string[] = ['isRead', 'message', 'type', 'relatedEntity', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<AdminNotification>([]);
  isLoading = true;
  totalNotifications = 0;
  unreadNotifications = 0;

  filterForm: FormGroup;
  notificationTypes: string[] = ['new_manufacturer_registration', 'product_report', 'review_report']; // Add more as they exist
  readStatuses = [
    { value: 'all', viewValue: 'All Statuses' },
    { value: 'true', viewValue: 'Read' },
    { value: 'false', viewValue: 'Unread' }
  ];

  // Initial pagination and sort settings
  currentPage = 0; // MatPaginator is 0-indexed
  pageSize = 10;
  currentSortColumn: string = 'createdAt';
  currentSortDirection: 'asc' | 'desc' = 'desc';

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor() {
    this.filterForm = this.fb.group({
      isRead: ['false'], // Default to show unread
      type: ['']    // Default to all types
    });
  }

  ngOnInit(): void {
    // Filter changes trigger data reload
    this.filterForm.valueChanges.pipe(
      startWith(this.filterForm.value), // Trigger initial load with default filters
      tap(() => {
        if (this.paginator) this.paginator.pageIndex = 0; // Reset paginator on filter change
        this.currentPage = 0;
      }),
      // debounceTime(300), // Optional: add debounce if filters are complex/typed
      switchMap(filters => {
        this.isLoading = true;
        const sortBy = `${this.currentSortColumn}_${this.currentSortDirection}`;
        const apiFilters: { isRead?: boolean | 'all'; type?: string } = {};
        if (filters.type) apiFilters.type = filters.type;
        if (filters.isRead !== 'all') apiFilters.isRead = filters.isRead === 'true';

        return this.adminService.getAdminNotifications(
          this.currentPage + 1,
          this.pageSize,
          sortBy,
          apiFilters
        ).pipe(
          catchError(err => {
            console.error('Error loading notifications', err);
            // this.toastr.error('Failed to load notifications.', 'Error');
            return of({ notifications: [], unreadCount: 0, totalCount: 0 } as NotificationListResponse);
          }),
          finalize(() => this.isLoading = false)
        );
      })
    ).subscribe((response: NotificationListResponse) => {
      this.dataSource.data = response.notifications;
      this.totalNotifications = response.totalCount;
      this.unreadNotifications = response.unreadCount; // Update unread count
    });
  }

  ngAfterViewInit(): void {
    if (this.sort && this.paginator) {
      // Initial sort setup
      this.sort.active = this.currentSortColumn;
      this.sort.direction = this.currentSortDirection;
      this.dataSource.sort = this.sort; // Important for client-side sorting if not using server-side

      // Subscribe to sort changes for server-side sorting
      this.sort.sortChange.subscribe((sortEvent: Sort) => {
        this.currentSortColumn = sortEvent.active;
        this.currentSortDirection = sortEvent.direction as 'asc' | 'desc';
        this.paginator.pageIndex = 0; // Reset to first page
        this.currentPage = 0;
        // Trigger reload via filterForm.valueChanges or call load manually if needed
        this.filterForm.updateValueAndValidity({ emitEvent: true }); // Re-trigger observable
      });

      // Subscribe to page changes for server-side pagination
      this.paginator.page.subscribe((pageEvent: PageEvent) => {
        this.currentPage = pageEvent.pageIndex;
        this.pageSize = pageEvent.pageSize;
        // Re-trigger observable
        this.filterForm.updateValueAndValidity({ emitEvent: true });
      });
    }
  }

  toggleReadStatus(notification: AdminNotification): void {
    const newReadStatus = !notification.isRead;
    this.adminService.updateNotificationStatus(notification._id, newReadStatus)
      .subscribe({
        next: (updatedNotification) => {
          // this.toastr.success(`Notification marked as ${newReadStatus ? 'read' : 'unread'}.`, 'Status Updated');
          // Update local data for immediate UI feedback
          const index = this.dataSource.data.findIndex(n => n._id === updatedNotification._id);
          if (index > -1) {
            const updatedData = [...this.dataSource.data];
            updatedData[index] = { ...updatedData[index], ...updatedNotification }; // Spread to keep other props
            this.dataSource.data = updatedData;
          }
          // Re-fetch or update unread count
          if (newReadStatus) this.unreadNotifications--; else this.unreadNotifications++;
        },
        error: (err) => {
          console.error('Error updating notification status', err);
          // this.toastr.error('Failed to update notification status.', 'Error');
        }
      });
  }

  markAllAsRead(): void {
    if (!confirm('Are you sure you want to mark all unread notifications as read?')) return;

    this.adminService.markAllNotificationsAsRead()
      .subscribe({
        next: () => {
          // this.toastr.success('All notifications marked as read.', 'Success');
          // Refresh the list or update local data
          this.unreadNotifications = 0;
          this.dataSource.data = this.dataSource.data.map(n => ({ ...n, isRead: true }));
          // Optionally re-trigger filter to reload from server if current filter is "unread"
           if (this.filterForm.get('isRead')?.value === 'false') {
             this.filterForm.get('isRead')?.setValue('all'); // Switch to all to see them or 'true'
           } else {
            this.filterForm.updateValueAndValidity({ emitEvent: true }); // Re-trigger current view
           }
        },
        error: (err) => {
          console.error('Error marking all as read', err);
          // this.toastr.error('Failed to mark all notifications as read.', 'Error');
        }
      });
  }

  navigateToRelatedEntity(notification: AdminNotification): void {
    if (notification.relatedEntity && notification.relatedEntity.id && notification.relatedEntity.modelType) {
      const entityId = notification.relatedEntity.id;
      let path = '';
      switch (notification.relatedEntity.modelType) {
        case 'Manufacturer':
          path = `/admin/manufacturer-verification/${entityId}`;
          break;
        case 'Product':
          // Assuming you have an admin product detail view, e.g., /admin/products/view/:id
          path = `/admin/products/edit/${entityId}`; // Or a view-only path
          break;
        case 'User':
          path = `/admin/users/edit/${entityId}`; // Or a view-only path
          break;
        // Add more cases as needed
        default:
          console.warn('No navigation path defined for entity type:', notification.relatedEntity.modelType);
          return;
      }
      this.router.navigate([path]);
    } else {
      console.warn('Notification has no actionable related entity.');
    }
  }
}