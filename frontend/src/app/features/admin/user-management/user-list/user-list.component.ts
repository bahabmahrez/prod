// src/app/features/admin/user-management/user-list/user-list.component.ts
import { Component, OnInit, ViewChild, AfterViewInit, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';

import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatSortModule, Sort, MatSort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
// import { ToastrService } from 'ngx-toastr';

import { AdminService, UserListResponse } from '../../../../core/services/admin.service'; // Assuming UserListResponse is defined if backend changes
import { User } from '../../../../core/models/user.model';
import { finalize, tap, catchError, of, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-user-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatTooltipModule,
    DatePipe
  ],
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.scss']
})
export class UserListComponent implements OnInit, AfterViewInit {
  private adminService = inject(AdminService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  // private toastr = inject(ToastrService);

  displayedColumns: string[] = ['username', 'email', 'role', 'isActive', 'createdAt', 'actions'];
  dataSource = new MatTableDataSource<User>([]);
  isLoading = true;

  filterForm: FormGroup;
  userRoles = [
    { value: 'consumer', viewValue: 'Consumer' },
    { value: 'manufacturer', viewValue: 'Manufacturer' },
    { value: 'admin', viewValue: 'Admin' }
  ];
  activeStatuses = [
    { value: 'true', viewValue: 'Active' },
    { value: 'false', viewValue: 'Inactive' }
  ];

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor() {
    this.filterForm = this.fb.group({
      keyword: [''],
      role: [''],    // Default to all roles
      isActive: [''] // Default to all statuses (true, false, or empty for all)
    });
  }

  ngOnInit(): void {
    this.loadUsers();
    this.filterForm.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
      tap(() => this.applyClientSideFilters())
    ).subscribe();
  }

  ngAfterViewInit(): void {
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;

    // Custom filter predicate for MatTableDataSource
    this.dataSource.filterPredicate = (data: User, filter: string): boolean => {
      const searchString = JSON.parse(filter) as { keyword: string, role: string, isActive: string };
      const keywordMatch = !searchString.keyword ||
                           (data.username.toLowerCase().includes(searchString.keyword)) ||
                           (data.email.toLowerCase().includes(searchString.keyword)) ||
                           (data.firstName?.toLowerCase().includes(searchString.keyword)) ||
                           (data.lastName?.toLowerCase().includes(searchString.keyword));

      const roleMatch = !searchString.role || data.role === searchString.role;
      const isActiveMatch = searchString.isActive === '' || String(data.isActive) === searchString.isActive;

      return keywordMatch && roleMatch && isActiveMatch;
    };
  }

  loadUsers(): void {
    this.isLoading = true;
    // AdminService.getUsers() might accept pagination/sort params even if backend doesn't use them yet.
    // For client-side, we fetch ALL users matching basic backend filters (if any).
    // Your backend getAllUsersAdmin handles role, isActive (boolean), keyword.
    const backendFilters: { role?: string; isActive?: boolean | 'all'; keyword?: string } = {};
    const formValues = this.filterForm.getRawValue(); // Use getRawValue if some controls can be disabled

    // Build filters for backend if they are more efficient there.
    // For now, we fetch broadly and filter client-side.
    // If we were to send filters to backend:
    // if (formValues.keyword) backendFilters.keyword = formValues.keyword;
    // if (formValues.role) backendFilters.role = formValues.role;
    // if (formValues.isActive !== '') backendFilters.isActive = formValues.isActive === 'true';

    this.adminService.getUsers(1, 9999, 'createdAt_desc', backendFilters) // Fetch all, then client-side paginate
      .pipe(
        tap(users => {
          this.dataSource.data = users;
          this.applyClientSideFilters(); // Apply initial filters from form
        }),
        catchError(err => {
          console.error('Error loading users', err);
          // this.toastr.error('Failed to load users.', 'Error');
          this.dataSource.data = [];
          return of([]);
        }),
        finalize(() => this.isLoading = false)
      ).subscribe();
  }

  applyClientSideFilters(): void {
    const { keyword, role, isActive } = this.filterForm.value;
    this.dataSource.filter = JSON.stringify({
      keyword: keyword?.trim().toLowerCase() || '',
      role: role || '',
      isActive: isActive || ''
    });

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  editUser(userId: string): void {
    this.router.navigate(['/admin/users/edit', userId]);
  }

  toggleUserStatus(user: User): void {
    const action = user.isActive ? 'deactivate' : 'reactivate';
    if (!confirm(`Are you sure you want to ${action} user "${user.username || user.email}"?`)) {
      return;
    }

    const newStatus = !user.isActive;
    // Optimistic update for UI feel can be done here before API call

    this.adminService.updateUser(user._id, { isActive: newStatus })
      .subscribe({
        next: (updatedUser) => {
          // this.toastr.success(`User "${updatedUser.username || updatedUser.email}" ${action}d.`, 'Success');
          console.log(`User "${updatedUser.username || updatedUser.email}" ${action}d.`);
          // Update the user in the dataSource for immediate UI feedback
          const index = this.dataSource.data.findIndex(u => u._id === updatedUser._id);
          if (index > -1) {
            const updatedData = [...this.dataSource.data]; // Create new array for change detection
            updatedData[index] = { ...updatedData[index], ...updatedUser };
            this.dataSource.data = updatedData;
          }
        },
        error: (err) => {
          console.error(`Error ${action}ing user`, err);
          // this.toastr.error(err.error?.message || `Failed to ${action} user.`, 'Error');
          // Potentially revert optimistic update here
        }
      });
  }
}