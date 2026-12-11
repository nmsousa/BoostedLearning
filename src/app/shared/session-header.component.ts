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
      <!-- The X is a plain toolbar button in the start slot: the exact markup
           every mode used before the shared header, so it keeps Ionic's own
           size and tap target. Do not add classes, fill or padding overrides. -->
      <ion-buttons slot="start">
        <ion-button (click)="closed.emit()" [attr.aria-label]="'mode.close' | translate">
          <ion-icon slot="icon-only" name="close-outline"></ion-icon>
        </ion-button>
      </ion-buttons>
      @if (showProgress) {
        <!-- Default slot: Ionic wraps it in .toolbar-content (flex: 1), so the
             bar takes the space to the right of the X. -->
        <div class="session-progress">
          <app-game-progress
            [total]="total"
            [filled]="filled"
            [results]="results"
            [full]="full"
            [label]="'mode.progress' | translate"></app-game-progress>
        </div>
      }
      <!-- A page that needs its own header content instead of the bar (Learn's
           progress row and outline button) projects it here; it shares the same
           default slot, so it also sits to the right of the X. -->
      <ng-content></ng-content>
    </ion-toolbar>
  `,
  styles: [`
    :host { display: block; }

    .session-progress {
      display: flex;
      align-items: center;
      width: 100%;
      min-width: 0;
      padding-inline: 8px 16px;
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
  /** True once the session is finished: the bar turns gold. */
  @Input() full = false;
  /** Header X. */
  @Output() closed = new EventEmitter<void>();
}
