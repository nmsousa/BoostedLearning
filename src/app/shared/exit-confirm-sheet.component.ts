/**
 * Exit confirm sheet: the bottom-sheet body used by ExitConfirmService when the
 * user tries to leave a mid-session exercise with unsaved progress.
 *
 * Stay dismisses with role 'stay'; Leave dismisses with role 'leave'. Dragging
 * the handle down or tapping the backdrop dismisses with no role (treated as Stay).
 */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { IonicModule, ModalController } from '@ionic/angular/lazy';

@Component({
  selector: 'app-exit-confirm-sheet',
  standalone: true,
  imports: [IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-content class="ecs-content" [fullscreen]="false">
      <div class="ecs-wrap">
        <h2 class="ecs-title">{{ header }}</h2>
        <p class="ecs-message">{{ message }}</p>
        <div class="ecs-actions">
          <ion-button expand="block" class="ecs-stay" (click)="modalCtrl.dismiss(null, 'stay')">
            {{ stayLabel }}
          </ion-button>
          <ion-button expand="block" fill="outline" class="ecs-leave" (click)="modalCtrl.dismiss(null, 'leave')">
            {{ leaveLabel }}
          </ion-button>
        </div>
      </div>
    </ion-content>
  `,
  styles: [`
    // A lifted surface (not the page background) makes the sheet's top edge
    // readable; the handle gap is deliberately a little larger than before.
    .ecs-content { --background: var(--ion-color-light); }
    .ecs-wrap { padding: 22px 20px 20px; display: flex; flex-direction: column; gap: 10px; }
    .ecs-title { margin: 0; font-size: 1.15rem; font-weight: 700; text-align: center; }
    .ecs-message { margin: 0; text-align: center; color: var(--ion-color-medium); line-height: 1.4; }
    .ecs-actions { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
    .ecs-stay { --border-radius: 14px; min-height: 48px; font-weight: 600; margin: 0; }
    .ecs-leave { --border-radius: 14px; min-height: 48px; font-weight: 600; --border-width: 2px; margin: 0; }
  `],
})
export class ExitConfirmSheetComponent {
  @Input() header = '';
  @Input() message = '';
  @Input() stayLabel = '';
  @Input() leaveLabel = '';

  readonly modalCtrl = inject(ModalController);
}
