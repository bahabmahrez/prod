import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router'; // Import RouterLink and RouterLinkActive
import { MatToolbarModule } from '@angular/material/toolbar'; // Example: Using Material Toolbar for header
import { MatButtonModule } from '@angular/material/button';   // Example: Using Material Button

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,         // Add RouterLink
    RouterLinkActive,   // Add RouterLinkActive
    MatToolbarModule,   // Example
    MatButtonModule     // Example
  ],
  templateUrl: './public-layout.component.html',
  styleUrls: ['./public-layout.component.scss']
})
export class PublicLayoutComponent {
  currentYear = new Date().getFullYear();
}