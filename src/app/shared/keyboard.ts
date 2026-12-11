/**
 * Small keyboard helpers shared by the exercise pages.
 *
 * Exercises are touch-first, but on a laptop the reader expects Enter to press
 * the action button and the arrow keys to move between pages. These helpers
 * keep that behaviour out of the individual pages, and keep it from firing when
 * a real control (a focused button, a text field or an open dialog) already
 * owns the key.
 *
 * @module app/shared
 */

/** Elements that handle Enter themselves (typing, native button activation). */
const EDITABLE = 'input, textarea, select, [contenteditable="true"]';
const CONTROL = 'button, a, ion-button, ion-input';

/** True when the key came from a field the learner is typing in. */
export function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest(EDITABLE);
}

/**
 * True when the key came from an enabled control. Its own activation runs on
 * Enter, so a shortcut must not fire a second action on top of it. A disabled
 * control (a check option after it was answered) does not count: nothing would
 * happen, and Enter should still move the reader on.
 */
export function isEnabledControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest<HTMLElement>(CONTROL);
  if (!control) return false;
  if (control.classList.contains('button-disabled')) return false;
  return !(control as HTMLButtonElement).disabled;
}

/**
 * True when `element` belongs to the page the reader can actually see.
 * Ionic keeps a navigated-away page mounted in its router outlet (hidden with
 * `.ion-page-hidden`), so a document-level shortcut must ignore the cached
 * page — otherwise Enter on a later screen would act on the old exercise.
 */
export function isPageVisible(element: Element): boolean {
  const page = element.closest('.ion-page');
  if (page) return !page.classList.contains('ion-page-hidden');
  return !element.closest('[aria-hidden="true"]');
}

/** True when an Ionic dialog, popover or sheet is covering the page. */
export function hasOpenOverlay(): boolean {
  if (typeof document === 'undefined') return false;
  return !!document.querySelector(
    'ion-modal.show-modal, ion-popover.show-popover, ion-alert.show-alert, ion-action-sheet.show-action-sheet',
  );
}

/** True for the modifier combinations a browser or the OS already uses. */
export function hasShortcutModifier(event: KeyboardEvent): boolean {
  return event.ctrlKey || event.metaKey || event.altKey;
}
