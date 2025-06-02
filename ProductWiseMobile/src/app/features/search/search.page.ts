import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { LoadingController, NavController } from '@ionic/angular';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError, tap } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';
import { Category, Product } from '../../core/models/product.model';
import { HttpParams } from '@angular/common/http';

@Component({
  selector: 'app-search',
  templateUrl: './search.page.html',
  styleUrls: ['./search.page.scss'],
  standalone: false // This should be false if this page is part of a module
})
export class SearchPage implements OnInit, OnDestroy {
  searchTerm: string = '';
  products: Product[] = [];
  isLoading: boolean = false;
  searchAttempted: boolean = false; // To know if a search has been made

  private searchSubject = new Subject<string>();
  private searchSubscription!: Subscription;

  // For pagination (implement later)
  // currentPage = 1;
  // pageSize = 10;
  // totalProducts = 0;
  // totalPages = 0;

  constructor(
    private apiService: ApiService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private navCtrl: NavController
  ) {}

  ngOnInit() {
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(500), // Wait for 500ms pause in events
      distinctUntilChanged(), // Only emit if value has changed
      tap(() => {
        this.isLoading = true;
        this.searchAttempted = true;
        this.products = []; // Clear previous results for a new search term
        // this.currentPage = 1; // Reset pagination for new search
      }),
      switchMap((term: string) => {
        if (!term.trim()) {
          this.isLoading = false;
          return []; // Return empty observable if search term is empty
        }
        let params = new HttpParams().set('keyword', term);
        // params = params.set('page', this.currentPage.toString());
        // params = params.set('pageSize', this.pageSize.toString());
        return this.apiService.get<{ products: Product[], count: number, pages: number }>('/products', params)
          .pipe(
            catchError(err => {
              console.error('Search error:', err);
              this.isLoading = false;
              // Handle error display if needed
              return []; // Return empty on error to clear results
            })
          );
      })
    ).subscribe(response => {
      this.isLoading = false;
      if (response && response.products) {
        this.products = response.products;
        // this.totalProducts = response.count;
        // this.totalPages = response.pages;
      } else {
        this.products = []; // Ensure products array is empty if no results or error
      }
    });
  }

  onSearchInput(event: any) {
    const term = event.target.value;
    this.searchSubject.next(term);
  }

  onSearchClear() {
    this.searchTerm = '';
    this.products = [];
    this.isLoading = false;
    this.searchAttempted = false;
    // this.currentPage = 1;
    // this.totalPages = 0;
    // this.totalProducts = 0;
    this.searchSubject.next(''); // Trigger an empty search to clear results
  }

  viewProductDetail(productId: string) {
    // Navigate to the existing product detail page route
    this.router.navigate(['/tabs/product-detail', productId]);
  }

  getProductImage(product: Product): string {
    if (product.images && product.images.length > 0 && product.images[0].url) {
      return product.images[0].url;
    }
    return 'assets/placeholder-image.png'; // Ensure you have this
  }
  getCategoryName(category: Category | string | undefined | null): string | null {
    if (category && typeof category !== 'string') {
      return category.name;
    }
    return null; // Or an empty string, or 'N/A' if you prefer
  }

  // loadMoreData(event: any) { // For infinite scroll
  //   if (this.currentPage >= this.totalPages) {
  //     event.target.complete();
  //     event.target.disabled = true;
  //     return;
  //   }

  //   this.currentPage++;
  //   this.isLoading = true; // Or a different loading state for infinite scroll

  //   let params = new HttpParams().set('keyword', this.searchTerm);
  //   params = params.set('page', this.currentPage.toString());
  //   params = params.set('pageSize', this.pageSize.toString());

  //   this.apiService.get<{ products: Product[], count: number, pages: number }>('/products', params)
  //     .subscribe(response => {
  //       this.products = [...this.products, ...response.products];
  //       this.isLoading = false;
  //       event.target.complete();
  //       if (this.currentPage >= this.totalPages) {
  //         event.target.disabled = true;
  //       }
  //     }, err => {
  //       console.error('Error loading more data:', err);
  //       this.isLoading = false;
  //       event.target.complete();
  //     });
  // }

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }
}