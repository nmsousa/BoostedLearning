/**
 * Add Word Service
 *
 * Shows a small localized prompt (word + translations) and adds a custom card
 * to the given language's deck. Shared by the practice mode pages so the user
 * can add vocabulary without going into Settings.
 *
 * @module app/services
 */

import { Injectable, inject } from '@angular/core';
import { ActionSheetController } from '@ionic/angular';
import { AppDialogService } from './app-dialog.service';
import { VocabularyService } from './vocabulary.service';
import { SettingsService } from './settings.service';
import { I18nAngularService } from './i18n.service';
import { FeedbackService } from './feedback.service';

/** Options for the practice-page header menu. */
export interface ModeMenuOptions {
  /** Target language code for adding words. */
  languageCode?: string;
  /** The word currently shown (used by the problem report). */
  currentWord?: string | null;
  /** Practice mode name (e.g. 'Quiz'), included in a problem report. */
  modeName?: string;
  /** The expected/correct answer for the current word (for a report). */
  correctAnswer?: string | null;
  /**
   * Which set of report reasons to show. 'exercise' (default) lists word/
   * translation/audio problems; 'generic' is for pages with no current word
   * (home, settings, your words) and lists visual-bug / generic-feedback
   * options instead.
   */
  reportContext?: 'exercise' | 'generic';
}

@Injectable({
  providedIn: 'root',
})
export class AddWordService {
  private alertCtrl = inject(AppDialogService);
  private toastCtrl = inject(AppDialogService);
  private actionSheet = inject(ActionSheetController);
  private vocabulary = inject(VocabularyService);
  private settings = inject(SettingsService);
  private i18n = inject(I18nAngularService);
  private feedback = inject(FeedbackService);

  /** Localized display name of a language code, falling back to the code. */
  private langName(code: string): string {
    const key = `langName.${code}`;
    const name = this.i18n.t(key);
    return name === key ? code.toUpperCase() : name;
  }

  /** DEV-only: pick a star rating, then run the callback. */
  async promptAdminComplete(
    cb: (stars: 0 | 1 | 2 | 3) => void,
    header = 'Admin · completar nível com…',
  ): Promise<void> {
    const sheet = await this.actionSheet.create({
      header,
      cssClass: 'mode-menu-sheet',
      buttons: [
        { text: '0 estrelas (falhei — não conta)', icon: 'ellipse-outline', handler: () => cb(0) },
        { text: '1 estrela', icon: 'star-half-outline', handler: () => cb(1) },
        { text: '2 estrelas', icon: 'star-outline', handler: () => cb(2) },
        { text: '3 estrelas', icon: 'star', handler: () => cb(3) },
        { text: this.i18n.t('common.cancel'), icon: 'close-outline', role: 'cancel' },
      ],
    });
    await sheet.present();
  }

  /**
   * Show a short "report a problem" form (checkbox reasons + optional note) and
   * deliver the report to the developer by composing a mailto: — the same
   * channel used by the custom-card export. The current word, mode, language
   * and expected answer are attached so a report is actionable.
   */
  async reportProblem(opts: ModeMenuOptions = {}, langCode?: string): Promise<void> {
    const t = (k: string, p?: Record<string, string | number>) => this.i18n.t(k, p);
    const lang = langCode ?? opts.languageCode ?? this.settings.learningLanguage();

    // Reasons depend on context: word/translation/audio problems only make
    // sense in an exercise. On generic pages (home, settings, your words) offer
    // visual-bug / generic-feedback options instead.
    const reasons: { value: string; labelKey: string }[] =
      opts.reportContext === 'generic'
        ? [
            { value: 'visualBug', labelKey: 'feedback.reason.visualBug' },
            { value: 'confusing', labelKey: 'feedback.reason.confusing' },
            { value: 'suggestion', labelKey: 'feedback.reason.suggestion' },
            { value: 'other', labelKey: 'feedback.reason.other' },
          ]
        : [
            { value: 'translationWrong', labelKey: 'feedback.reason.translationWrong' },
            { value: 'answerShouldCount', labelKey: 'feedback.reason.answerShouldCount' },
            { value: 'audioWrong', labelKey: 'feedback.reason.audioWrong' },
            { value: 'audioMissing', labelKey: 'feedback.reason.audioMissing' },
            { value: 'optionsConfusing', labelKey: 'feedback.reason.optionsConfusing' },
            { value: 'visualBug', labelKey: 'feedback.reason.visualBug' },
            { value: 'other', labelKey: 'feedback.reason.other' },
          ];

    const alert = await this.alertCtrl.create({
      header: t('feedback.report'),
      cssClass: 'report-alert',
      message: opts.currentWord
        ? t('feedback.aboutWord', { word: opts.currentWord })
        : t('feedback.intro'),
      inputs: [
        ...reasons.map(r => ({
          type: 'checkbox' as const,
          label: t(r.labelKey),
          value: r.value,
        })),
      ],
      buttons: [
        { text: t('common.cancel'), role: 'cancel' },
        {
          text: t('feedback.next'),
          handler: (checked: string[]) => {
            // Chain to a free-text step so the user can add detail (a single
            // Ionic alert can't reliably mix checkboxes + a textarea).
            void this.promptNoteAndSend(checked ?? [], opts, lang);
          },
        },
      ],
    });
    await alert.present();
  }

