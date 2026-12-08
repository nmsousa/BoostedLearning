/**
 * Shared header for every game session: a close (X) button with the session
 * progress bar immediately to its right.
 *
 * The bar is the one shared `app-game-progress` component, so all modes keep
 * the same slice count, colours and spacing. Pages keep their own <ion-header>
 * (Ionic expects it beside <ion-content>) and put this component inside it.
 *
 * @module app/shared
 */
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import type { ProgressResult } from './game-progress.component';

@Component({
  selector: 'app-session-header',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-toolbar>
      <div class="session-head">
        <ion-button
          fill="clear"
          class="session-close"
          (click)="closed.emit()"
          [attr.aria-label]="'mode.close' | translate">
          <ion-icon slot="icon-only" name="close-outline"></ion-icon>
        </ion-button>
        @if (showProgress) {
          <div class="session-progress">
            <app-game-progress
              [total]="total"
              [filled]="filled"
              [results]="results"
              [label]="'mode.progress' | translate"></app-game-progress>
          </div>
        }
      </div>
    </ion-toolbar>
  `,
  styles: [`
    :host { display: block; }

    ion-toolbar {
      --padding-start: 0;
      --padding-end: 16px;
      --min-height: 56px;
    }

    .session-head {
      display: flex;
      align-items: center;
      width: 100%;
      min-width: 0;
      min-height: 56px;
    }

    .session-close {
      flex: 0 0 auto;
      margin: 0;
      --padding-start: 8px;
      --padding-end: 8px;
    }

    .session-progress {
      flex: 1 1 auto;
      min-width: 0;
      display: flex;
      align-items: center;
    }
  `],
})
export class SessionHeaderComponent {
  /** Number of exercises in the session. */
  @Input() total = 0;
  /** How many exercises have been answered/checked so far. */
  @Input() filled = 0;
  /** Optional per-slice result (green/red), indexed like the exercises. */
  @Input() results: readonly ProgressResult[] = [];
  /** False while the session is loading or on its summary screen. */
  @Input() showProgress = true;
  /** Header X. */
  @Output() closed = new EventEmitter<void>();
}
