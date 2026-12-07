import { describe, expect, it } from 'vitest';
import { blocksPageScroll } from './app-dialog-sheet.component';

/** A sheet body with the given scroll metrics (jsdom reports 0 for both). */
function makeSheet(scrollHeight: number, clientHeight: number) {
  const sheet = document.createElement('div');
  const title = document.createElement('h2');
  const body = document.createElement('div');
  body.className = 'ads-body';
  const label = document.createElement('label');
  const field = document.createElement('input');
  body.append(label, field);
  sheet.append(title, body);
  Object.defineProperty(body, 'scrollHeight', { value: scrollHeight, configurable: true });
  Object.defineProperty(body, 'clientHeight', { value: clientHeight, configurable: true });
  return { body, title, label, field };
}

describe('blocksPageScroll', () => {
  it('swallows a drag the sheet cannot use, so the page behind stays still', () => {
    const { body, title, label } = makeSheet(200, 400);
    expect(blocksPageScroll(label, body)).toBe(true);
    expect(blocksPageScroll(title, body)).toBe(true);
  });

  it('lets the sheet scroll its own body when it overflows', () => {
    const { body, label } = makeSheet(600, 400);
    expect(blocksPageScroll(label, body)).toBe(false);
  });

  it('lets a drag that starts in a field alone, so text selection works', () => {
    const { body, field } = makeSheet(200, 400);
    expect(blocksPageScroll(field, body)).toBe(false);
  });

  it('falls back to swallowing the drag when there is no scroll body', () => {
    expect(blocksPageScroll(document.createElement('div'), null)).toBe(true);
  });
});
