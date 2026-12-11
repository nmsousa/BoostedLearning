/**
 * Exit Confirm
 *
 * Shared "lose progress?" confirmation used by every mid-session exercise
 * (Write, Quiz, Match, Builder) when the user tries to leave via the header X
 * or the Android hardware/gesture back.
 *
 * The flow (matches what the user asked for):
 *   - back/X with progress to lose → show the confirm as a bottom sheet;
 *   - back again → close the confirm and stay on the exercise (the next back
 *     asks again); only Leave / the sheet's Leave button navigates away;
 *   - a single predictive-back swipe (which fires several back ticks) can't
 *     flash the confirm open-and-closed in one gesture, nor re-open it right
 *     after it closes — short time guards absorb the trailing ticks.
 *
 * The sheet itself is AppDialogService's — the one dialog body the whole app
 * uses (see AppDialogSheetComponent), so it can never drift from the other
 * confirms/messages. This service only owns the gesture timing and the
 * stay/leave roles.
 *
 * The confirm sheet carries the `exit-confirm` class so the global back
 * handler (app.component.dismissTopOverlay) SKIPS it — a back press on the open
 * confirm must flow to this service (close + stay), not be silently dismissed.
 *
 * @module app/services
 */

import { Injectable, inject } from '@angular/core';
import { I18nAngularService } from './i18n.service';
import { AppDialogService } from './app-dialog.service';

/** Optional sheet copy; defaults to the study-session wording. */
export interface ExitConfirmCopy { header: string; message: string; }

@Injectable({ providedIn: 'root' })
export class ExitConfirmService {
  private dialogs = inject(AppDialogService);
  private i18n = inject(I18nAngularService);

  /** Marker class the global back handler looks for to skip auto-dismiss. */
  static readonly MARKER_CLASS = 'exit-confirm';

  private modal: HTMLIonModalElement | null = null;
  private open = false;
  /** Before this, back won't act on the open confirm (absorbs the opening
   *  swipe's trailing ticks so one gesture doesn't open+close it). */
  private interactableAt = 0;
  /** After the confirm closes, back is swallowed until this, so trailing ticks
   *  of the same swipe don't immediately re-open it. */
  private suppressedUntil = 0;
  /** Called when the confirm is dismissed without committing (Stay). */
  private onStay: (() => void) | null = null;
  private lastHeader = '';
  private lastMessage = '';
  /** True once Leave has committed to leaving. */
  private committed = false;

  /** True while the confirm is on screen (pages can suspend focus/keyboard). */
  get isOpen(): boolean { return this.open; }

  /**
   * Handle a back/close request for a mode.
   *
   * @param hasProgress whether there is unsaved progress worth confirming.
   * @param onLeave     navigates away (the page's close()). Called immediately
   *                    when there's nothing to lose, or when Leave is chosen.
   * @param onStay      optional: runs when the confirm is cancelled (page stays).
   * @returns true when the press was handled (caller must NOT also navigate).
   */
  async request(hasProgress: boolean, onLeave: () => void, onStay?: () => void, copy?: ExitConfirmCopy): Promise<boolean> {
    // Confirm already up → back simply closes it and keeps the exercise open.
    // Ignore the trailing ticks of the swipe that just opened it (same gesture).
    if (this.open) {
      if (Date.now() < this.interactableAt) return true;
      this.suppressedUntil = Date.now() + 700;
      await this.dismiss();
      return true;
    }
    // Swallow trailing ticks of a swipe that just closed the confirm.
    if (Date.now() < this.suppressedUntil) return true;
    // Nothing to lose → leave straight away.
    if (!hasProgress) { onLeave(); return true; }
    // Otherwise present the confirm and claim the press.
    await this.present(onLeave, onStay, copy);
    return true;
  }

  /** Present the confirm sheet. Stay keeps the page; Leave runs onLeave. */
  private async present(onLeave: () => void, onStay?: () => void, copy?: ExitConfirmCopy): Promise<void> {
    if (this.open) return;
    this.open = true;
    this.committed = false;
    this.onStay = onStay ?? null;
    this.interactableAt = Date.now() + 500;

    this.lastHeader = copy?.header ?? this.i18n.t('mode.endStudyHeader');
    this.lastMessage = copy?.message ?? this.i18n.t('mode.endStudyMessage');
    // The SAME sheet every other confirm/message in the app uses
    // (AppDialogService): one look, auto height, shared spacing. Choosing Stay
    // dismisses with role 'stay' (the matrix the page's onStay expects);
    // Leave runs onLeave below.
    const modal = await this.dialogs.create({
      header: this.lastHeader,
      message: this.lastMessage,
      cssClass: [ExitConfirmService.MARKER_CLASS],
      buttons: [
        { text: this.i18n.t('mode.stay'), handler: () => { void modal.dismiss(null, 'stay'); } },
        { text: this.i18n.t('mode.leave'), role: 'cancel', handler: () => { void modal.dismiss(null, 'leave'); } },
      ],
    });
    this.modal = modal;
    void modal.onDidDismiss().then(({ role }) => {
      this.suppressedUntil = Date.now() + 700;
      this.open = false;
      this.modal = null;
      if (role === 'leave') {
        this.committed = true;
        this.onStay = null;
        onLeave();
        return;
      }
      const stay = this.onStay;
      this.onStay = null;
      if (!this.committed) stay?.();
    });
    await modal.present();
  }

  /** Dismiss the confirm sheet if it's showing. */
  async dismiss(): Promise<void> {
    const m = this.modal;
    this.cleanup();
    try { await m?.dismiss(); } catch { /* ignore */ }
  }

  private cleanup(): void {
    this.open = false;
    this.modal = null;
  }

  /** Clear state when a page leaves, so a stale confirm ref can't linger. */
  reset(): void {
    this.cleanup();
    this.interactableAt = 0;
    this.suppressedUntil = 0;
    this.onStay = null;
    this.committed = false;
  }
}
