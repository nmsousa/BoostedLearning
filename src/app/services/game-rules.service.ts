/**
 * Game rules pop-ups shared by every game page:
 *  - `stopEarly`: the encouraging message shown when a round is stopped because
 *    more than half of the answers were wrong (see shared/star-rules.ts);
 *  - `showRules`: ADMIN ONLY — how stars are earned in the current round.
 *
 * @module app/services
 */
import { Injectable, inject } from '@angular/core';
import { AppDialogService } from './app-dialog.service';
import { I18nAngularService } from './i18n.service';

@Injectable({ providedIn: 'root' })
export class GameRulesService {
  private alerts = inject(AppDialogService);
  private i18n = inject(I18nAngularService);
  private stopping = false;

  /**
   * Stop the round: an encouraging sheet with a filled primary action and an
   * outlined secondary one. Nothing is saved for a stopped round.
   *
   * - `leave` (back to the level page) is what the primary button does when
   *   there is nothing to start over (the default, used by Quiz/Match/Mix/Study).
   * - `onRetry` makes the primary button start the round again in place;
   *   `onLeave` then becomes the outlined secondary button.
   *
   * Safe to call more than once (only one message is shown).
   */
  async stopEarly(opts: {
    onLeave: () => void;
    onRetry?: () => void;
  }): Promise<void> {
    if (this.stopping) return;
    this.stopping = true;
    try {
      const retry = opts.onRetry;
      const alert = await this.alerts.create({
        header: this.i18n.t('mode.stopEarlyTitle'),
        message: this.i18n.t('mode.stopEarlyBody'),
        backdropDismiss: false,
        buttons: retry
          ? [
              { text: this.i18n.t('mode.stopEarlyButton'), role: 'confirm' },
              // Outlined secondary, like the End session button of a study round.
              { text: this.i18n.t('mode.stopEarlyLeave'), role: 'leave-outline' },
            ]
          : [{ text: this.i18n.t('mode.stopEarlyButton'), role: 'confirm' }],
        cssClass: 'stop-early-alert',
      });
      await alert.present();
      const { role } = await alert.onDidDismiss();
      if (retry) {
        if (role === 'confirm') { retry(); return; }
        opts.onLeave();
        return;
      }
    } finally {
      this.stopping = false;
    }
    opts.onLeave();
  }

  /** ADMIN: show how stars are earned in this round (pre-formatted text). */
  async showRules(text: string): Promise<void> {
    const alert = await this.alerts.create({
      header: this.i18n.t('admin.rulesTitle'),
      message: text,
      buttons: [{ text: this.i18n.t('common.close'), role: 'cancel' }],
      cssClass: ['admin-alert', 'rules-alert'],
    });
    await alert.present();
  }
}
