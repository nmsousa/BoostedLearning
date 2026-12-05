import { headerCardIndex } from './explore-plus-focus';

describe('headerCardIndex', () => {
  const tops = [120, 520, 900, 1300];

  it('returns -1 when there are no cards', () => {
    expect(headerCardIndex([], 200)).toBe(-1);
  });

  it('keeps the first lesson while its top is still below the line', () => {
    expect(headerCardIndex(tops, 100)).toBe(0);
  });

  it('follows the card whose top has just passed the line', () => {
    expect(headerCardIndex(tops, 520)).toBe(1);
    expect(headerCardIndex(tops, 899)).toBe(1);
    expect(headerCardIndex(tops, 900)).toBe(2);
  });

  it('sticks to the last lesson once everything has scrolled past', () => {
    expect(headerCardIndex(tops, 5000)).toBe(tops.length - 1);
  });

  it('stops at the first card below the line instead of scanning ahead', () => {
    // A later card that happens to be higher must not win.
    expect(headerCardIndex([100, 400, 200], 300)).toBe(0);
  });
});
