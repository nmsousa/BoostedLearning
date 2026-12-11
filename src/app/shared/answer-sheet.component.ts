/**
 * Answer sheet: the bottom sheet every exercise shows once a question is
 * answered. Correct → a green sheet with "Correct!" and a green Next button;
 * wrong → a red sheet with "Incorrect", the correct answer and a red Ok button.
 *
 * It is an overlay pinned to the bottom of the page (not a modal): the exercise
 * above it stays visible and in place, so showing or hiding the sheet never
 * moves the layout. The page keeps the sheet's slot free with
 * `.has-answer-sheet` (see global.scss) where its content reaches that low.
 *
 * @module app/shared
 */
import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, OnChanges, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { I18nAngularService } from '../services/i18n.service';
import { hasOpenOverlay, hasShortcutModifier, isEnabledControl, isPageVisible, isTypingTarget } from './keyboard';

export type AnswerSheetResult = 'correct' | 'wrong';

@Component({
  selector: 'app-answer-sheet',
  standalone: true,
  imports: [CommonModule, IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div *ngIf="result" class="as-sheet" [class.is-correct]="result === 'correct'" [class.is-wrong]="result === 'wrong'"
      role="status" aria-live="polite">
      <div class="as-head">
        <ion-icon class="as-icon" [name]="result === 'correct' ? 'checkmark-circle' : 'close-circle'" aria-hidden="true"></ion-icon>
        <span class="as-title">{{ t(result === 'correct' ? 'feedback.correct' : 'feedback.incorrect') }}</span>
        <!-- Reporting lives in this corner of the sheet (not in the header menu):
             the learner reports the exercise they just answered. -->
        <button *ngIf="canReport" type="button" class="as-report" (click)="report.emit()"
          [attr.aria-label]="t('feedback.report')">
          <ion-icon name="flag-outline" aria-hidden="true"></ion-icon>
          <span>{{ t('feedback.report') }}</span>
        </button>
      </div>
      <p class="as-answer" *ngIf="result === 'wrong' && answer">
        <span class="as-answer-label">{{ t('feedback.correctAnswerLabel') }}</span>
        <span class="as-answer-text" *ngIf="sentenceParts as p; else plainAnswer"><ng-container *ngIf="p.before">{{ p.before }}&nbsp;</ng-container><span class="as-key">{{ answer }}</span><ng-container *ngIf="p.after">&nbsp;{{ p.after }}</ng-container></span>
        <ng-template #plainAnswer><span class="as-answer-text">{{ answer }}</span></ng-template>
      </p>
      <p class="as-detail" *ngIf="detail">{{ detail }}</p>
      <button type="button" class="as-btn" (click)="action.emit()">
        {{ actionLabel || t(result === 'correct' ? 'common.next' : 'common.ok') }}
      </button>
    </div>
  `,
  styles: [`
    :host { display: contents; }

    .as-sheet {
      position: fixed;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 60;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 16px 18px calc(16px + env(safe-area-inset-bottom, 0px));
      border-radius: 22px 22px 0 0;
      box-shadow: 0 -10px 32px rgba(0, 0, 0, 0.45);
      animation: as-rise 0.22s ease-out both;
      --as-accent: var(--ion-color-success);
      background:
        linear-gradient(color-mix(in srgb, var(--as-accent) 16%, transparent), color-mix(in srgb, var(--as-accent) 16%, transparent)),
        var(--ion-color-step-50, #1b2230);
      border-top: 2px solid var(--as-accent);
    }
    .as-sheet.is-wrong { --as-accent: var(--ion-color-danger); }

    .as-head { display: flex; align-items: center; gap: 10px; }
    /* The title takes the free width so the report link sits in the corner. */
    .as-head .as-title { flex: 1 1 auto; min-width: 0; }
    .as-icon { font-size: 1.9rem; color: var(--as-accent); flex: none; }
    .as-title { font-size: 1.3rem; font-weight: 800; color: var(--as-accent); }

    .as-answer { margin: 0; display: flex; flex-direction: column; gap: 2px; }
    .as-answer-label { font-size: 0.78rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--as-accent); }
    .as-answer-text { font-size: 1.1rem; font-weight: 600; color: var(--ion-text-color, #fff); overflow-wrap: anywhere; }
    /* The correct word inside the full sentence: underlined, so the answer is
       readable in its own sentence instead of as a bare word. */
    .as-key { font-weight: 800; text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 2px; }
    .as-detail { margin: 0; color: var(--ion-color-medium); overflow-wrap: anywhere; }

    /* Top-right corner of the sheet, level with the title. */
    .as-report {
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin: -4px -8px -4px 0;
      padding: 6px 8px;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--ion-color-medium);
      font: inherit;
      font-size: 0.78rem;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
    }
    .as-report ion-icon { font-size: 0.95rem; }
    .as-report:active { background: rgba(var(--ion-text-color-rgb, 255, 255, 255), 0.1); }
    .as-report:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

    /* A little air between the answer line and the action button; the sheet's
       own gap already spaces the rest, so the total is ~22px. */
    .as-btn {
      margin-top: 14px;
      min-height: 50px;
      border: 0;
      border-radius: 14px;
      font: inherit;
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #fff;
      background: var(--as-accent);
      cursor: pointer;
    }
    .as-btn:active { filter: brightness(0.92); }
    .as-btn:focus-visible { outline: 3px solid #fff; outline-offset: 2px; }

    @keyframes as-rise {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      .as-sheet { animation: none; }
    }
  `],
})
export class AnswerSheetComponent implements OnChanges {
  /** null hides the sheet. */
  @Input() result: AnswerSheetResult | null = null;
  /** The correct answer, shown (labelled) when the answer was wrong. */
  @Input() answer: string | null = null;
  /** Extra line under the title, for either result (e.g. the full sentence). */
  @Input() detail: string | null = null;
  /**
   * The full sentence the answer belongs to. When it contains `answer`, the
   * wrong-result line shows the whole sentence with that word underlined
   * (Blanks / Write++), so the key word is read in context.
   */
  @Input() sentence: string | null = null;
  /**
   * The sentence split around the blank ("" when not split): used as-is, so the
   * answer shown is the exact option the exercise offered ("va" the slot's
   * capital included) and a closing mark that the words don't carry ("va ?")
   * still ends the sentence.
   */
  @Input() before: string | null = null;
  @Input() after: string | null = null;
  /** Off by default: only pages that wire `report` show the report link. */
  @Input() canReport = false;
  /** Overrides the default Next (correct) / Ok (wrong) button label. */
  @Input() actionLabel: string | null = null;
  @Output() action = new EventEmitter<void>();
  @Output() report = new EventEmitter<void>();

  /** The sentence around the underlined answer, or null to show the bare answer. */
  sentenceParts: { before: string; after: string } | null = null;

  private i18n = inject(I18nAngularService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  t(key: string): string { return this.i18n.t(key); }

  ngOnChanges(): void {
    this.sentenceParts = this.before !== null || this.after !== null
      ? { before: this.before ?? '', after: this.after ?? '' }
      : splitAround(this.sentence, this.answer);
  }

  /**
   * On a laptop the sheet's button is the natural "press Enter to go on" —
   * the learner answered, the result is in front of them, one key should clear
   * it. Typing fields and focused controls keep their own Enter behaviour.
   */
  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.result || event.key !== 'Enter' || event.defaultPrevented || event.isComposing) return;
    if (hasShortcutModifier(event) || hasOpenOverlay() || !isPageVisible(this.host.nativeElement)) return;
    if (isTypingTarget(event.target) || isEnabledControl(event.target)) return;
    event.preventDefault();
    this.action.emit();
  }
}

/**
 * The sentence around the answer word: `{ before, after }`, or null when either
 * is missing or the word isn't in the sentence (the sheet then shows the bare
 * answer). Matching is case-insensitive: a sentence-initial answer takes its
 * capital from the slot (`optionLabel`), not from the word itself.
 */
export function splitAround(
  sentence: string | null | undefined, answer: string | null | undefined,
): { before: string; after: string } | null {
  const s = (sentence ?? '').trim();
  const a = (answer ?? '').trim();
  if (!s || !a) return null;
  const at = wordIndex(s, a);
  if (at < 0) return null;
  return { before: s.slice(0, at).trim(), after: s.slice(at + a.length).trim() };
}

/** Index of `word` in `text` (case-insensitive) as a whole word, or -1: "un"
 *  must not be found inside "Une". */
function wordIndex(text: string, word: string): number {
  const haystack = text.toLowerCase();
  const needle = word.toLowerCase();
  const isLetter = (c: string | undefined): boolean => !!c && /\p{L}/u.test(c);
  for (let from = 0; from <= haystack.length - needle.length;) {
    const i = haystack.indexOf(needle, from);
    if (i < 0) return -1;
    const beforeOk = !isLetter(haystack[i - 1]);
    const afterOk = !isLetter(haystack[i + needle.length]);
    if (beforeOk && afterOk) return i;
    from = i + 1;
  }
  return -1;
}
