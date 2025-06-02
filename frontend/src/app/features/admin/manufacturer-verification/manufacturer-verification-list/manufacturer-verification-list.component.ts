// src/app/features/admin/manufacturer-verification/manufacturer-verification-list.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router'; // Import Router for navigation
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select'; // For status filter
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms'; // For filter form
import { Observable, Subject, debounceTime, distinctUntilChanged, switchMap, tap } from 'rxjs';

import { Manufacturer } from '../../../../core/models/manufacturer.model';
import { ApiService } from '../../../../core/services/api.service';
// import { ToastrService } from 'ngx-toastr';

interface PopulatedUserAccount { // A more specific type for the populated user details
  _id: string; // Usually the ID is also populated
  firstName?: string;
  lastName?: string;
  username?: string;
  email?: string;
  // Add other fields from User model that your backend populates
  // isActive?: boolean;
  // role?: string;
}
interface ManufacturerWithUserDetails extends Omit<Manufacturer, 'userAccount'> {
  userAccount: PopulatedUserAccount; // <--- NOW IT'S ALWAYS PopulatedUserAccount
}

@Component({
  selector: 'app-manufacturer-verification-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './manufacturer-verification-list.component.html',
  styleUrls: ['./manufacturer-verification-list.component.scss']
})
export class ManufacturerVerificationListComponent implements OnInit {
  private apiService = inject(ApiService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  // private toastr = inject(ToastrService);

  displayedColumns: string[] = ['companyName', 'contact', 'status', 'submittedDate', 'actions'];
  dataSource: ManufacturerWithUserDetails[] = [];
  isLoading = true;
  totalManufacturers = 0;

  // For server-side pagination, sorting, filtering (optional for now, can be client-side for small datasets)
  // Default to client-side for simplicity, can enhance later
  currentPage = 0;
  pageSize = 10;
  currentSort: Sort = { active: 'createdAt', direction: 'desc' }; // Default sort
  filterForm: FormGroup;

  verificationStatuses = [
    { value: 'pending', viewValue: 'Pending' },
    { value: 'approved', viewValue: 'Approved' },
    { value: 'rejected', viewValue: 'Rejected' },
    { value: 'resubmit_required', viewValue: 'Resubmit Required' }
  ];

  constructor() {
    this.filterForm = this.fb.group({
      keyword: [''],
      status: ['pending'] // Default to show pending applications
    });
  }

  ngOnInit(): void {
    this.loadManufacturers();
    this.filterForm.valueChanges.pipe(
      debounceTime(500),
      distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
      tap(() => this.currentPage = 0) // Reset to first page on filter change
    ).subscribe(() => {
      this.loadManufacturers();
    });
  }

  // manufacturer-verification-list.component.ts
  loadManufacturers(): void {
    this.isLoading = true;
    // Construct query params based on filters, pagination, and sorting
    const filterValues = this.filterForm.value;
    const query: any = {
      page: this.currentPage + 1,
      limit: this.pageSize, // Ensure backend admin controller uses 'limit' or 'pageSize' consistently
      sortBy: this.currentSort.active, // Send separately
      sortOrder: this.currentSort.direction, // Send separately
    };
    if (filterValues.keyword) {
      query.keyword = filterValues.keyword;
    }
    if (filterValues.status) {
      query.status = filterValues.status;
    }
    // Convert query object to query string
    const params = '?' + Object.entries(query)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
      .join('&');

    console.log('Requesting manufacturers with params:', params); // Log params

    this.apiService.get<{ manufacturers: ManufacturerWithUserDetails[], count: number }>(`/admin/manufacturers${params}`)
      .subscribe({
        next: (response) => {
          console.log('Backend Response:', JSON.stringify(response, null, 2)); // <--- ADD THIS
          if (response && response.manufacturers) {
            this.dataSource = response.manufacturers;
            this.totalManufacturers = response.count;
          } else {
            // Handle case where response or response.manufacturers is undefined/null
            console.warn('Received unexpected response structure from backend.');
            this.dataSource = [];
            this.totalManufacturers = 0;
          }
          this.isLoading = false;
        },
        error: (err) => {
          console.error('Error loading manufacturers in component:', err);
          this.dataSource = []; // Clear data on error
          this.totalManufacturers = 0;
          this.isLoading = false;
        }
      });
  }
  applySort(sort: Sort): void {
    this.currentSort = sort;
    this.currentPage = 0; // Reset to first page on sort change
    this.loadManufacturers();
  }

  handlePageEvent(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadManufacturers();
  }

  viewManufacturerDetails(manufacturerId: string): void {
    this.router.navigate(['/admin/manufacturer-verification', manufacturerId]);
  }

  // Helper to get contact info
  getContactInfo(manufacturer: ManufacturerWithUserDetails): string {
    if (manufacturer.userAccount) {
      return manufacturer.userAccount.email || manufacturer.userAccount.username || 'N/A';
    }
    return manufacturer.companyEmail || 'N/A';
  }
}