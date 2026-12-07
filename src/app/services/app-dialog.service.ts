/**
 * App dialogs — the ONE way the app asks or tells the learner something.
 *
 * Every confirmation, message and short prompt opens as the same full-width
 * bottom sheet as the End Study confirm (see AppDialogSheetComponent). It
 * replaces Ionic's AlertController (small centred boxes) and ToastController
 * (snackbars), with drop-in shaped APIs so callers only swap the controller:
 *
 *   const a = await dialogs.create({ header, message, inputs, buttons });
 *   await a.present();              // a is the ion-modal element
 *   const { role, data } = await a.onDidDismiss();
 *
 *   const n = await dialogs.toast({ message, buttons? });
 *   await n.present();              // a message sheet with an Ok button
 *
 * Button semantics follow Ionic alerts: a handler gets the field values (an
 * array of checked values for checkbox lists, else values by input name) and
 * may return false to keep the sheet open; the sheet then dismisses with the
 * button's role and `{ values }`. Closing without a button (backdrop, swipe,
 * Android back) runs the Cancel button's handler, like Ionic does.
 *
 * @module app/services
 */
import { Injectable, Injector, inject } from '@angular/core';
import { ModalController } from '@ionic/angular/lazy';
import { I18nAngularService } from './i18n.service';
import { AppDialogSheetComponent, type AppDialogButton, type AppDialogInput } from '../shared/app-dialog-sheet.component';

export interface AppDialogOptions {
  header?: string;
  subHeader?: string;
  message?: string;
  inputs?: AppDialogInput[];
  /** Plain strings become simple dismiss buttons (as with Ionic alerts). */
  buttons?: (string | AppDialogButton)[];
  backdropDismiss?: boolean;
  cssClass?: string | string[];
}

/** Toast-shaped options; `duration`/`position`/`color` are accepted and ignored. */
export interface AppNoticeOptions {
  header?: string;
  message?: string;
  buttons?: (string | AppDialogButton)[];
  cssClass?: string | string[];
  duration?: number;
  position?: string;
  color?: string;
}

@Injectable({ providedIn: 'root' })
export class AppDialogService {
  private injector = inject(Injector);
  private i18n = inject(I18nAngularService);

  /** Modal class every app dialog carries (styled in global.scss). */
  static readonly CSS_CLASS = 'app-dialog';

  /** Create a dialog sheet (AlertController.create replacement). */
  async create(opts: AppDialogOptions): Promise<HTMLIonModalElement> {
    const buttons: AppDialogButton[] = (opts.buttons?.length ? opts.buttons : [this.i18n.t('common.ok')])
      .map(b => (typeof b === 'string' ? { text: b } : b));
    // Resolved lazily: field-injecting ModalController is unreliable under the lazy Ionic build.
    const modalCtrl = this.injector.get(ModalController);
    let pressed = false;
    let modal: HTMLIonModalElement | null = null;

    const run = async (b: AppDialogButton, data: unknown): Promise<void> => {
      if (b.handler) {
        const keep = await b.handler(data);
        if (keep === false) return;
      }
      pressed = true;
      await modal?.dismiss({ values: data }, b.role ?? 'confirm');
    };

    const extra = opts.cssClass ? (Array.isArray(opts.cssClass) ? opts.cssClass : [opts.cssClass]) : [];
    modal = await modalCtrl.create({
      component: AppDialogSheetComponent,
      componentProps: {
        header: opts.header ?? '',
        subHeader: opts.subHeader ?? '',
        message: opts.message ?? '',
        inputs: opts.inputs ?? [],
        buttons,
        run,
      },
      cssClass: [AppDialogService.CSS_CLASS, ...extra],
      backdropDismiss: opts.backdropDismiss ?? true,
    });

    // Closed without a button (backdrop / Android back): Ionic alerts run the
    // Cancel button's handler then, and some callers rely on it.
    void modal.onWillDismiss().then(() => {
      if (pressed) return;
      const cancel = buttons.find(b => b.role === 'cancel');
      try { void cancel?.handler?.(undefined); } catch { /* ignore */ }
    });
    return modal;
  }

  /**
   * A message the learner reads and closes (ToastController.create
   * replacement): the same sheet with the message and an Ok button, plus any
   * action buttons the notice had.
   */
  async toast(opts: AppNoticeOptions): Promise<HTMLIonModalElement> {
    const actions = (opts.buttons ?? [])
      .map(b => (typeof b === 'string' ? { text: b } : b))
      .filter(b => b.role !== 'cancel');
    return this.create({
      header: opts.header,
      message: opts.message,
      cssClass: opts.cssClass,
      // Alone, Ok is the (filled) primary; next to an action it is the outlined secondary.
      buttons: [...actions, { text: this.i18n.t('common.ok'), role: actions.length ? 'cancel' : undefined }],
    });
  }

  /** Convenience: show a message sheet and wait until it closes. */
  async notify(message: string, header?: string): Promise<void> {
    const m = await this.toast({ message, header });
    await m.present();
    await m.onDidDismiss();
  }
}
