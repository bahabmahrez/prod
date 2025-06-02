import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavController, AlertController, ToastController, LoadingController } from '@ionic/angular'; // Added LoadingController
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false // This is needed if you are using standalone components in Angular
})
export class LoginPage implements OnInit {
  credentials = {
    emailOrUsername: '',
    password: ''
  };
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private navCtrl: NavController, // Can be used for more complex navigation if needed
    private alertController: AlertController,
    private toastController: ToastController, // For general messages
    private loadingController: LoadingController // For loading indicator
  ) { }

  ngOnInit() {}

  async onLogin() {
    this.errorMessage = '';
    if (!this.credentials.emailOrUsername || !this.credentials.password) {
      this.presentToast('Please enter email/username and password.', 'warning');
      return;
    }

    this.isLoading = true;
    const loading = await this.loadingController.create({
      message: 'Logging in...',
    });
    await loading.present();

    try {
      const user = await this.authService.login(this.credentials).toPromise();

      if (user) {
        if (user.role === 'admin' || user.role === 'manufacturer') {
          await loading.dismiss();
          this.isLoading = false;
          this.authService.logout(false); // Log them out of mobile session without redirect
          await this.presentRoleNotSupportedAlert();
          this.credentials.password = ''; // Clear password field
          return;
        }
        // For consumers
        await loading.dismiss();
        this.isLoading = false;
        this.router.navigateByUrl('/tabs', { replaceUrl: true });
      } else {
        // Should not happen if API call is successful and returns user
        await loading.dismiss();
        this.isLoading = false;
        this.errorMessage = 'Login failed: No user data returned.';
      }
    } catch (err: any) {
      await loading.dismiss();
      this.isLoading = false;
      this.errorMessage = err.error?.message || err.message || 'Login failed. Please check your credentials.';
      this.credentials.password = ''; // Clear password field
    }
  }

  async presentRoleNotSupportedAlert() {
    const alert = await this.alertController.create({
      header: 'Account Type Not Supported',
      message: 'The ProductWise mobile app is designed for consumers. Admin and Manufacturer features are available on our website. You have been logged out from the mobile app.',
      buttons: ['OK']
    });
    await alert.present();
  }

  async presentToast(message: string, color: string = 'danger', duration: number = 3000) {
    const toast = await this.toastController.create({
      message,
      duration,
      color,
      position: 'bottom'
    });
    toast.present();
  }
}