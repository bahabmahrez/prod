import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController, LoadingController, AlertController, NavController } from '@ionic/angular';
import { finalize, take } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';

// Custom validator (can be moved to a shared utils file)
export function passwordMatchValidator(controlName: string, matchingControlName: string) {
  return (formGroup: AbstractControl): ValidationErrors | null => {
    const control = formGroup.get(controlName);
    const matchingControl = formGroup.get(matchingControlName);
    if (!control || !matchingControl) { return null; }
    if (matchingControl.errors && !matchingControl.errors['passwordMismatch']) { return null; }
    if (control.value !== matchingControl.value) {
      matchingControl.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    } else {
      matchingControl.setErrors(null);
      return null;
    }
  };
}

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.page.html',
  styleUrls: ['./reset-password.page.scss'],
  standalone: false // If using standalone components, set to true and adjust imports accordingly
})
export class ResetPasswordPage implements OnInit {
  resetPasswordForm!: FormGroup;
  isLoading = false;
  submitted = false;
  token: string | null = null;
  tokenIsValid = true; // Initially assume valid

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private toastController: ToastController,
    private loadingController: LoadingController,
    private alertController: AlertController,
    private navCtrl: NavController
  ) { }

  ngOnInit() {
    this.route.queryParamMap.pipe(take(1)).subscribe(params => {
      this.token = params.get('token');
      if (!this.token) {
        this.tokenIsValid = false;
        this.presentInvalidTokenAlert();
      }
    });

    this.resetPasswordForm = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, {
      validators: passwordMatchValidator('password', 'confirmPassword')
    });
  }

  get f() { return this.resetPasswordForm.controls; }

  async onSubmit() {
    this.submitted = true;
    if (!this.token || !this.tokenIsValid) {
      await this.presentInvalidTokenAlert();
      return;
    }
    if (this.resetPasswordForm.invalid) {
      this.presentToast('Please correct the errors in the form.', 'warning');
      return;
    }

    this.isLoading = true;
    const loading = await this.loadingController.create({ message: 'Resetting password...' });
    await loading.present();
    const newPassword = this.f['password'].value;

    this.authService.resetPassword(this.token, newPassword)
      .pipe(finalize(() => {
        loading.dismiss();
        this.isLoading = false;
      }))
      .subscribe({
        next: async (response) => {
          await this.presentPasswordResetSuccessAlert(response.message);
          this.router.navigate(['/login'], { replaceUrl: true });
        },
        error: async (err) => {
          this.tokenIsValid = false; // Assume token is bad on any error from this endpoint
          const errorMessage = err.error?.message || 'Failed to reset password. The token might be invalid or expired.';
          await this.presentToast(errorMessage, 'danger');
        }
      });
  }

  async presentToast(message: string, color: string = 'primary', duration: number = 3000) {
    const toast = await this.toastController.create({ message, duration, color, position: 'bottom' });
    toast.present();
  }

  async presentInvalidTokenAlert() {
    const alert = await this.alertController.create({
      header: 'Invalid Link',
      message: 'The password reset link is invalid or has expired. Please request a new one.',
      buttons: [{ text: 'OK', handler: () => this.router.navigate(['/request-password-reset']) }]
    });
    await alert.present();
  }

   async presentPasswordResetSuccessAlert(message: string) {
    const alert = await this.alertController.create({
      header: 'Success!',
      message: message,
      buttons: ['OK']
    });
    await alert.present();
  }

  goBackToLogin() {
    this.router.navigate(['/login'], { replaceUrl: true });
  }
}