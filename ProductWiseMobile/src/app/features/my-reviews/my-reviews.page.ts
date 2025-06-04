import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { LoadingController, ToastController, AlertController } from '@ionic/angular';
import { ApiService } from '../../core/services/api.service';
import { Review } from '../../core/models/review.model'; 


import { Product } from '../../core/models/product.model';


export interface ReviewWithProductInfo extends Review {
  product: Product | string; 
}


@Component({
  selector: 'app-my-reviews',
  templateUrl: './my-reviews.page.html',
  styleUrls: ['./my-reviews.page.scss'],
  standalone: false 
})
export class MyReviewsPage implements OnInit {
  myReviews: Review[] = []; 
  isLoading = false;
  errorMessage: string | null = null;

  constructor(
    private apiService: ApiService,
    private router: Router,
    private loadingCtrl: LoadingController,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController 
  ) {}

  ngOnInit() {
    this.loadMyReviews();
  }

  ionViewWillEnter() {
    
    
    this.loadMyReviews();
  }

  async loadMyReviews(refresher?: any) {
    this.isLoading = true;
    this.errorMessage = null;
    if (!refresher) {
      const loading = await this.loadingCtrl.create({ message: 'Loading your reviews...' });
      await loading.present();
       
      setTimeout(() => loading.dismiss(), 5000);
    }


    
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

  viewProduct(review: Review) { 
    if (review.product && typeof review.product !== 'string') {
      this.router.navigate(['/tabs/product-detail', review.product._id]);
    } else if (review.product && typeof review.product === 'string') {
      
      
      this.presentToast('Product details not fully loaded for this review item.', 'warning');
      
      
      
    } else {
      this.presentToast('Product information not available.', 'warning');
    }
  }

  
  
  

  
  async confirmDeleteReview(reviewId: string, event: MouseEvent) {
    event.stopPropagation(); 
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
    return 'assets/placeholder-image.png'; 
  }

   getProductName(review: Review): string {
    if (review.product && typeof review.product !== 'string') {
      return review.product.name;
    }
    
    
    if (review.product && typeof review.product === 'string') {
        return `Product (ID: ${review.product.substring(0,6)}...)`; 
    }
    return 'Product details unavailable';
  }
}