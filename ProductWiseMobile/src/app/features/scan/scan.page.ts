import { Component, NgZone, OnDestroy, ViewChild } from '@angular/core'; // Added ViewChild
import { Router } from '@angular/router';
import { AlertController, Platform, ToastController, IonContent } from '@ionic/angular'; // Added IonContent
import { BarcodeScanner, SupportedFormat, ScanResult } from '@capacitor-community/barcode-scanner';

@Component({
  selector: 'app-scan',
  templateUrl: 'scan.page.html',
  styleUrls: ['scan.page.scss'],
  standalone: false
})
export class ScanPage implements OnDestroy {
  @ViewChild(IonContent, { static: false }) content: IonContent | undefined; // For potential scroll reset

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

  /**
   * Ionic lifecycle hook. Fired when the component routing to is about to animate into view.
   * This is the ideal place to reset the page state.
   */
  ionViewWillEnter() {
    console.log('ScanPage: ionViewWillEnter - Resetting state.');
    this.resetToInitialState();
  }

  /**
   * Resets the scan page to its initial state.
   * Clears previous scan results/errors and ensures the scanner is stopped.
   */
  private resetToInitialState() {
    this.scanResult = null;
    this.scanError = null;
    this.isScanningProcess = false; // Allow a new scan to be initiated

    // Important: Ensure the scanner is stopped and UI is cleaned up
    // if the user navigated away while it was active.
    // The stopScan() method already handles isScannerActive and UI cleanup.
    this.stopScan(); // This will set isScannerActive to false internally

    // Reset scroll position if there's scrollable content
    if (this.content) {
      this.content.scrollToTop(0);
    }
  }

  ngOnDestroy() {
    // Ensure scanner is stopped when component is truly destroyed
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
      this.ngZone.run(() => { // Ensure UI updates if error occurs in async outside Angular zone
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
    if (this.isScanningProcess) { // Simplified check: if a scan attempt is ongoing
      this.presentToast('Scan process already initiated.', 'warning');
      return;
    }

    this.isScanningProcess = true;
    this.ngZone.run(() => { // Ensure initial state updates are within Angular zone
        this.scanResult = null;
        this.scanError = null;
    });


    const hasPermission = await this.checkPermission();
    if (!hasPermission) {
      this.isScanningProcess = false; // Reset flag if permission denied
      return;
    }

    try {
      await BarcodeScanner.hideBackground();
      document.body.classList.add('scanner-active');
      this.isScannerActive = true; // Mark scanner as visually active

      const result: ScanResult = await BarcodeScanner.startScan({
          targetedFormats: [SupportedFormat.QR_CODE]
      });

      this.ngZone.run(() => {
        if (result.hasContent && result.content) {
          this.scanResult = result.content;
          this.presentToast(`Scanned: ${result.content}`, 'success');
          this.router.navigate(['/tabs/product-detail', result.content], { queryParams: { qr: 'true' } });
        } else {
          // This might not be strictly necessary if startScan only resolves on success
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
      // Ensure scanner is stopped and UI cleaned up regardless of outcome
      this.stopScan(); // This will also set isScannerActive = false
      this.isScanningProcess = false; // Reset process flag
    }
  }

  async stopScan() {
    if (!this.isScannerActive && !document.body.classList.contains('scanner-active')) {
      // If scanner is already considered stopped and UI is clean, do nothing further.
      // This prevents unnecessary calls if stopScan is triggered multiple times.
      // However, always ensure isScannerActive is false.
      this.isScannerActive = false;
      return;
    }
    try {
      await BarcodeScanner.showBackground();
      await BarcodeScanner.stopScan();
    } catch (e) {
      // Log error or handle silently if needed
      console.warn('Error during stopScan, perhaps scanner wasn\'t running:', e);
    } finally {
      // Always ensure the UI and state are reset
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