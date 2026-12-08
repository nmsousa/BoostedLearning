/**
 * Shared session progress bar for every game mode.
 *
 * One solid slice per exercise of the session. A slice fills only when its
 * exercise has been answered/checked; from then on it can show the result
 * (green for right, red for wrong). Modes that have no per-item result simply
 * leave `results` empty and the slices fill in the neutral accent colour.
 *
 * Lives in the page header (after </ion-toolbar>) so it never covers the
 * exercise, exactly like the bar Blanks introduced.
 *
 * @module app/shared
 */
import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type ProgressResult = 'correct' | 'wrong' | null;

@Component({
  selector: 'app-game-progress',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="gp-bar"
      role="progressbar"
      [attr.aria-valuenow]="filled"
      aria-valuemin="0"
      [attr.aria-valuemax]="total"
      [attr.aria-label]="label || null">
      @for (n of slices; track n; let i = $index) {
        <span
          class="gp-slice"
          [class.done]="i < filled"
          [class.is-right]="i < filled && results[i] === 'correct'"
          [class.is-wrong]="i < filled && results[i] === 'wrong'"></span>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      max-width: 480px;
      margin: 0 auto;
      padding: 0 16px 8px;
      box-sizing: border-box;
    }

    .gp-bar {
      display: flex;
      align-items: center;
      gap: 4px;
      width: 100%;
    }

    .gp-slice {
      flex: 1 1 0;
      min-width: 0;
      height: 6px;
      border: 0;
      border-radius: 4px;
      background: rgba(148, 171, 214, 0.22);
      transition: none;
    }

    .gp-slice.done { background: var(--ion-color-primary); }
    .gp-slice.done.is-right { background: var(--ion-color-success); }
    .gp-slice.done.is-wrong { background: var(--ion-color-danger); }
  `],
})
export class GameProgressComponent {
  /** Number of exercises in the session. */
  @Input() total = 0;
  /** How many exercises have been answered/checked so far. */
  @Input() filled = 0;
  /** Optional per-slice result, indexed like the exercises. */
  @Input() results: readonly ProgressResult[] = [];
  /** Accessible name (localized "Progress"). */
  @Input() label = '';

  get slices(): number[] {
    return Array.from({ length: Math.max(0, this.total) }, (_, i) => i);
  }
}
