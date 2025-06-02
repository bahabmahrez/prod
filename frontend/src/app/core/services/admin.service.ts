import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { ApiService } from './api.service';
import { Manufacturer } from '../models/manufacturer.model'; // Assuming ManufacturerWithUserDetails is not needed for summary
import { User } from '../models/user.model';

// Define an interface for the stats payload from the backend
export interface AdminDashboardStats {
  users: {
    total: number;
    consumers: number;
    manufacturers: number;
  };
  manufacturersVerification: {
    pending: number;
    approved: number;
  };
  products: {
    total: number;
    active: number;
  };
  categories: {
    total: number;
  };
  notifications: {
    unread: number;
  };
  // Add other stats your backend provides
}

// Define an interface for a summary notification (if needed)
export interface NotificationSummary {
  _id: string;
  message: string;
  type: string;
  createdAt: Date;
  relatedEntity?: { id: string; modelType: string };
}
export interface AdminNotification extends NotificationSummary { // Or a more detailed Notification model
  isRead: boolean;
  // Potentially other fields if backend sends more for the full list
}
export interface NotificationListResponse {
  notifications: AdminNotification[];
  unreadCount: number; // Still useful to display
  totalCount: number; // For paginator
  // page: number; // If backend provides these
  // pages: number;
}
export interface UserListResponse {
  users: User[]; // Backend adminController.getAllUsersAdmin returns User[] directly, not nested.
                 // If backend changes to { users: [], count: ...}, update this interface.
  count?: number; // Optional, if backend provides total count for pagination
  // page?: number;
  // pages?: number;
}
export interface UserDetailResponse {
  user: User;
  manufacturerProfile?: Manufacturer | null; // If user is a manufacturer
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private apiService = inject(ApiService);

  constructor() { }

  getDashboardStats(): Observable<AdminDashboardStats> {
    return this.apiService.get<AdminDashboardStats>('/admin/dashboard-stats');
  }

  getRecentPendingManufacturers(limit: number = 5): Observable<{manufacturers: Manufacturer[], count: number}> { // Match backend response
    const params = new HttpParams()
      .set('status', 'pending')
      .set('limit', limit.toString())
      .set('sortBy', 'createdAt') // Assuming backend takes separate sortBy/sortOrder or combined
      .set('order', 'desc');      // Adjust if backend takes combined `createdAt_desc`

    // Ensure this matches the expected response structure from your backend admin controller
    return this.apiService.get<{manufacturers: Manufacturer[], count: number}>(`/admin/manufacturers`, params);
  }

  // Gets a few recent unread notifications for dashboard summary
  getRecentUnreadNotifications(limit: number = 5): Observable<{notifications: NotificationSummary[], unreadCount: number}> {
    const params = new HttpParams()
      .set('isRead', 'false')
      .set('limit', limit.toString())
      .set('sortBy', 'createdAt')
      .set('order', 'desc');
    return this.apiService.get<{notifications: NotificationSummary[], unreadCount: number}>('/admin/notifications', params);
  }
  getAdminNotifications(
    page: number = 1,
    pageSize: number = 10,
    sortBy: string = 'createdAt_desc', // e.g., 'createdAt_desc' or 'isRead_asc'
    filters: { isRead?: boolean | 'all'; type?: string } = {}
  ): Observable<NotificationListResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString()); // Use pageSize to match backend

    if (sortBy) {
      params = params.set('sortBy', sortBy);
    }
    if (filters.type) {
      params = params.set('type', filters.type);
    }
    if (typeof filters.isRead === 'boolean') {
      params = params.set('isRead', String(filters.isRead));
    }
    // If filters.isRead is 'all' or undefined, no isRead param is sent, backend should return all.

    // Backend /api/admin/notifications needs to return totalCount for pagination
    // and unreadCount if you want to display it on this page too.
    return this.apiService.get<NotificationListResponse>('/admin/notifications', params);
  }

  updateNotificationStatus(notificationId: string, isRead: boolean): Observable<AdminNotification> {
    return this.apiService.put<AdminNotification>(`/admin/notifications/${notificationId}`, { isRead });
  }

  markAllNotificationsAsRead(): Observable<{ message: string }> {
    return this.apiService.put<{ message: string }>('/admin/notifications/mark-all-read', {});
  }
  getUsers(
    page: number = 1,
    pageSize: number = 10,
    sortBy: string = 'createdAt_desc',
    filters: { role?: string; isActive?: boolean | 'all'; keyword?: string } = {}
  ): Observable<User[]> { // Backend currently returns User[] directly
                          // If backend changes to return UserListResponse, update this return type
    let params = new HttpParams()
      .set('page', page.toString()) // Assuming backend supports these even if not using them for User[] response
      .set('pageSize', pageSize.toString());

    if (sortBy) {
      params = params.set('sortBy', sortBy); // e.g., 'createdAt_desc'
    }
    if (filters.keyword) {
      params = params.set('keyword', filters.keyword);
    }
    if (filters.role) {
      params = params.set('role', filters.role);
    }
    if (typeof filters.isActive === 'boolean') {
      params = params.set('isActive', String(filters.isActive));
    }
    // Backend GET /api/admin/users needs to handle these params.
    // Currently, your backend getAllUsersAdmin handles role, isActive, keyword, but not full pagination/sorting.
    // For now, this will pass the params, backend will use what it can.
    return this.apiService.get<User[]>('/admin/users', params);
  }

  getUserById(userId: string): Observable<UserDetailResponse> { // Backend returns { user, manufacturerProfile }
    return this.apiService.get<UserDetailResponse>(`/admin/users/${userId}`);
  }

  updateUser(userId: string, userData: Partial<Pick<User, 'firstName' | 'lastName' | 'username' | 'email' | 'role' | 'isActive'>>): Observable<User> {
    // Send only fields admin can update.
    return this.apiService.put<User>(`/admin/users/${userId}`, userData);
  }

  // toggleUserStatus is essentially covered by updateUser if you send { isActive: ... }
  // The backend deleteUserAdmin also sets isActive: false.
  // If you want a dedicated "delete" that soft-deletes:
  softDeleteUser(userId: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(`/admin/users/${userId}`);
  }
}