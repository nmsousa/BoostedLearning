import { describe, expect, it } from 'vitest';
import { isLegacyLessonLevelUrl } from './legacy-lesson.guard';

describe('legacy lesson URL guard', () => {
  it('flags old lesson URLs that name a level', () => {
    expect(isLegacyLessonLevelUrl('lesson-fr', 4)).toBe(true);
  });

  it('leaves other decks alone', () => {
    expect(isLegacyLessonLevelUrl('french', 4)).toBe(false);
  });

  it('keeps free practice without a level open', () => {
    expect(isLegacyLessonLevelUrl('lesson-fr', 0)).toBe(false);
    expect(isLegacyLessonLevelUrl('lesson-fr', -1)).toBe(false);
    expect(isLegacyLessonLevelUrl(null, 4)).toBe(false);
  });
});
