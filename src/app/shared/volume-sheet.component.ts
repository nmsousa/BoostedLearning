/**
 * Volume sheet: a one-button bottom sheet shown by VolumeWarningService when an
 * audio-required exercise starts while the media volume is off or very low.
 * Dismissing it by any means simply closes the sheet.
 */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { IonicModule, ModalController } from '@ionic/angular/lazy';

@Component({
  selector: 'app-volume-sheet',
  standalone: true,
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-content class="vs-content" [fullscreen]="false">
      <div class="vs-wrap">
        <h2 class="vs-title">{{ title }}</h2>
        <p class="vs-message">{{ message }}</p>
        <ion-button expand="block" class="vs-ok" (click)="modalCtrl.dismiss()">{{ okLabel }}</ion-button>
      </div>
    </ion-content>
  `,
  styles: [`
    .vs-content { --background: var(--ion-background-color); }
    .vs-wrap { padding: 28px 20px 32px; display: flex; flex-direction: column; gap: 12px; }
    .vs-title { margin: 0; font-size: 1.25rem; font-weight: 700; text-align: center; }
    .vs-message { margin: 0 0 12px; text-align: center; color: var(--ion-color-medium); line-height: 1.45; }
    .vs-ok { --border-radius: 14px; min-height: 52px; font-weight: 600; }
  `],
})
export class VolumeSheetComponent {
  @Input() title = '';
  @Input() message = '';
  @Input() okLabel = 'OK';
  readonly modalCtrl = inject(ModalController);
}
