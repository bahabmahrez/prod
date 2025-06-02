import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { NavController, ToastController, LoadingController } from '@ionic/angular';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false
})
export class RegisterPage implements OnInit {
  userData = {
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: ''
    // role will be set to 'consumer' by AuthService
  };
  confirmPassword = '';
  errorMessage: string = '';
  isLoading: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private navCtrl: NavController,
    private toastController: ToastController,
    private loadingController: LoadingController
  ) { }

  ngOnInit() {}

  async onRegister() {
    this.errorMessage = '';
    if (!this.userData.firstName || !this.userData.lastName || !this.userData.username || !this.userData.email || !this.userData.password || !this.confirmPassword) {
      this.presentToast('All fields are required.', 'warning');
      return;
    }
    if (this.userData.password.length < 6) {
      this.presentToast('Password must be at least 6 characters.', 'warning');
      return;
    }
    if (this.userData.password !== this.confirmPassword) {
      this.presentToast('Passwords do not match.', 'warning');
      return;
    }

    this.isLoading = true;
    const loading = await this.loadingController.create({
      message: 'Registering...',
    });
    await loading.present();

    try {
      const user = await this.authService.register(this.userData).toPromise();
      if (user) {
        await loading.dismiss();
        this.isLoading = false;
        this.presentToast('Registration successful! Please log in.', 'success', 2000);
        this.router.navigateByUrl('/login'); // Or '/tabs' if auto-login after register
      } else {
        await loading.dismiss();
        this.isLoading = false;
        this.errorMessage = 'Registration failed: No user data returned.';
      }
    } catch (err: any) {
      await loading.dismiss();
      this.isLoading = false;
      this.errorMessage = err.error?.message || err.message || 'Registration failed. Please try again.';
    }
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