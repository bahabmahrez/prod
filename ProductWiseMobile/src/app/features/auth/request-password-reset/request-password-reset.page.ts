import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ToastController, LoadingController, NavController } from '@ionic/angular';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-request-password-reset',
  templateUrl: './request-password-reset.page.html',
  styleUrls: ['./request-password-reset.page.scss'],
  standalone: false // If using standalone components, set to true and adjust imports accordingly
})
export class RequestPasswordResetPage implements OnInit {
  requestResetForm!: FormGroup;
  isLoading = false;
  submitted = false; // To control when to show validation errors

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private navCtrl: NavController
  ) { }

  ngOnInit() {
    this.requestResetForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  get f() { return this.requestResetForm.controls; }

  async onSubmit() {
    this.submitted = true;
    if (this.requestResetForm.invalid) {
      this.presentToast('Please enter a valid email address.', 'warning');
      return;
    }

    this.isLoading = true;
    const loading = await this.loadingController.create({ message: 'Sending...' });
    await loading.present();

    this.authService.requestPasswordReset(this.f['email'].value)
      .pipe(finalize(() => {
        loading.dismiss();
        this.isLoading = false;
      }))
      .subscribe({
        next: async (response) => {
          await this.presentToast(response.message, 'success', 5000); // Show for longer
          this.requestResetForm.reset();
          this.submitted = false;
          // Optionally navigate back or to login
          // this.navCtrl.back(); or this.router.navigate(['/login']);
        },
        error: async (err) => {
          const errorMessage = err.error?.message || 'An unexpected error occurred.';
          await this.presentToast(errorMessage, 'danger');
        }
      });
  }

  async presentToast(message: string, color: string = 'primary', duration: number = 3000) {
    const toast = await this.toastController.create({
      message,
      duration,
      color,
      position: 'bottom'
    });
    toast.present();
  }

  goBack() {
    this.navCtrl.back();
  }
}