/**
 * Lesson sheet: one modal for the two things the level page should not carry
 * inline — the full word list and the grammar explanation.
 *
 * Opened from the header (words) and from the grammar button (rule), so the
 * level page stays a clean list of activities.
 */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ModalController } from '@ionic/angular/lazy';
import { I18nAngularService } from '../../services/i18n.service';
import { GenderBadgeComponent } from '../../shared/gender-badge.component';
import { RegisterBadgeComponent } from '../../shared/register-badge.component';
import type { Register } from '../../shared/register';

export type LessonSheetKind = 'words' | 'grammar';

export interface SheetWord {
  fr: string;
  en: string;
  gender?: 'm' | 'f' | null;
  register?: Register | null;
}

@Component({
  selector: 'app-lesson-sheet',
  standalone: true,
  imports: [CommonModule, IonicModule, GenderBadgeComponent, RegisterBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ion-header class="ls-header">
      <ion-toolbar>
        <ion-title>{{ title }}</ion-title>
        <ion-buttons slot="end">
          <ion-button (click)="close()" [attr.aria-label]="t('tier.close')">
            <ion-icon name="close-outline" aria-hidden="true"></ion-icon>
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ls-content">
      <div class="ls-wrap" *ngIf="kind === 'words'; else grammarTpl">
        <ul class="ls-words">
          <li *ngFor="let w of words; trackBy: trackWord">
            <div class="ls-word-text">
              <span class="ls-word-fr">{{ w.fr }}</span>
              <span class="ls-word-en">{{ w.en }}</span>
            </div>
            <span class="ls-badges">
              <app-gender-badge *ngIf="w.gender" [gender]="w.gender"></app-gender-badge>
              <app-register-badge *ngIf="w.register" [register]="w.register"></app-register-badge>
            </span>
          </li>
        </ul>
      </div>

      <ng-template #grammarTpl>
        <div class="ls-wrap">
          <p class="ls-grammar">{{ grammar }}</p>
          <p class="ls-grammar" *ngIf="grammarExplanation">{{ grammarExplanation }}</p>
          <ul class="ls-examples" *ngIf="grammarExamples?.length">
            <li *ngFor="let ex of grammarExamples">{{ ex }}</li>
          </ul>
        </div>
      </ng-template>
    </ion-content>
  `,
  styles: [`
    .ls-header ion-toolbar { --background: #1a1346; --color: #eef1ff; --border-width: 0; }
    .ls-content { --background: #0b0a24; color: #eef1ff; }
    .ls-wrap { padding: 8px 16px calc(24px + var(--ion-safe-area-bottom, 0px)); }
    .ls-words { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
    .ls-words li {
      display: flex; align-items: center; gap: 12px;
      padding: 12px 14px; border-radius: 14px;
      background: rgba(255, 255, 255, 0.05);
    }
    .ls-word-text { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .ls-word-fr { font-weight: 700; font-size: 0.98rem; overflow-wrap: anywhere; }
    .ls-word-en { font-size: 0.84rem; color: #c6cbf0; }
    .ls-badges { display: inline-flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
    .ls-grammar { margin: 0 0 12px; font-size: 0.95rem; line-height: 1.5; color: #e6e9ff; }
    .ls-examples { margin: 0; padding-left: 18px; color: #c6cbf0; font-size: 0.9rem; line-height: 1.6; }
  `],
})
export class LessonSheetComponent {
  private modalCtrl = inject(ModalController);
  private i18n = inject(I18nAngularService);

  @Input() kind: LessonSheetKind = 'words';
  @Input() title = '';
  @Input() words: SheetWord[] = [];
  @Input() grammar = '';
  @Input() grammarExplanation = '';
  @Input() grammarExamples: string[] = [];

  t(key: string): string { return this.i18n.t(key); }
  trackWord(_i: number, w: SheetWord): string { return w.fr; }

  async close(): Promise<void> { await this.modalCtrl.dismiss(); }
}
