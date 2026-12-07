import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installTapRescue } from './tap-rescue';

/** Fire a touch event with one finger at (x, y). */
function touch(target: Element, type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', x = 10, y = 10, cancel = false): void {
  const point = { clientX: x, clientY: y, identifier: 1, target };
  const ev = new Event(type, { bubbles: true, cancelable: true, composed: true }) as Event & Record<string, unknown>;
  const active = type === 'touchend' || type === 'touchcancel' ? [] : [point];
  Object.defineProperty(ev, 'touches', { value: active });
  Object.defineProperty(ev, 'changedTouches', { value: [point] });
  if (cancel) target.addEventListener(type, e => e.preventDefault(), { once: true });
  target.dispatchEvent(ev);
}

/** A click the browser itself would send. */
function trustedClick(target: Element): void {
  const ev = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });
  target.dispatchEvent(ev);
}

describe('installTapRescue', () => {
  let uninstall: () => void;
  let button: HTMLButtonElement;
  let onClick: ReturnType<typeof vi.fn<(e: Event) => void>>;

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="card"><button id="b"><span id="label">Go</span></button></div>';
    button = document.getElementById('b') as HTMLButtonElement;
    onClick = vi.fn<(e: Event) => void>();
    button.addEventListener('click', onClick);
    uninstall = installTapRescue(document);
  });

  afterEach(() => {
    uninstall();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('clicks the tapped element when the browser sends no click (tap that stopped a fling)', () => {
    const label = document.getElementById('label')!;
    touch(label, 'touchstart');
    touch(label, 'touchend');
    expect(onClick).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does nothing extra when the browser clicks normally', () => {
    touch(button, 'touchstart');
    touch(button, 'touchend');
    trustedClick(button);
    vi.advanceTimersByTime(500);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('swallows a late real click after a rescued tap, so the action runs once', () => {
    touch(button, 'touchstart');
    touch(button, 'touchend');
    vi.advanceTimersByTime(200);
    trustedClick(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('lets the next, separate tap click normally after a rescue', () => {
    touch(button, 'touchstart');
    touch(button, 'touchend');
    vi.advanceTimersByTime(1000);
    touch(button, 'touchstart');
    touch(button, 'touchend');
    trustedClick(button);
    vi.advanceTimersByTime(500);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('ignores a drag (finger moved past the slop)', () => {
    touch(button, 'touchstart', 10, 10);
    touch(button, 'touchmove', 10, 60);
    touch(button, 'touchend', 10, 60);
    vi.advanceTimersByTime(500);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ignores a long press', () => {
    touch(button, 'touchstart');
    vi.advanceTimersByTime(900);
    touch(button, 'touchend');
    vi.advanceTimersByTime(500);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ignores a disabled control', () => {
    button.disabled = true;
    const parentClick = vi.fn();
    document.getElementById('card')!.addEventListener('click', parentClick);
    touch(button, 'touchstart');
    touch(button, 'touchend');
    vi.advanceTimersByTime(500);
    expect(parentClick).not.toHaveBeenCalled();
  });

  it('respects a page that cancelled the touch end', () => {
    touch(button, 'touchstart');
    touch(button, 'touchend', 10, 10, true);
    vi.advanceTimersByTime(500);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('ignores a cancelled touch', () => {
    touch(button, 'touchstart');
    touch(button, 'touchcancel');
    vi.advanceTimersByTime(500);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('stops after uninstall', () => {
    uninstall();
    touch(button, 'touchstart');
    touch(button, 'touchend');
    vi.advanceTimersByTime(500);
    expect(onClick).not.toHaveBeenCalled();
    uninstall = () => {};
  });
});
