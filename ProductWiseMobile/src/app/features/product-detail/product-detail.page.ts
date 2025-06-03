import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController, LoadingController, AlertController, ToastController, ModalController } from '@ionic/angular';
import { ApiService } from '../../core/services/api.service'; // Corrected path
import { Product, Category, ManufacturerInfo } from '../../core/models/product.model'; // Assuming Category and ManufacturerInfo are exported from product.model or their own files and re-exported
import { Review, ReviewerInfo } from '../../core/models/review.model'; // Assuming User is also handled or part of ReviewerInfo
import { User } from 'src/app/core/models/user.model';
import { Subscription } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth.service';
import { Browser } from '@capacitor/browser';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.page.html',
  styleUrls: ['./product-detail.page.scss'],
  standalone: false, // This should NOT be here if the CLI generated it for an NgModule page without --standalone
  // If ionic generate page created it with standalone: true, and you removed it, that's fine.
  // If you manually added standalone: false, it's not standard for non-standalone components.
  // The key is that it's DECLARED in product-detail.module.ts
})
export class ProductDetailPage implements OnInit, OnDestroy { // Implement OnDestroy
  // ... (existing properties: productIdOrQrData, product, reviews, etc.)
  productIdOrQrData: string | null = null;
  product: Product | null = null;
  reviews: Review[] = [];
  isLoading = false;
  isLoadingReviews = false; // Separate loading for reviews
  isLoadingSubmission = false; // For review submission
  errorMessage: string | null = null;
  isQrScan = false;

  currentUser: User | null = null;
  private authSubscription!: Subscription;
  canSubmitReview = false;
  userHasReviewed = false;

  // For review submission form (if inline)
  newReview = {
    rating: 0,
    comment: ''
  };

  constructor(
    private route: ActivatedRoute,
    private router: Router, // Inject Router
    private apiService: ApiService,
    private navCtrl: NavController,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController,
    private toastCtrl: ToastController,
    private authService: AuthService, // Inject AuthService
    private modalCtrl: ModalController // Inject ModalController
  ) { }

