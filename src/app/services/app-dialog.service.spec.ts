import { describe, expect, it, vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ModalController } from '@ionic/angular/lazy';
import { AppDialogService } from './app-dialog.service';
import { I18nAngularService } from './i18n.service';
import type { AppDialogButton } from '../shared/app-dialog-sheet.component';
import { AppDialogSheetComponent } from '../shared/app-dialog-sheet.component';

/** A fake ModalController that records the sheet props and its dismissals. */
function setup() {
  let props: { buttons: AppDialogButton[]; run: (b: AppDialogButton, data: unknown) => Promise<void> } | null = null;
  let resolveWill!: (v: { role?: string; data?: unknown }) => void;
  const willDismiss = new Promise<{ role?: string; data?: unknown }>(r => (resolveWill = r));
  const modal = {
    dismiss: vi.fn(async (data?: unknown, role?: string) => { resolveWill({ data, role }); return true; }),
    onWillDismiss: () => willDismiss,
  };
  const create = vi.fn(async (opts: { componentProps: typeof props; cssClass: string[] }) => {
    props = opts.componentProps;
    return modal;
  });
  TestBed.configureTestingModule({
    providers: [
      { provide: ModalController, useValue: { create } },
      { provide: I18nAngularService, useValue: { t: (k: string) => (k === 'common.ok' ? 'Ok' : k) } },
    ],
  });
  return { service: TestBed.runInInjectionContext(() => new AppDialogService()), create, modal, props: () => props!, backdrop: () => resolveWill({ role: 'backdrop' }) };
}

describe('AppDialogService', () => {
  it('opens every dialog as the shared bottom-sheet modal', async () => {
    const { service, create } = setup();
    await service.create({ header: 'H', message: 'M', buttons: ['OK'] });
    const opts = create.mock.calls[0][0];
    expect(opts.cssClass).toContain(AppDialogService.CSS_CLASS);
  });

  it('lets the sheet size itself to its content instead of measured breakpoints', async () => {
    // Auto height comes from the global `ion-modal.app-dialog` rules
    // (`--height: auto`). Handing Ionic breakpoints or a handle would put the
    // sheet at a fixed fraction of the screen and leave a dead band under the
    // buttons — the bug the shared dialog exists to prevent.
    const { service, create } = setup();
    await service.create({ header: 'H', message: 'M', buttons: ['OK', 'Cancel'] });
    const opts = create.mock.calls[0][0] as unknown as {
      component: unknown; breakpoints?: unknown; initialBreakpoint?: unknown; handle?: unknown;
    };
    expect(opts.breakpoints).toBeUndefined();
    expect(opts.initialBreakpoint).toBeUndefined();
    expect(opts.handle).toBeUndefined();
    expect(opts.component).toBe(AppDialogSheetComponent);
  });

  it('runs the handler with the field data and dismisses with the button role', async () => {
    const { service, modal, props } = setup();
    const handler = vi.fn();
    await service.create({ buttons: [{ text: 'Delete', role: 'destructive', handler }] });
    await props().run(props().buttons[0], { name: 'x' });
    expect(handler).toHaveBeenCalledWith({ name: 'x' });
    expect(modal.dismiss).toHaveBeenCalledWith({ values: { name: 'x' } }, 'destructive');
  });

  it('keeps the sheet open when a handler returns false', async () => {
    const { service, modal, props } = setup();
    await service.create({ buttons: [{ text: 'Save', handler: () => false }] });
    await props().run(props().buttons[0], {});
    expect(modal.dismiss).not.toHaveBeenCalled();
  });

  it('runs the Cancel handler when closed without a button (backdrop / back)', async () => {
    const { service, backdrop } = setup();
    const cancel = vi.fn();
    await service.create({ buttons: [{ text: 'Cancel', role: 'cancel', handler: cancel }, { text: 'Go' }] });
    backdrop();
    await new Promise(r => setTimeout(r, 0));
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it('does not run Cancel after another button closed the sheet', async () => {
    const { service, props } = setup();
    const cancel = vi.fn();
    await service.create({ buttons: [{ text: 'Cancel', role: 'cancel', handler: cancel }, { text: 'Go' }] });
    await props().run(props().buttons[1], {});
    await new Promise(r => setTimeout(r, 0));
    expect(cancel).not.toHaveBeenCalled();
  });

  it('turns a toast into a message sheet with a primary Ok button', async () => {
    const { service, props } = setup();
    await service.toast({ message: 'Saved', duration: 2000, position: 'bottom' });
    expect(props().buttons).toEqual([{ text: 'Ok', role: undefined }]);
  });

  it('keeps a toast action and makes Ok the secondary button next to it', async () => {
    const { service, props } = setup();
    const go = vi.fn();
    await service.toast({ message: 'Saved', buttons: [{ text: 'Practice now', handler: go }] });
    expect(props().buttons.map(b => [b.text, b.role])).toEqual([['Practice now', undefined], ['Ok', 'cancel']]);
  });

  it('gives a dialog with no buttons a single Ok', async () => {
    const { service, props } = setup();
    await service.create({ message: 'Hi' });
    expect(props().buttons).toEqual([{ text: 'Ok' }]);
  });
});

