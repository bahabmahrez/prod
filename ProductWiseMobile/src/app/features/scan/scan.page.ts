import { Component, NgZone, OnDestroy } from '@angular/core'; // Added OnDestroy
import { Router } from '@angular/router';
import { AlertController, Platform, ToastController } from '@ionic/angular';
import { BarcodeScanner, SupportedFormat, ScanResult } from '@capacitor-community/barcode-scanner'; // Removed BarcodeScannerPluginEvents

@Component({
  selector: 'app-scan',
  templateUrl: 'scan.page.html',
  styleUrls: ['scan.page.scss'],
  standalone: false // This is not a standalone component, so we set this to false
})
export class ScanPage implements OnDestroy { // Implement OnDestroy
  scanResult: string | null = null;
  scanError: string | null = null;
  isScannerActive = false;
  // To prevent multiple scan attempts if one is already in progress
  isScanningProcess = false;

  constructor(
    private router: Router,
    private alertController: AlertController,
    private platform: Platform,
    private toastController: ToastController,
    private ngZone: NgZone
  ) {}

  // ionViewWillLeave() { // Replaced by ngOnDestroy for more robust cleanup
  //   this.stopScan();
  // }

  ngOnDestroy() {
    // Ensure scanner is stopped when component is destroyed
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
      // For  status.neverAsked or status.asked, try to force request
      const permissionResult = await BarcodeScanner.checkPermission({ force: true });
      if (permissionResult.granted) {
        return true;
      }
      // If still not granted
      await this.showPermissionDeniedAlert('Camera permission is required to scan QR codes. Please enable it in settings.');
      return false;

    } catch (e: any) {
      console.error('Permission check error', e);
      this.scanError = e.message || 'Error checking permissions.';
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
          if (this.platform.is('capacitor')) { // Check if running on native platform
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
    if (this.isScanningProcess || this.isScannerActive) {
      this.presentToast('Scan is already in progress or active.', 'warning');
      return;
    }

    this.isScanningProcess = true; // Mark that we are starting the scan process
    this.scanResult = null;
    this.scanError = null;

    const hasPermission = await this.checkPermission();
    if (!hasPermission) {
      this.isScanningProcess = false;
      return;
    }

    try {
      await BarcodeScanner.hideBackground(); // Make webview transparent
      document.body.classList.add('scanner-active');
      this.isScannerActive = true;

      // Start scanning and wait for the result
      // The startScan method itself returns a Promise with the ScanResult
      const result: ScanResult = await BarcodeScanner.startScan({
         targetedFormats: [SupportedFormat.QR_CODE] // Use targetedFormats
      });

      // If `startScan` resolves, it means a QR code was scanned successfully
      this.ngZone.run(() => {
        if (result.hasContent && result.content) {
          this.scanResult = result.content;
          this.presentToast(`Scanned: ${result.content}`, 'success');
          // Navigate to Product Detail page
          this.router.navigate(['/tabs/product-detail', result.content], { queryParams: { qr: 'true' } });
        } else {
          // This case might not be reached if startScan only resolves on successful content
          this.scanError = 'No data found in QR code.';
        }
      });

    } catch (error: any) {
      // This catch block handles errors from startScan (e.g., user cancellation, other errors)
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
      // This block will always execute, whether scan was successful, cancelled, or errored
      this.stopScan();
      this.isScanningProcess = false; // Reset the flag
    }
  }

  async stopScan() {
    // Only stop if it's considered active
    if (this.isScannerActive) {
      try {
        // With the Promise-based approach of startScan, there are no listeners to remove.
        // stopScan primarily tells the native side to halt the camera.
        await BarcodeScanner.showBackground(); // Restore webview background FIRST
        await BarcodeScanner.stopScan();       // Then stop the native scanner
      } catch (e) {
        // It's possible stopScan or showBackground might be called when not strictly necessary,
        // e.g., if an error occurred before hideBackground was fully effective.
        // console.warn('Error during stopScan/showBackground, scanner might have already been stopped or background not hidden:', e);
      } finally {
        document.body.classList.remove('scanner-active');
        this.isScannerActive = false; // Ensure this is always reset
      }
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