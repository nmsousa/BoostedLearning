/**
 * Exercise Session base
 *
 * Centralises the hardware/gesture-back and "lose progress?" contract shared by
 * every game mode. A page only has to provide:
 *   - `hasProgress`: is there unsaved session work worth confirming?
 *   - `leave()`:     how to navigate away once the user commits.
 *
 * Everything else — the stable back handler, the shared confirm, the `leaving`
 * flag the route guard reads, and registration/cleanup with the global back
 * interceptor — lives here, so a new mode gets identical behaviour by
 * extending this class and calling `enterSession()` / `exitSession()` from its
 * Ionic lifecycle hooks.
 *
 * Write (StudyPage) keeps its own richer prompt (input focus/keyboard handling),
 * so it intentionally does not extend this class.
 *
 * @module app/exercises
 */

import { inject } from '@angular/core';
import { BackInterceptorService } from '../services/back-interceptor.service';
import { ExitConfirmService } from '../services/exit-confirm.service';

export abstract class ExerciseSessionBase {
  protected readonly exitConfirm = inject(ExitConfirmService);
  protected readonly backInterceptor = inject(BackInterceptorService);

  /** Set once the page has committed to leaving, so UnsavedExitGuard lets the
   *  navigation through instead of showing the confirm a second time. */
  leaving = false;

  /** True when there is unsaved progress worth confirming before leaving. */
  protected abstract get hasProgress(): boolean;

  /** Navigate away once the user has confirmed (or there was nothing to lose). */
  protected abstract leave(): void;

  /** Stable handler registered with the global BackInterceptorService. */
  protected readonly onHardwareBack: () => Promise<boolean> =
    () => this.exitConfirm.request(this.hasProgress, () => this.leave());

  /** Guard contract and header X: show the shared "lose progress?" confirm. */
  confirmExit(): void {
    void this.exitConfirm.request(this.hasProgress, () => this.leave());
  }

  /** Call at the start of `ionViewWillEnter`: reset the commit flag and claim
   *  the hardware back press while this page is foreground. */
  protected enterSession(): void {
    this.leaving = false;
    this.backInterceptor.register(this.onHardwareBack);
  }

  /** Call from `ionViewWillLeave` and `ngOnDestroy`: release the back handler
   *  and clear any stale confirm state. */
  protected exitSession(): void {
    this.backInterceptor.clear(this.onHardwareBack);
    this.exitConfirm.reset();
  }
}
