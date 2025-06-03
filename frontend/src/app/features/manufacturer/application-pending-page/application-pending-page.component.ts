import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService, CurrentUser } from '../../../core/services/auth.service'; 
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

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
  backendUrl = environment.apiUrl.replace('/api', ''); 
  constructor() {}

  ngOnInit(): void {
  }

  getFullDocumentUrl(filePath: string | undefined): string {
    if (!filePath) return '#';
    return filePath.startsWith('http') ? filePath : `${this.backendUrl}${filePath}`;
  }
}