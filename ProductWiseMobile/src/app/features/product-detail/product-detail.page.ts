import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController, LoadingController, AlertController, ToastController, ModalController } from '@ionic/angular';
import { ApiService } from '../../core/services/api.service'; 
import { Product, Category, ManufacturerInfo } from '../../core/models/product.model'; 
import { Review, ReviewerInfo } from '../../core/models/review.model'; 
import { User } from 'src/app/core/models/user.model';
import { Subscription } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth.service';
import { Browser } from '@capacitor/browser';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.page.html',
  styleUrls: ['./product-detail.page.scss'],
  standalone: false, 
  
  
  
})
export class ProductDetailPage implements OnInit, OnDestroy { 
  
  productIdOrQrData: string | null = null;
  product: Product | null = null;
  reviews: Review[] = [];
  isLoading = false;
  isLoadingReviews = false; 
  isLoadingSubmission = false; 
  errorMessage: string | null = null;
  isQrScan = false;

  currentUser: User | null = null;
  private authSubscription!: Subscription;
  canSubmitReview = false;
  userHasReviewed = false;

  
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

  ngOnDestroy() { 
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  async loadProductDetails(refresher?: any) { 
    this.isLoading = true;
    this.errorMessage = null;
    if (!refresher) { 
      const loading = await this.loadingCtrl.create({ message: 'Loading product...' });
      await loading.present();
      
      setTimeout(() => loading.dismiss(), 5000); 
    }


    const endpoint = this.isQrScan && !this.product?._id 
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
        if (!refresher) await this.loadingCtrl.dismiss().catch(() => { }); 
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
      console.log('Received reviews data:', JSON.stringify(data.reviews, null, 2)); 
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
          value: reviewToEdit.rating, 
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
              this.apiService.put<Review>(`/reviews/${reviewToEdit._id}`, { rating: Number(data.rating), comment: data.comment }) 
                .subscribe({
                  next: async (updatedReview: Review) => { 
                    const index = this.reviews.findIndex(r => r._id === updatedReview._id);
                    if (index > -1) {
                      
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
              return false; 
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
          cssClass: 'danger-button', 
          handler: async () => {
            const loading = await this.loadingCtrl.create({ message: 'Deleting review...' });
            await loading.present();
            this.apiService.delete(`/reviews/${reviewId}`).subscribe({
              next: async () => {
                this.reviews = this.reviews.filter(r => r._id !== reviewId);
                this.presentToast('Review deleted successfully!', 'success');
                this.checkIfUserCanReview(); 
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
      
      this.userHasReviewed = this.reviews.some(review =>
        (typeof review.user === 'string' && review.user === this.currentUser?._id) ||
        (typeof review.user === 'object' && review.user !== null && '_id' in review.user && review.user._id === this.currentUser?._id)
      );
      if (this.userHasReviewed) {
        this.canSubmitReview = false; 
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
      
      
    }
  }
  async presentReviewForm() {
    
    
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
              return false; 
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

    const reviewData = { rating, comment }; 

    
    this.apiService.post<Review>(`/products/${this.product._id}/reviews`, reviewData).subscribe({
      next: async (newReviewFromBackend: Review) => { 
        this.presentToast('Review submitted successfully!', 'success');

        
        
        const reviewForDisplay: Review = {
          ...newReviewFromBackend, 
          user: { 
            _id: this.currentUser!._id,
            username: this.currentUser!.username, 
            firstName: this.currentUser!.firstName, 
            lastName: this.currentUser!.lastName,   
            
          }
        };
        console.log('Review from backend:', JSON.stringify(newReviewFromBackend, null, 2));
        console.log('Review for display (optimistic update):', JSON.stringify(reviewForDisplay, null, 2));


        this.reviews.unshift(reviewForDisplay); 
        this.checkIfUserCanReview(); 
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

  
  getCategoryName(category: Category | string | undefined | null): string | null {
    if (category && typeof category !== 'string') {
      return category.name;
    }
    return null; 
  }

  getManufacturerName(manufacturer: ManufacturerInfo | string | undefined | null): string | null {
    if (manufacturer && typeof manufacturer !== 'string') {
      return manufacturer.companyName;
    }
    return null; 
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
      return 'Valued Reviewer'; 
    }
    return 'Anonymous'; 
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