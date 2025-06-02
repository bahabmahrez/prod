import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { LoadingController, ToastController, AlertController } from '@ionic/angular';
import { ApiService } from '../../core/services/api.service';
import { Review } from '../../core/models/review.model'; // Your existing Review model
// We might need a slightly different Review structure if the backend populates product differently here
// For now, assume Review model might have a product object with at least a name and _id.
import { Product } from '../../core/models/product.model';

// Define a type for reviews that include populated product info (name, image)
export interface ReviewWithProductInfo extends Review {
  product: Product | string; // If backend populates product partially or fully
}


@Component({
  selector: 'app-my-reviews',
  templateUrl: './my-reviews.page.html',
  styleUrls: ['./my-reviews.page.scss'],
  standalone: false // This should be false if this page is part of a module
})
export class MyReviewsPage implements OnInit {
  myReviews: Review[] = []; // Use the extended type
  isLoading = false;
  errorMessage: string | null = null;

  constructor(
    private apiService: ApiService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController // For delete confirmation
  ) {}

  ngOnInit() {
    this.loadMyReviews();
  }

  ionViewWillEnter() {
    // Reload reviews if coming back to this page, e.g., after deleting one from product detail
    // This is a simple reload, could be more sophisticated with event emitters or state management
    this.loadMyReviews();
  }

  async loadMyReviews(refresher?: any) {
    this.isLoading = true;
    this.errorMessage = null;
    if (!refresher) {
      const loading = await this.loadingCtrl.create({ message: 'Loading your reviews...' });
      await loading.present();
       // Use a timeout for the loading dismissal in case of error or quick response
      setTimeout(() => loading.dismiss(), 5000);
    }


    // The backend GET /api/users/me/reviews should populate product info (at least name)
    this.apiService.get<{ reviews: ReviewWithProductInfo[], count: number }>('/users/me/reviews').subscribe({
      next: async (data) => {
        this.myReviews = data.reviews;
        this.isLoading = false;
        if (!refresher) await this.loadingCtrl.dismiss().catch(() => {});
        if (refresher) refresher.target.complete();
      },
      error: async (err) => {
        console.error('Error fetching my reviews:', err);
        this.errorMessage = err.error?.message || 'Failed to load your reviews.';
        this.isLoading = false;
        if (!refresher) await this.loadingCtrl.dismiss().catch(() => {});
        if (refresher) refresher.target.complete();
        this.presentToast(this.errorMessage || 'danger');
      }
    });
  }

  viewProduct(review: Review) { // Pass the whole review object
    if (review.product && typeof review.product !== 'string') {
      this.router.navigate(['/tabs/product-detail', review.product._id]);
    } else if (review.product && typeof review.product === 'string') {
      // If it's just an ID string, you might not be able to navigate directly
      // or you might need a different way to fetch product details if only ID is known
      this.presentToast('Product details not fully loaded for this review item.', 'warning');
      // For now, let's assume if it's a string, it's an ID and we can try navigating
      // This depends on whether your product detail page can handle being passed just an ID
      // this.router.navigate(['/tabs/product-detail', review.product]);
    } else {
      this.presentToast('Product information not available.', 'warning');
    }
  }

  // --- Edit/Delete Logic (can reuse or adapt from ProductDetailPage) ---
  // For simplicity, we can navigate to product detail to edit/delete,
  // or implement similar alert/modal logic here.

  // Example: If you want to implement delete directly here:
  async confirmDeleteReview(reviewId: string, event: MouseEvent) {
    event.stopPropagation(); // Prevent ion-item click event
    const alert = await this.alertCtrl.create({
      header: 'Confirm Delete',
      message: 'Are you sure you want to delete this review?',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          cssClass: 'danger-button',
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Deleting review...' });
            await loading.present();
            this.apiService.delete(`/reviews/${reviewId}`).subscribe({
              next: async () => {
                this.myReviews = this.myReviews.filter(r => r._id !== reviewId);
                this.presentToast('Review deleted successfully!', 'success');
                await loading.dismiss();
              },
              error: async (err) => {
                await loading.dismiss();
                this.presentToast(err.error?.message || 'Failed to delete review.', 'danger');
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }

  // You would also need an editReview method similar to ProductDetailPage if editing here.
  // For now, let's assume edit happens on ProductDetailPage.

  async presentToast(message: string, color: string = 'medium', duration: number = 3000) {
    const toast = await this.toastCtrl.create({ message, color, duration, position: 'bottom' });
    toast.present();
  }

  doRefresh(event: any) {
    this.loadMyReviews(event);
  }

  getProductImage(review: ReviewWithProductInfo): string {
    if (review.product && typeof review.product !== 'string' && review.product.images && review.product.images.length > 0 && review.product.images[0].url) {
      return review.product.images[0].url;
    }
    return 'assets/placeholder-image.png'; // Ensure you have this placeholder image in your assets
  }

   getProductName(review: Review): string {
    if (review.product && typeof review.product !== 'string') {
      return review.product.name;
    }
    // If product is just an ID string, we can't get the name here directly
    // The backend should populate this. If not, display placeholder or ID.
    if (review.product && typeof review.product === 'string') {
        return `Product (ID: ${review.product.substring(0,6)}...)`; // Show partial ID
    }
    return 'Product details unavailable';
  }
}