  /** Second step: optional free-text note, then submit. */
  private async promptNoteAndSend(checkedReasons: string[], opts: ModeMenuOptions, lang: string): Promise<void> {
    const t = (k: string, p?: Record<string, string | number>) => this.i18n.t(k, p);

    const alert = await this.alertCtrl.create({
      header: t('feedback.report'),
      cssClass: 'report-alert',
      message: t('feedback.noteIntro'),
      inputs: [
        { name: 'note', type: 'textarea', placeholder: t('feedback.notePlaceholder') },
      ],
      buttons: [
        { text: t('common.cancel'), role: 'cancel' },
        {
          text: t('feedback.submit'),
          handler: (data: { note?: string }) => {
            void this.sendReport(checkedReasons, data?.note ?? '', opts, lang);
          },
        },
      ],
    });
    await alert.present();
  }

  /** Deliver the report via FeedbackService (Worker → GitHub issue). Offline,
   *  it is saved and sent later — never by email — and the user is told so. */
  private async sendReport(checkedReasons: string[], note: string, opts: ModeMenuOptions, lang: string): Promise<void> {
    const result = await this.feedback.submit({
      reasons: checkedReasons,
      note,
      word: opts.currentWord ?? null,
      correctAnswer: opts.correctAnswer ?? null,
      modeName: opts.modeName ?? null,
      learningLanguage: lang,
    });
    await this.toast(this.i18n.t(result === 'sent' ? 'feedback.thanks' : 'feedback.queued'));
  }

  /**
   * Open a two-field prompt to add a word + translation(s) to the given
   * language (defaults to the currently selected learning language).
   * Returns true if a new card was added.
   */
  async promptAddWord(languageCode?: string): Promise<boolean> {
    const lang = languageCode ?? this.settings.learningLanguage();
    const t = (k: string, p?: Record<string, string | number>) => this.i18n.t(k, p);

    // Field labels name the actual languages: the word in the language being
    // learned, and its translation in the learner's base/origin language
    // (chosen when the study language was added).
    const targetName = this.langName(lang);
    const baseName = this.langName(this.settings.baseLanguage());
    const wordPlaceholder = t('mode.wordInLang', { lang: targetName });
    const translationPlaceholder = t('mode.wordInLang', { lang: baseName });

    return new Promise<boolean>(async (resolve) => {
      const alert = await this.alertCtrl.create({
        header: t('mode.addWord'),
        message: t('mode.addWordMsg'),
        inputs: [
          { name: 'word', type: 'text', placeholder: wordPlaceholder, attributes: { autocapitalize: 'off' } },
          { name: 'translations', type: 'text', placeholder: translationPlaceholder },
        ],
        buttons: [
          { text: t('common.cancel'), role: 'cancel', handler: () => resolve(false) },
          {
            text: t('mode.add'),
            handler: async (data: { word: string; translations: string }) => {
              const added = await this.add(data.word, data.translations, lang);
              resolve(added);
              return true;
            },
          },
        ],
      });
      await alert.present();
    });
  }

  private async add(word: string, translationsRaw: string, lang: string): Promise<boolean> {
    const text = (word ?? '').trim();
    const translations = (translationsRaw ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    if (!text || translations.length === 0) {
      await this.toast(this.i18n.t('mode.addFailedToast'));
      return false;
    }

    const result = await this.vocabulary.addManualCard(text, translations, lang);
    if (!result) {
      await this.toast(this.i18n.t('mode.addFailedToast'));
      return false;
    }
    if (result.isDuplicate) {
      await this.toast(this.i18n.t('mode.duplicateToast'));
      return false;
    }

    await this.toast(this.i18n.t('mode.addedToast'));
    return true;
  }

  private async toast(message: string): Promise<void> {
    const t = await this.toastCtrl.toast({ message, duration: 2200, position: 'bottom' });
    await t.present();
  }
}
