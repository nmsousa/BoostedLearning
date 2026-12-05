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
 * Centralised here (rather than copied into each page) so all four modes behave
 * identically and the fiddly gesture timing lives in one place.
 *
 * The confirm sheet carries the `exit-confirm` class so the global back
 * handler (app.component.dismissTopOverlay) SKIPS it — a back press on the open
 * confirm must flow to this service (close + stay), not be silently dismissed.
 *
 * @module app/services
 */

import { Injectable, Injector, inject } from '@angular/core';
import { ModalController } from '@ionic/angular/lazy';
import { I18nAngularService } from './i18n.service';
import { ExitConfirmSheetComponent } from '../shared/exit-confirm-sheet.component';

/** Optional sheet copy; defaults to the study-session wording. */
export interface ExitConfirmCopy { header: string; message: string; }

@Injectable({ providedIn: 'root' })
export class ExitConfirmService {
  private injector = inject(Injector);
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
    // Resolved lazily: field-injecting ModalController here is unreliable (see tier-detail).
    const modalCtrl = this.injector.get(ModalController);
    const modal = await modalCtrl.create({
      component: ExitConfirmSheetComponent,
      componentProps: {
        header: this.lastHeader,
        message: this.lastMessage,
        stayLabel: this.i18n.t('mode.stay'),
        leaveLabel: this.i18n.t('mode.leave'),
      },
      cssClass: [ExitConfirmService.MARKER_CLASS, 'exit-confirm-sheet'],
      ...this.sheetSizing(),
      handle: true,
      backdropDismiss: true,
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

  /**
   * Breakpoints that fit the sheet to its content (Ionic can't auto-size a sheet,
   * so the open height is a fraction of the sheet's own height). Measured from a
   * probe render of the content, capped at half the screen. Falls back to 50%.
   */
  private sheetSizing(): { breakpoints: number[]; initialBreakpoint: number } {
    const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] ?? c));
    const probe = document.createElement('div');
    // Mirrors ExitConfirmSheetComponent's styles — including the two action
    // buttons — so the measured height is the content's real height, not an
    // estimate with a large fixed "chrome" allowance.
    probe.style.cssText = 'position:fixed;visibility:hidden;left:-9999px;top:0;box-sizing:border-box;'
      + 'width:min(100vw,640px);padding:22px 20px 20px;display:flex;flex-direction:column;gap:10px;'
      + 'font-size:16px;line-height:1.4;font-family:inherit;';
    probe.innerHTML = `<h2 style="margin:0;font-size:1.15rem;font-weight:700;text-align:center">${esc(this.lastHeader)}</h2>`
      + `<p style="margin:0;text-align:center">${esc(this.lastMessage)}</p>`
      + '<div style="display:flex;flex-direction:column;gap:10px;margin-top:4px">'
      + '<div style="min-height:48px"></div><div style="min-height:48px"></div></div>';
    document.body.appendChild(probe);
    // The sheet handle and bottom safe-area are the only extra chrome.
    const chrome = 34;
    const viewport = window.innerHeight || 800;
    const contentHeight = probe.getBoundingClientRect().height;
    probe.remove();
    const h = Math.min(viewport * 0.5, contentHeight + chrome);
    const ratio = Math.min(0.5, Math.max(0.3, h / viewport));
    return { breakpoints: [0, ratio], initialBreakpoint: ratio };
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
