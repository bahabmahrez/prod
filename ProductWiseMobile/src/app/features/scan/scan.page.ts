import { Component, NgZone, OnDestroy, ViewChild } from '@angular/core'; 
import { Router } from '@angular/router';
import { AlertController, Platform, ToastController, IonContent } from '@ionic/angular'; 
import { BarcodeScanner, SupportedFormat, ScanResult } from '@capacitor-community/barcode-scanner';

@Component({
  selector: 'app-scan',
  templateUrl: 'scan.page.html',
  styleUrls: ['scan.page.scss'],
  standalone: false
})
export class ScanPage implements OnDestroy {
  @ViewChild(IonContent, { static: false }) content: IonContent | undefined; 

  scanResult: string | null = null;
  scanError: string | null = null;
  isScannerActive = false;
  isScanningProcess = false;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private platform: Platform,
    private toastController: ToastController,
    private ngZone: NgZone
  ) {}

  
  ionViewWillEnter() {
    console.log('ScanPage: ionViewWillEnter - Resetting state.');
    this.resetToInitialState();
  }

  
  private resetToInitialState() {
    this.scanResult = null;
    this.scanError = null;
    this.isScanningProcess = false; 

    
    
    
    this.stopScan(); 

    
    if (this.content) {
      this.content.scrollToTop(0);
    }
  }

  ngOnDestroy() {
    
    this.stopScan();
  }

  async checkPermission(): Promise<boolean> {
    try {
      const status = await BarcodeScanner.checkPermission({ force: false });
      if (status.granted) {
        return true;
      }
      if (status.denied) {
        await this.showPermissionDeniedAlert();
        return false;
      }
      const permissionResult = await BarcodeScanner.checkPermission({ force: true });
      if (permissionResult.granted) {
        return true;
      }
      await this.showPermissionDeniedAlert('Camera permission is required to scan QR codes. Please enable it in settings.');
      return false;

    } catch (e: any) {
      console.error('Permission check error', e);
      this.ngZone.run(() => { 
        this.scanError = e.message || 'Error checking permissions.';
      });
      return false;
    }
  }

  async showPermissionDeniedAlert(customMessage?: string) {
    const alert = await this.alertController.create({
      header: 'Permission Denied',
      message: customMessage || 'Camera permission was denied. Please enable it in your app settings to use the scanner.',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Open Settings',
          handler: () => {
            if (this.platform.is('capacitor')) {
              BarcodeScanner.openAppSettings();
            } else {
              console.warn('Open app settings is not available in this browser environment.');
              this.presentToast('Please manually check your browser/OS camera permissions.', 'medium');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  async startScan() {
    if (this.isScanningProcess) { 
      this.presentToast('Scan process already initiated.', 'warning');
      return;
    }

    this.isScanningProcess = true;
    this.ngZone.run(() => { 
        this.scanResult = null;
        this.scanError = null;
    });


    const hasPermission = await this.checkPermission();
    if (!hasPermission) {
      this.isScanningProcess = false; 
      return;
    }

    try {
      await BarcodeScanner.hideBackground();
      document.body.classList.add('scanner-active');
      this.isScannerActive = true; 

      const result: ScanResult = await BarcodeScanner.startScan({
          targetedFormats: [SupportedFormat.QR_CODE]
      });

      this.ngZone.run(() => {
        if (result.hasContent && result.content) {
          this.scanResult = result.content;
          this.presentToast(`Scanned: ${result.content}`, 'success');
          this.router.navigate(['/tabs/product-detail', result.content], { queryParams: { qr: 'true' } });
        } else {
          
          this.scanError = 'No data found in QR code.';
        }
      });

    } catch (error: any) {
      this.ngZone.run(() => {
        if (error.message && error.message.toLowerCase().includes('cancelled')) {
          this.scanError = 'Scan cancelled by user.';
          this.presentToast('Scan cancelled.', 'medium');
        } else {
          console.error('Scan error:', error);
          this.scanError = error.message || 'Failed to scan.';
        }
      });
    } finally {
      
      this.stopScan(); 
      this.isScanningProcess = false; 
    }
  }

  async stopScan() {
    if (!this.isScannerActive && !document.body.classList.contains('scanner-active')) {
      
      
      
      this.isScannerActive = false;
      return;
    }
    try {
      await BarcodeScanner.showBackground();
      await BarcodeScanner.stopScan();
    } catch (e) {
      
      console.warn('Error during stopScan, perhaps scanner wasn\'t running:', e);
    } finally {
      
      document.body.classList.remove('scanner-active');
      this.isScannerActive = false;
    }
  }

  async presentToast(message: string, color: string = 'medium', duration: number = 2000) {
    const toast = await this.toastController.create({
      message,
      duration,
      color,
      position: 'bottom'
    });
    await toast.present();
  }
}