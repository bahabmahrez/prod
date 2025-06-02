// src/app/app.component.ts
import { Component, OnInit, inject } from '@angular/core'; // Import OnInit, inject
import { RouterOutlet } from '@angular/router';
// import { MatButtonModule } from '@angular/material/button'; // Remove if not testing
import { AuthService } from './core/services/auth.service'; // Import AuthService

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet /*, MatButtonModule*/], // Remove MatButtonModule if done testing
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit { // Implement OnInit
  title = 'ProductWise';
  private authService = inject(AuthService); // Inject AuthService

  ngOnInit(): void {
    // Attempt to load the current user from localStorage token on app init
    this.authService.loadCurrentUser().subscribe({
      next: (user) => {
        if (user) {
          console.log('Session restored for user:', user.email);
          // Potentially navigate based on restored user status if not already on correct page
          // This can get complex, router guards usually handle initial redirection better.
        } else {
          console.log('No active session found or session invalid.');
        }
      },
      error: (err) => {
        console.error('Error loading current user on init:', err);
        // AuthService.loadCurrentUser() already handles logout on error
      }
    });
  }
}