  ngOnInit() {
    this.authSubscription = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      this.checkIfUserCanReview(); // Check after product and user are loaded
    });

    this.productIdOrQrData = this.route.snapshot.paramMap.get('id');
    this.isQrScan = this.route.snapshot.queryParamMap.get('qr') === 'true';

    if (this.productIdOrQrData) {
      this.loadProductDetails();
    } else {
      this.errorMessage = 'Product identifier not found.';
      this.presentToast('Error: Product identifier missing.', 'danger');
    }
  }

  ngOnDestroy() { // Unsubscribe
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  async loadProductDetails(refresher?: any) { // Add refresher optional param
    this.isLoading = true;
    this.errorMessage = null;
    if (!refresher) { // Only show full page loader if not a refresher
      const loading = await this.loadingCtrl.create({ message: 'Loading product...' });
      await loading.present();
      // Use a timeout for the loading dismissal in case of error or quick response
      setTimeout(() => loading.dismiss(), 5000); // Auto dismiss after 5s if something hangs
    }


    const endpoint = this.isQrScan && !this.product?._id // Only use QR endpoint if no product ID yet
      ? `/products/qr/${this.productIdOrQrData}`
      : `/products/${this.product?._id || this.productIdOrQrData}`;

    this.apiService.get<Product>(endpoint).subscribe({
      next: async (data) => {
        this.product = data;
        if (this.product && this.product._id) {
          this.loadProductReviews(this.product._id);
          this.checkIfUserCanReview();
        }
        this.isLoading = false;
        if (!refresher) await this.loadingCtrl.dismiss().catch(() => { }); // Dismiss if active
        if (refresher) refresher.target.complete();
      },
      error: async (err) => {
        console.error('Error fetching product:', err);
        this.errorMessage = err.error?.message || err.message || 'Failed to load product details.';
        this.isLoading = false;
        if (!refresher) await this.loadingCtrl.dismiss().catch(() => { });
        if (refresher) refresher.target.complete();
        this.presentErrorAlert(this.errorMessage ?? 'An unknown error occurred.');
      }
    });
  }

  async loadProductReviews(productId: string, refresher?: any) {
  this.isLoadingReviews = true;
  this.apiService.get<{ reviews: Review[], count: number }>(`/products/${productId}/reviews`).subscribe({
    next: (data) => {
      console.log('Received reviews data:', JSON.stringify(data.reviews, null, 2)); // <<< ADD THIS LOG
      this.reviews = data.reviews;
      this.checkIfUserCanReview();
      this.isLoadingReviews = false;
      if (refresher) refresher.target.complete();
    },
      error: (err) => {
        console.error('Error fetching reviews:', err);
        this.presentToast('Could not load reviews.', 'warning');
        this.isLoadingReviews = false;
        if (refresher) refresher.target.complete();
      }
    });
  }
  isOwnReview(review: Review): boolean {
    if (!this.currentUser || !review.user) {
      return false;
    }
    if (typeof review.user === 'string') {
      return review.user === this.currentUser._id;
    }
    // If review.user is an object (ReviewerInfo)
    return review.user._id === this.currentUser._id;
  }
  async editReview(reviewToEdit: Review) {
    if (typeof reviewToEdit.user === 'string' || !reviewToEdit.user) {
      this.presentToast('Cannot edit this review due to missing user data.', 'danger');
      return;
    }

    const alert = await this.alertCtrl.create({
      header: 'Edit Your Review',
      inputs: [
        {
          name: 'rating',
          type: 'number',
          min: 1,
          max: 5,
          placeholder: 'Rating (1-5)',
          value: reviewToEdit.rating, // Pre-fill current rating
          attributes: { required: true, min: 1, max: 5 }
        },
        {
          name: 'comment',
          type: 'textarea',
          placeholder: 'Your review (optional)',
          value: reviewToEdit.comment || '' // Pre-fill current comment
        }
      ],
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Update',
          handler: async (data) => {
            if (data.rating >= 1 && data.rating <= 5) {
              const loading = await this.loadingCtrl.create({ message: 'Updating review...' });
              await loading.present();
              this.apiService.put<Review>(`/reviews/${reviewToEdit._id}`, { rating: Number(data.rating), comment: data.comment }) // <<< Add <Review> here
                .subscribe({
                  next: async (updatedReview: Review) => { // Now updatedReview will be correctly typed as Review
                    const index = this.reviews.findIndex(r => r._id === updatedReview._id);
                    if (index > -1) {
                      // Preserve the original populated user object if the backend doesn't return it fully populated on update
                      const originalUser = this.reviews[index].user;
                      this.reviews[index] = { ...updatedReview, user: originalUser };
                    }
                    this.presentToast('Review updated successfully!', 'success');
                    await loading.dismiss();
                  },
                  error: async (err) => {
                    console.error('Error updating review:', err);
                    this.presentToast(err.error?.message || 'Failed to update review.', 'danger');
                    await loading.dismiss();
                  }
                });
            } else {
              this.presentToast('Please provide a valid rating (1-5).', 'danger');
              return false; // Prevent alert from dismissing
            }
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  async confirmDeleteReview(reviewId: string) {
    const alert = await this.alertCtrl.create({
      header: 'Confirm Delete',
      message: 'Are you sure you want to delete your review?',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Delete',
          cssClass: 'danger-button', // You can style this
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Deleting review...' });
            await loading.present();
            this.apiService.delete(`/reviews/${reviewId}`).subscribe({
              next: async () => {
                this.reviews = this.reviews.filter(r => r._id !== reviewId);
                this.presentToast('Review deleted successfully!', 'success');
                this.checkIfUserCanReview(); // Re-check if user can submit a new one
                await loading.dismiss();
              },
              error: async (err) => {
                console.error('Error deleting review:', err);
                this.presentToast(err.error?.message || 'Failed to delete review.', 'danger');
                await loading.dismiss();
              }
            });
          }
        }
      ]
    });
    await alert.present();
  }
  checkIfUserCanReview() {
    if (this.currentUser && this.product) {
      this.canSubmitReview = this.currentUser.role === 'consumer';
      // Check if current user has already reviewed this product
      this.userHasReviewed = this.reviews.some(review =>
        (typeof review.user === 'string' && review.user === this.currentUser?._id) ||
        (typeof review.user === 'object' && review.user !== null && '_id' in review.user && review.user._id === this.currentUser?._id)
      );
      if (this.userHasReviewed) {
        this.canSubmitReview = false; // Can't submit if already reviewed
      }
    } else {
      this.canSubmitReview = false;
      this.userHasReviewed = false;
    }
  }
  async openExternalUrl(url: string | undefined) {
    if (!url) {
      this.presentToast('No URL provided for this document/link.', 'warning');
      return;
    }
    // Basic check for http/https protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
       this.presentToast('Invalid URL format. Must start with http:// or https://', 'danger');
       console.warn('Attempted to open invalid URL:', url);
       return;
    }

    try {
      await Browser.open({ url: url });
    } catch (error) {
      console.error('Error opening URL with Capacitor Browser:', error);
      this.presentToast('Could not open the link.', 'danger');
      // Fallback for web if needed, though Browser plugin works on web too
      // window.open(url, '_blank');
    }
  }
  async presentReviewForm() {
    // For now, let's use a simple Alert with inputs for rating and comment
    // Later, we can replace this with a dedicated modal component
    const alert = await this.alertCtrl.create({
      header: 'Write a Review',
      inputs: [
        {
          name: 'rating',
          type: 'number',
          min: 1,
          max: 5,
          placeholder: 'Rating (1-5)',
          attributes: {
            required: true,
            min: 1,
            max: 5
          }
        },
        {
          name: 'comment',
          type: 'textarea',
          placeholder: 'Your review (optional)'
        }
      ],
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Submit',
          handler: (data) => {
            if (data.rating >= 1 && data.rating <= 5) {
              this.submitReview(Number(data.rating), data.comment);
            } else {
              this.presentToast('Please provide a valid rating (1-5).', 'danger');
              return false; // Prevent alert from dismissing
            }
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  async submitReview(rating: number, comment: string) {
    if (!this.product?._id || !this.currentUser) {
      this.presentToast('Cannot submit review. Product or user data missing.', 'danger');
      return;
    }

    this.isLoadingSubmission = true;
    const loading = await this.loadingCtrl.create({ message: 'Submitting review...' });
    await loading.present();

    const reviewData = { rating, comment }; // The user ID is typically added by the backend from the auth token

    // Ensure the POST request expects a Review object in response
    this.apiService.post<Review>(`/products/${this.product._id}/reviews`, reviewData).subscribe({
      next: async (newReviewFromBackend: Review) => { // This is what the backend returns
        this.presentToast('Review submitted successfully!', 'success');

        // Create a new review object for UI display, ensuring the user field is populated
        // with the current user's details.
        const reviewForDisplay: Review = {
          ...newReviewFromBackend, // Spread all properties from the backend response (like _id, rating, comment, createdAt)
          user: { // Explicitly set the user object with details from the logged-in user
            _id: this.currentUser!._id,
            username: this.currentUser!.username, // Make sure 'username' is available on your User model
            firstName: this.currentUser!.firstName, // Ensure these are on your User model
            lastName: this.currentUser!.lastName,   // Ensure these are on your User model
            // Map any other fields that your ReviewerInfo and getReviewerDisplayName might use
          }
        };
        console.log('Review from backend:', JSON.stringify(newReviewFromBackend, null, 2));
        console.log('Review for display (optimistic update):', JSON.stringify(reviewForDisplay, null, 2));


        this.reviews.unshift(reviewForDisplay); // Add the correctly structured review to the top
        this.checkIfUserCanReview(); // Update review status
        this.isLoadingSubmission = false;
        await loading.dismiss();
      },
      error: async (err) => {
        console.error('Error submitting review:', err);
        const errorMessage = err.error?.message || 'Failed to submit review. You may have already reviewed this product.';
        this.presentToast(errorMessage, 'danger');
        this.isLoadingSubmission = false;
        await loading.dismiss();
      }
    });
  }

  doRefresh(event: any) {
    if (this.product?._id) {
      // Pass the event to complete it in loadProductDetails or loadProductReviews
      this.loadProductDetails(event);
    } else if (this.productIdOrQrData) {
      this.loadProductDetails(event);
    }
    else {
      event.target.complete();
    }
  }
  async presentErrorAlert(message: string) {
    const alert = await this.alertCtrl.create({
      header: 'Error',
      message: message,
      buttons: [{ text: 'OK' }]
    });
    await alert.present();
  }

  async presentToast(message: string, color: string = 'medium', duration: number = 3000) {
    const toast = await this.toastCtrl.create({ message, color, duration, position: 'bottom' });
    toast.present();
  }

  getProductImage(product: Product | null): string {
    if (product && product.images && product.images.length > 0 && product.images[0].url) {
      return product.images[0].url;
    }
    return 'assets/placeholder-image.png';
  }

  // --- Helper methods for template ---
  getCategoryName(category: Category | string | undefined | null): string | null {
    if (category && typeof category !== 'string') {
      return category.name;
    }
    return null; // Or handle string ID if you want to display it
  }

  getManufacturerName(manufacturer: ManufacturerInfo | string | undefined | null): string | null {
    if (manufacturer && typeof manufacturer !== 'string') {
      return manufacturer.companyName;
    }
    return null; // Or handle string ID
  }

  getReviewerDisplayName(user: ReviewerInfo | string | undefined | null): string {
    if (user && typeof user !== 'string') {
      const reviewer = user as ReviewerInfo;
      if (reviewer.firstName && reviewer.lastName) {
        return `${reviewer.firstName} ${reviewer.lastName}`;
      }
      if (reviewer.firstName) {
        return reviewer.firstName;
      }
      if (reviewer.username) {
        return reviewer.username;
      }
      return 'Valued Reviewer'; // Fallback if object exists but no name/username
    }
    return 'Anonymous'; // Fallback if user is null, undefined, or just an ID string
  }

  getReviewerInitials(user: ReviewerInfo | string | undefined | null): string {
    if (user && typeof user !== 'string') {
      const reviewer = user as ReviewerInfo;
      const first = reviewer.firstName ? reviewer.firstName[0] : '';
      const last = reviewer.lastName ? reviewer.lastName[0] : '';

      if (first && last) return (first + last).toUpperCase();
      if (first) return first.toUpperCase();
      if (last) return last.toUpperCase(); // Should ideally not happen if first is missing
      if (reviewer.username) return reviewer.username[0].toUpperCase();
      return 'U';
    }
    return 'U';
  }

}