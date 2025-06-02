import { Component } from '@angular/core';
import { RouterLink } from '@angular/router'; // Import RouterLink
import { MatButtonModule } from '@angular/material/button'; // Optional: for a Material styled button

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink, MatButtonModule], // Add RouterLink and MatButtonModule
  templateUrl: './not-found.component.html',
  styleUrls: ['./not-found.component.scss']
})
export class NotFoundComponent {}