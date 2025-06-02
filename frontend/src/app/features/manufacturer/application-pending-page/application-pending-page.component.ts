// src/app/features/manufacturer/application-pending-page/application-pending-page.component.ts
import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService, CurrentUser } from '../../../core/services/auth.service'; // Adjust path
import { Observable } from 'rxjs';
import { ManufacturerDocument } from '../../../core/models/manufacturer.model'; // Adjust path
import { environment } from '../../../../environments/environment'; // For document links

@Component({
  selector: 'app-application-pending-page',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatListModule,
    MatIconModule,
    MatDividerModule
  ],
  templateUrl: './application-pending-page.component.html',
  styleUrls: ['./application-pending-page.component.scss']
})
export class ApplicationPendingPageComponent implements OnInit {
  private authService = inject(AuthService);
  currentUser$: Observable<CurrentUser | null> = this.authService.currentUser$;
  backendUrl = environment.apiUrl.replace('/api', ''); // To construct full document URLs

  constructor() {}

  ngOnInit(): void {
    // Data is primarily driven by the currentUser$ observable from AuthService
    // No specific API call needed here if AuthService.loadCurrentUser() already fetched it.
    // If details are extensive and not in CurrentUser, you might fetch from /api/manufacturers/me here.
  }

  getFullDocumentUrl(filePath: string | undefined): string {
    if (!filePath) return '#';
    // Backend stores relative path like /uploads/documents/filename.pdf
    // We need to prepend the backend base URL if it's not already a full URL.
    return filePath.startsWith('http') ? filePath : `${this.backendUrl}${filePath}`;
  }
}