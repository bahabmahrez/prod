import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { ApiService } from './api.service';
import { Manufacturer } from '../models/manufacturer.model'; 
import { User } from '../models/user.model';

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
 }

 export interface NotificationSummary {
  _id: string;
  message: string;
  type: string;
  createdAt: Date;
  relatedEntity?: { id: string; modelType: string };
}
export interface AdminNotification extends NotificationSummary { 
  isRead: boolean;
 }
export interface NotificationListResponse {
  notifications: AdminNotification[];
  unreadCount: number;  
  totalCount: number;  
}
export interface UserListResponse {
  users: User[];  
  count?: number; 
}
export interface UserDetailResponse {
  user: User;
  manufacturerProfile?: Manufacturer | null;  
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

  getRecentPendingManufacturers(limit: number = 5): Observable<{manufacturers: Manufacturer[], count: number}> {  
    const params = new HttpParams()
      .set('status', 'pending')
      .set('limit', limit.toString())
      .set('sortBy', 'createdAt')  
      .set('order', 'desc');       

     return this.apiService.get<{manufacturers: Manufacturer[], count: number}>(`/admin/manufacturers`, params);
  }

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
    sortBy: string = 'createdAt_desc',  
    filters: { isRead?: boolean | 'all'; type?: string } = {}
  ): Observable<NotificationListResponse> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());  

    if (sortBy) {
      params = params.set('sortBy', sortBy);
    }
    if (filters.type) {
      params = params.set('type', filters.type);
    }
    if (typeof filters.isRead === 'boolean') {
      params = params.set('isRead', String(filters.isRead));
    }
 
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
  ): Observable<User[]> {  
    let params = new HttpParams()
      .set('page', page.toString())  
      .set('pageSize', pageSize.toString());

    if (sortBy) {
      params = params.set('sortBy', sortBy);  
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
 
    return this.apiService.get<User[]>('/admin/users', params);
  }

  getUserById(userId: string): Observable<UserDetailResponse> {  
    return this.apiService.get<UserDetailResponse>(`/admin/users/${userId}`);
  }

  updateUser(userId: string, userData: Partial<Pick<User, 'firstName' | 'lastName' | 'username' | 'email' | 'role' | 'isActive'>>): Observable<User> {
    // Send only fields admin can update.
    return this.apiService.put<User>(`/admin/users/${userId}`, userData);
  }

  softDeleteUser(userId: string): Observable<{ message: string }> {
    return this.apiService.delete<{ message: string }>(`/admin/users/${userId}`);
  }
}