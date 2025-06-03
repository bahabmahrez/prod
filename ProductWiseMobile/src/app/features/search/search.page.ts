import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core'; // Added ViewChild
import { Router } from '@angular/router';
import { LoadingController, NavController, IonContent } from '@ionic/angular'; // Added IonContent
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError, tap } from 'rxjs/operators';
import { ApiService } from '../../core/services/api.service';
import { Category, Product } from '../../core/models/product.model';
import { HttpParams } from '@angular/common/http';

@Component({
  selector: 'app-search',
  templateUrl: './search.page.html',
  styleUrls: ['./search.page.scss'],
  standalone: false, // This should be false if this page is part of a module (keep as is)
  // standalone: false // This should be false if this page is part of a module (keep as is)
})
export class SearchPage implements OnInit, OnDestroy {
  @ViewChild(IonContent, { static: false })
  content!: IonContent; // For scrolling to top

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
    private loadingCtrl: LoadingController, // Keep if you plan to use custom loading indicators
    private navCtrl: NavController         // Keep if used for specific navigation patterns
  ) {}

  ngOnInit() {
    this.searchSubscription = this.searchSubject.pipe(
      debounceTime(500),
      distinctUntilChanged(),
      tap(() => {
        // Only set loading and attempted if there's an actual search term
        if (this.searchTerm && this.searchTerm.trim() !== '') {
          this.isLoading = true;
          this.searchAttempted = true;
          this.products = []; // Clear previous results for a new search term
        } else {
          // If search term is cleared (e.g. by backspace), reset state
          this.products = [];
          this.isLoading = false;
          this.searchAttempted = false; // Or true if you want to show "no results" for empty
        }
        // this.currentPage = 1; // Reset pagination for new search
      }),
      switchMap((term: string) => {
        if (!term.trim()) {
          this.isLoading = false; // Ensure loading is false if term is empty
          this.searchAttempted = true; // Consider if empty search counts as attempt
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
              this.products = []; // Clear products on error
              // Handle error display if needed
              return []; // Return empty on error
            })
          );
      })
    ).subscribe(response => {
      this.isLoading = false;
      if (response && response.products) {
        this.products = response.products;
        // this.totalProducts = response.count;
        // this.totalPages = response.pages;
      } else if (this.searchTerm && this.searchTerm.trim() !== '') {
        // If response is empty but a search term was provided (e.g. API returned empty array for valid term)
        this.products = [];
      }
      // If search term is empty, products should already be empty from tap/switchMap
    });
  }

  /**
   * Ionic lifecycle hook that is fired when the component routing to is about to animate into view.
   * Use this to reset the page to its initial state.
   */
  ionViewWillEnter() {
    console.log('SearchPage ionViewWillEnter - Resetting to initial state');
    this.resetToInitialState();
  }

  /**
   * Resets the search page to its initial state.
   */
  private resetToInitialState() {
    this.searchTerm = '';
    this.products = [];
    this.isLoading = false;
    this.searchAttempted = false; // Reset this so "no results" doesn't show initially
    this.searchSubject.next('');

    // Reset scroll position to the top
    if (this.content) {
      this.content.scrollToTop(0); // 0ms animation duration
    }
  }

  onSearchInput(event: any) {
    // For ion-searchbar, event.detail.value is common, for input event.target.value
    const term = event.target?.value ?? event.detail?.value ?? '';
    this.searchTerm = term; // Keep searchTerm in sync
    this.searchSubject.next(term);
  }

  onSearchClear() {
    // this.searchTerm = ''; // Will be set by resetToInitialState via searchSubject
    // this.products = [];
    // this.isLoading = false;
    // this.searchAttempted = false;
    // // this.currentPage = 1;
    // // this.totalPages = 0;
    // // this.totalProducts = 0;
    
    // Simply call reset to ensure consistency, or directly manage state
    // Calling resetToInitialState is more robust if that contains all reset logic
    this.resetToInitialState(); // This will also handle searchSubject.next('')
                                // and update searchTerm
  }

  viewProductDetail(productId: string) {
    this.router.navigate(['/tabs/product-detail', productId]);
  }

  getProductImage(product: Product): string {
    if (product.images && product.images.length > 0 && product.images[0].url) {
      return product.images[0].url;
    }
    return 'assets/placeholder-image.png';
  }

  getCategoryName(category: Category | string | undefined | null): string | null {
    if (category && typeof category !== 'string') {
      return category.name;
    }
    return null;
  }

  // loadMoreData(event: any) { ... } // Keep commented if not used

  ngOnDestroy() {
    if (this.searchSubscription) {
      this.searchSubscription.unsubscribe();
    }
  }
}