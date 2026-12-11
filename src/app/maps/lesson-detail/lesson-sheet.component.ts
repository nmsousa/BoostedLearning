/**
 * Lesson sheet: one modal for the two things the level page should not carry
 * inline — the full word list and the grammar explanation.
 *
 * Opened from the header (words) and from the grammar button (rule), so the
 * level page stays a clean list of activities.
 */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonicModule, ModalController } from '@ionic/angular/lazy';
import { I18nAngularService } from '../../services/i18n.service';
import { GenderBadgeComponent } from '../../shared/gender-badge.component';
import { RegisterBadgeComponent } from '../../shared/register-badge.component';
import type { Register } from '../../shared/register';
import { splitSentences } from '../../shared/sentence-lines';
import { stripGlossNotes } from '../../shared/gloss-text';

export type LessonSheetKind = 'words' | 'grammar';

export interface SheetWord {
  fr: string;
  en: string;
  /** Learner-facing explanation (article, agreement, usage, register). */
  note?: string;
  gender?: 'm' | 'f' | null;
  register?: Register | null;
}

@Component({
  selector: 'app-lesson-sheet',
  standalone: true,
  imports: [CommonModule, IonicModule, GenderBadgeComponent, RegisterBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
      <ion-header class="ls-header ion-no-border">
        <ion-toolbar>
          <ion-title>{{ title }}</ion-title>
          <ion-buttons slot="end">
            <ion-button class="ls-close" (click)="close()" [attr.aria-label]="t('tier.close')">
              <ion-icon name="close-outline" aria-hidden="true"></ion-icon>
            </ion-button>
          </ion-buttons>
        </ion-toolbar>
      </ion-header>

      <ion-content class="ls-content" [fullscreen]="true">
        @if (kind === 'words') {
        <div class="ls-wrap">
          <p class="ls-lead">{{ words.length }} {{ t('tier.wordsUnit') }}</p>
          <ul class="ls-words">
            @for (w of words; track w.fr) {
              <li class="ls-word">
                <div class="ls-word-text">
                  <span class="ls-word-fr">{{ w.fr }}</span>
                  <span class="ls-word-en">{{ w.en }}</span>
                  @if (w.note) { <span class="ls-word-note">{{ w.note }}</span> }
                </div>
                <span class="ls-badges">
                  @if (w.gender) {
                    <app-gender-badge [gender]="w.gender" [fr]="w.fr"></app-gender-badge>
                  }
                  @if (w.register) {
                    <app-register-badge [register]="w.register"></app-register-badge>
                  }
                </span>
              </li>
            }
          </ul>
        </div>
      } @else {
        <div class="ls-wrap ls-grammar">
          @if (grammar) {
            <section class="ls-rule-card">
              <span class="ls-eyebrow">
                <ion-icon name="bulb-outline" aria-hidden="true"></ion-icon>
                {{ t('tier.grammarTip') }}
              </span>
              <p class="ls-rule">{{ clean(grammar) }}</p>
            </section>
          }

 @if (explanationLines.length) {
 <section class="ls-block">
 <h2 class="ls-block-title">{{ t('tier.grammarMore') }}</h2>
 <div class="ls-lines">
 @for (line of explanationLines; track $index) {
 <p class="ls-body">{{ line }}</p>
 }
 </div>
 </section>
 }

          @if (grammarExamples.length) {
            <section class="ls-block">
              <h2 class="ls-block-title">{{ t('tier.grammarExamples') }}</h2>
              <ul class="ls-examples">
                @for (ex of grammarExamples; track ex) {
                  <li class="ls-example">{{ clean(ex) }}</li>
                }
              </ul>
            </section>
          }

          <!-- Way out of the lesson: the whole grammar book, on this rule. -->
          <button type="button" class="ls-all" (click)="openAllGrammar()">
            <ion-icon name="book-outline" aria-hidden="true"></ion-icon>
            <span>{{ t('tier.grammarAll') }}</span>
            <ion-icon name="chevron-forward" class="ls-all-chev" aria-hidden="true"></ion-icon>
          </button>
        </div>
      }
    </ion-content>
    `,
    styles: [`
      :host { display: flex; flex-direction: column; height: 100%; }
      .ls-header ion-toolbar {
        --background: #1a1346; --color: #eef1ff; --border-width: 0;
        --min-height: 56px; padding-top: env(safe-area-inset-top);
      }
      .ls-header ion-title { font-size: 1rem; font-weight: 700; }
      .ls-close { --color: #c6cbf0; font-size: 22px; }

      .ls-content {
        --background: linear-gradient(180deg, #1a1346, #0b0a24);
        --padding-bottom: calc(28px + var(--ion-safe-area-bottom, 0px));
        color: #eef1ff;
      }
      .ls-content::part(scroll) { scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.15) transparent; }

      .ls-wrap { max-width: 560px; margin: 0 auto; padding: 12px 16px 8px; }
      .ls-lead {
        margin: 0 2px 12px; font-size: 0.74rem; font-weight: 800; letter-spacing: 0.08em;
        text-transform: uppercase; color: #aeb4e6;
      }

      /* ── Words ─────────────────────────────────────────────────────────── */
      .ls-words { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
      .ls-word {
        display: flex; align-items: center; gap: 12px; padding: 12px 14px;
        border-radius: 14px; background: rgba(255, 255, 255, 0.05);
      }
      .ls-word-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
      .ls-word-fr { font-weight: 700; font-size: 0.98rem; overflow-wrap: anywhere; }
      .ls-word-en { font-size: 0.84rem; color: #c6cbf0; }
      .ls-word-note { font-size: 0.72rem; line-height: 1.35; color: #9aa3c7; }
      .ls-badges { display: inline-flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }

      /* ── Grammar ───────────────────────────────────────────────────────── */
      .ls-grammar { display: flex; flex-direction: column; gap: 20px; padding-top: 4px; }
      .ls-rule-card {
        position: relative; overflow: hidden;
        padding: 16px 18px 18px 20px; border-radius: 18px;
        background: linear-gradient(145deg, rgba(122, 96, 255, 0.22), rgba(10, 9, 35, 0.35));
        border: 1px solid rgba(150, 130, 255, 0.25);
      }
      .ls-rule-card::before {
        content: ''; position: absolute; left: 0; top: 14px; bottom: 14px; width: 3px;
        border-radius: 0 3px 3px 0; background: #8ea2ff;
      }
      .ls-eyebrow {
        display: inline-flex; align-items: center; gap: 6px; margin-bottom: 10px;
        font-size: 0.7rem; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase;
        color: #cfc6ff;
      }
      .ls-eyebrow ion-icon { font-size: 15px; color: #ffd76a; }
      .ls-rule { margin: 0; font-size: 1.02rem; line-height: 1.65; font-weight: 600; color: #f1f3ff; }
      .ls-block { padding: 0 2px; }
      .ls-block-title {
        margin: 0 0 8px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.09em;
        text-transform: uppercase; color: #aeb4e6;
      }
      .ls-body { margin: 0; font-size: 0.95rem; line-height: 1.7; color: #dcdefa; }
 .ls-lines { display: flex; flex-direction: column; gap: 10px; }
 .ls-lines .ls-body {
 padding: 10px 12px; border-radius: 12px;
 background: rgba(255, 255, 255, 0.04);
 border-left: 2px solid rgba(255, 215, 106, 0.45);
 }
      .ls-examples { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
      .ls-example {
        padding: 12px 14px; border-radius: 12px; font-size: 0.95rem; line-height: 1.5;
        color: #eef1ff; background: rgba(255, 255, 255, 0.04);
        border-left: 2px solid rgba(142, 162, 255, 0.55);
      }
      .ls-all {
        display: flex; align-items: center; gap: 10px; width: 100%;
        margin-top: 2px; padding: 14px 16px; border-radius: 14px;
        border: 1px solid rgba(150, 130, 255, 0.3);
        background: rgba(122, 96, 255, 0.14);
        color: #e3e6ff; font-size: 0.95rem; font-weight: 700; text-align: left; cursor: pointer;

        ion-icon { font-size: 19px; color: #c9c0ff; }
        .ls-all-chev { margin-left: auto; color: #8f97d6; }
        &:active { background: rgba(122, 96, 255, 0.24); }
      }
    `],
  })
  export class LessonSheetComponent {
    private modalCtrl = inject(ModalController);
    private router = inject(Router);
    private i18n = inject(I18nAngularService);

    @Input() kind: LessonSheetKind = 'words';
    @Input() title = '';
    @Input() words: SheetWord[] = [];
    @Input() grammar = '';
    @Input() grammarExplanation = '';
    @Input() grammarExamples: string[] = [];
    /** Grammar-hub id of this lesson's rule, for the deep link. */
    @Input() grammarPointId = '';

 /**
 * The explanation is authored as running prose ("Bonjour is the normal
 * daytime greeting. Bonsoir is used in the evening. …"); split it into
 * sentences so the sheet reads as separate lines, not one block.
 */
 get explanationLines(): string[] { return splitSentences(stripGlossNotes(this.grammarExplanation)); }

    t(key: string): string { return this.i18n.t(key); }

 clean(text: string): string { return stripGlossNotes(text); }

    async close(): Promise<void> { await this.modalCtrl.dismiss(); }

    /** Leave the lesson for the grammar hub, opened on this rule. */
    async openAllGrammar(): Promise<void> {
      // `/grammar` is a root route. Carry this lesson's URL so the hub's back
      // button returns here even when the Ionic stack has no page to pop
      // (deep link, restored session) instead of falling back to Home.
      const from = this.router.url;
      await this.modalCtrl.dismiss();
      void this.router.navigate(['/grammar'], {
        queryParams: {
          ...(this.grammarPointId ? { point: this.grammarPointId } : {}),
          from,
        },
      });
    }
  }
