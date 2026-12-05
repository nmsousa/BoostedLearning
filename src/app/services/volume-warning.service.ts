/**
 * Volume warning: shown as a bottom sheet when an audio-required exercise (e.g.
 * Match Audio) is played while the device media volume is off or very low
 * (Android only). Rate-limited so it appears at most once per cooldown window.
 */
import { Injectable, Injector, inject } from '@angular/core';
import { ModalController } from '@ionic/angular/lazy';
import { readDeviceVolume } from '../../services/device-volume';
import { VolumeSheetComponent } from '../shared/volume-sheet.component';
import { I18nAngularService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class VolumeWarningService {
  private injector = inject(Injector);
  private i18n = inject(I18nAngularService);

  /** Below this media-volume level (0–1) the sheet is shown. */
  private static readonly QUIET_LEVEL = 0.15;
  /** Minimum gap between two sheets: roughly one per lesson, not per clip. */
  private static readonly GAP_MS = 10 * 60 * 1000;

  private lastShown = 0;
  private open = false;

  /** Check the device volume and show the sheet if it is off or very low. */
  async checkForAudio(): Promise<void> {
    if (this.open) return;
    const volume = await readDeviceVolume();
    if (!volume || (!volume.muted && volume.level >= VolumeWarningService.QUIET_LEVEL)) return;
    const now = Date.now();
    if (now - this.lastShown < VolumeWarningService.GAP_MS) return;
    this.lastShown = now;
    this.open = true;
    try {
      const modalCtrl = this.injector.get(ModalController);
      const modal = await modalCtrl.create({
        component: VolumeSheetComponent,
        componentProps: {
          title: this.i18n.t('volume.title'),
          message: this.i18n.t('volume.message'),
          okLabel: this.i18n.t('volume.ok'),
        },
        cssClass: 'volume-sheet',
        breakpoints: [0, 0.4],
        initialBreakpoint: 0.4,
        handle: true,
        backdropDismiss: true,
      });
      await modal.present();
      await modal.onDidDismiss();
    } finally {
      this.open = false;
    }
  }
}
