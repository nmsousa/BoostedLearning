/**
 * Tap rescue: make a tap during a momentum scroll still activate what it hits.
 *
 * On Android (WebView / Chrome) a tap that lands while a list is still gliding
 * after a fling is consumed as "stop the scroll": the touch events and the
 * ripple fire, but the browser never dispatches `click`, so the button does
 * nothing. That made every button in the app feel unresponsive right after a
 * scroll (header back, Settings, "Continue with …", game-mode cards…).
 *
 * This installs ONE app-wide listener set: when a single-finger touch ends as a
 * clean tap (barely moved, short) and the browser sends no `click` for it within
 * a short window, it dispatches the click itself on the element that was
 * touched. A real click that arrives late is swallowed, so an action never runs
 * twice. Drags, long presses, multi-touch, disabled controls and touches whose
 * end was cancelled by the page (`preventDefault`) are left alone.
 *
 * DOM-only and framework-free so it can be unit tested with jsdom.
 */

export interface TapRescueOptions {
  /** Max finger travel (px) for a touch to still count as a tap. */
  slop?: number;
  /** Max touch duration (ms) for a tap; longer is a long press. */
  maxDuration?: number;
  /** How long to wait for the browser's own click before dispatching one (ms). */
  clickWait?: number;
  /** How long after a rescued tap a late real click is swallowed (ms). */
  swallowWindow?: number;
}

/** Controls whose activation the rescue must never fake. */
const DISABLED_SELECTOR = '[disabled], [aria-disabled="true"], .button-disabled, .item-disabled';
/** Fields that need focus (a synthetic click does not open the keyboard). */
const FOCUSABLE_FIELD = 'input, textarea, select, [contenteditable="true"]';

/** Install the rescue on `doc`. Returns a function that removes it. */
export function installTapRescue(doc: Document, opts: TapRescueOptions = {}): () => void {
  const slop = opts.slop ?? 10;
  const maxDuration = opts.maxDuration ?? 600;
  const clickWait = opts.clickWait ?? 90;
  const swallowWindow = opts.swallowWindow ?? 450;
  const win = doc.defaultView ?? window;

  let start: { x: number; y: number; t: number; target: EventTarget | null } | null = null;
  let moved = false;
  let pending: ReturnType<typeof setTimeout> | null = null;
  /** The element a tap is waiting on (or was rescued for). */
  let tapTarget: Element | null = null;
  /** Until when a late trusted click on `tapTarget` is swallowed. */
  let swallowUntil = 0;
  /** True while we dispatch our own click (so the click listener ignores it). */
  let dispatching = false;

  const clearPending = (): void => {
    if (pending !== null) { clearTimeout(pending); pending = null; }
  };

  /** The innermost real element under the finger (inside shadow roots too). */
  const innermost = (e: Event): Element | null => {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    const first = path.find((n): n is Element => n instanceof win.Element);
    return first ?? (e.target instanceof win.Element ? e.target : null);
  };

  const onTouchStart = (e: TouchEvent): void => {
    clearPending();
    if (e.touches.length !== 1) { start = null; return; }
    const t = e.touches[0];
    start = { x: t.clientX, y: t.clientY, t: Date.now(), target: innermost(e) };
    moved = false;
  };

  const onTouchMove = (e: TouchEvent): void => {
    if (!start || moved) return;
    const t = e.touches[0];
    if (!t || Math.hypot(t.clientX - start.x, t.clientY - start.y) > slop) moved = true;
  };

  const onTouchEnd = (e: TouchEvent): void => {
    const s = start;
    start = null;
    if (!s || moved || e.touches.length > 0) return;
    if (e.defaultPrevented) return; // the page cancelled this tap on purpose
    if (Date.now() - s.t > maxDuration) return;
    const t = e.changedTouches[0];
    if (t && Math.hypot(t.clientX - s.x, t.clientY - s.y) > slop) return;
    const target = s.target instanceof win.Element ? s.target : null;
    if (!target || !target.isConnected || target.closest(DISABLED_SELECTOR)) return;

    tapTarget = target;
    const x = t?.clientX ?? s.x;
    const y = t?.clientY ?? s.y;
    pending = setTimeout(() => {
      pending = null;
      // The browser did send a click (the listener below cleared tapTarget).
      if (tapTarget !== target || !target.isConnected) return;
      swallowUntil = Date.now() + swallowWindow;
      if (target.matches(FOCUSABLE_FIELD)) (target as HTMLElement).focus();
      dispatching = true;
      try {
        target.dispatchEvent(new win.MouseEvent('click', {
          bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, detail: 1,
        }));
      } finally {
        dispatching = false;
      }
    }, clickWait);
  };

  const onClick = (e: MouseEvent): void => {
    // Our own dispatch is not the browser's click.
    if (dispatching) return;
    if (pending !== null) {
      // The browser handled this tap itself: nothing to rescue.
      clearPending();
      tapTarget = null;
      return;
    }
    // A real click arriving after we already rescued the tap: drop it so the
    // action does not run twice.
    if (tapTarget && Date.now() < swallowUntil) {
      const hit = innermost(e);
      if (hit && (hit === tapTarget || hit.contains(tapTarget) || tapTarget.contains(hit))) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      tapTarget = null;
      swallowUntil = 0;
    }
  };

  const onTouchCancel = (): void => { start = null; };

  const cap = { capture: true, passive: true } as const;
  doc.addEventListener('touchstart', onTouchStart, cap);
  doc.addEventListener('touchmove', onTouchMove, cap);
  // Not passive: we read defaultPrevented, set by the page's own handlers.
  // Registered on the window in the bubble phase so it runs AFTER them.
  win.addEventListener('touchend', onTouchEnd, { passive: true });
  doc.addEventListener('touchcancel', onTouchCancel, cap);
  doc.addEventListener('click', onClick, true);

  return () => {
    clearPending();
    doc.removeEventListener('touchstart', onTouchStart, cap);
    doc.removeEventListener('touchmove', onTouchMove, cap);
    win.removeEventListener('touchend', onTouchEnd);
    doc.removeEventListener('touchcancel', onTouchCancel, cap);
    doc.removeEventListener('click', onClick, true);
  };
}
