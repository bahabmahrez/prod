import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router'; // Import Router
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models/user.model';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/services/api.service'; // Import ApiService
import { FormBuilder, FormGroup, Validators } from '@angular/forms'; // Import FormBuilder, FormGroup, Validators
import { ToastController, LoadingController, AlertController } from '@ionic/angular';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: false, // Assuming this is correct for your NgModule setup
})
export class ProfilePage implements OnInit, OnDestroy {
  currentUser: User | null = null;
  private userSubscription!: Subscription;

  editMode = false;
  profileForm!: FormGroup;
  isLoading = false;

  constructor(
    private authService: AuthService,
    private apiService: ApiService, // Inject ApiService
    private fb: FormBuilder,        // Inject FormBuilder
    private router: Router,         // Inject Router
    private toastCtrl: ToastController,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.userSubscription = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.initializeForm(user);
      }
    });
  }

  initializeForm(user: User) {
    this.profileForm = this.fb.group({
      firstName: [user.firstName, Validators.required],
      lastName: [user.lastName, Validators.required],
      email: [user.email, [Validators.required, Validators.email]],
      // username: [{ value: user.username, disabled: true }] // Username usually not editable
    });
  }

  toggleEditMode() {
    this.editMode = !this.editMode;
    if (this.editMode && this.currentUser) {
      // Reset form with current user data when entering edit mode
      this.profileForm.patchValue({
        firstName: this.currentUser.firstName,
        lastName: this.currentUser.lastName,
        email: this.currentUser.email,
      });
    } else if (!this.editMode && this.currentUser) {
      // If cancelling edit, reset form to original current user data
      this.initializeForm(this.currentUser);
    }
  }

  async onSubmitProfile() {
    if (!this.profileForm.valid || !this.currentUser) {
      this.presentToast('Please fill all required fields correctly.', 'warning');
      return;
    }

    this.isLoading = true;
    const loading = await this.loadingCtrl.create({ message: 'Updating profile...' });
    await loading.present();

    const updatedData = this.profileForm.value; // Only includes enabled controls

    // We assume your backend /api/users/me only accepts fields it can update
    // (e.g., firstName, lastName, email)
    this.apiService.put<User>('/users/me', updatedData).subscribe({
      next: async (updatedUser) => {
        this.authService.updateCurrentUser(updatedUser); // Update user in AuthService
        this.currentUser = updatedUser; // Update local current user
        this.editMode = false; // Exit edit mode
        this.isLoading = false;
        await loading.dismiss();
        this.presentToast('Profile updated successfully!', 'success');
      },
      error: async (err) => {
        console.error('Profile update error:', err);
        this.isLoading = false;
        await loading.dismiss();
        this.presentToast(err.error?.message || 'Failed to update profile.', 'danger');
      }
    });
  }

  navigateToMyReviews() {
    this.router.navigate(['/tabs/profile/my-reviews']); // Adjust path if needed
  }

  async presentToast(message: string, color: string = 'medium', duration: number = 3000) {
    const toast = await this.toastCtrl.create({ message, color, duration, position: 'bottom' });
    toast.present();
  }

  onLogout() {
    this.authService.logout();
  }

  ngOnDestroy() {
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }
}