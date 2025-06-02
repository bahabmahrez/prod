import { Component, Input, OnInit, inject } from '@angular/core'; // Add OnInit, inject
import { ActivatedRoute } from '@angular/router'; // Add ActivatedRoute

@Component({
  selector: 'app-placeholder',
  standalone: true,
  imports: [],
  template: `
    <div style="padding: 20px; border: 1px dashed #ccc; margin: 20px 0; text-align: center;">
      <h2>{{ componentTitle || 'Page Under Construction' }}</h2>
      <p>This page will be implemented soon.</p>
    </div>
  `,
  styles: []
})
export class PlaceholderComponent implements OnInit { // Implement OnInit
  @Input() pageTitle?: string; // Keep this if you want to pass it directly
  componentTitle?: string;

  private route = inject(ActivatedRoute); // Inject ActivatedRoute

  ngOnInit(): void {
    // Prioritize direct input, then route data, then default
    this.componentTitle = this.pageTitle || this.route.snapshot.data['pageTitle'] || 'Page Under Construction';
  }
}