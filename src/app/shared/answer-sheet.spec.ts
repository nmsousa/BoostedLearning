import { describe, expect, it, vi } from 'vitest';
import { AnswerSheetComponent, splitAround } from './answer-sheet.component';

describe('splitAround', () => {
  it('splits the sentence around the answer word', () => {
    expect(splitAround('Une femme regarde un homme', 'un')).toEqual({
      before: 'Une femme regarde', after: 'homme',
    });
  });

  it('finds the word whatever its case (a slot capitalises the sentence-initial one)', () => {
    expect(splitAround('Une femme regarde un homme', 'Une')).toEqual({
      before: '', after: 'femme regarde un homme',
    });
  });

  it('returns null when the word is not in the sentence', () => {
    expect(splitAround('Une femme regarde un homme', 'le')).toBeNull();
  });

  it('returns null without a sentence or an answer', () => {
    expect(splitAround(null, 'un')).toBeNull();
    expect(splitAround('Une femme regarde un homme', null)).toBeNull();
    expect(splitAround('', '')).toBeNull();
  });
});

describe('AnswerSheetComponent inputs', () => {
  type Parts = {
    before: string | null; after: string | null; sentence: string | null;
    answer: string | null; sentenceParts: unknown;
  };

  /** Runs the component's OnChanges pass without Angular's TestBed. */
  const parts = (sheet: Parts) => {
    sheet.sentenceParts = null;
    (AnswerSheetComponent.prototype.ngOnChanges as () => void).call(sheet as never);
    return sheet.sentenceParts;
  };

  it("uses the caller's sentence split as-is, so the answer is the option shown", () => {
    // Blanks sends the sentence already split: the answer keeps the slot's
    // spelling (a sentence-initial blank capitalises every option) and the
    // closing mark the words do not carry.
    const sheet: Parts = { before: '', after: 'ça va ?', sentence: null, answer: 'Salut', sentenceParts: null };
    expect(parts(sheet)).toEqual({ before: '', after: 'ça va ?' });
  });

  it('falls back to locating the answer inside the sentence', () => {
    const sheet: Parts = {
      before: null, after: null, sentence: 'Une femme regarde un homme', answer: 'un', sentenceParts: null,
    };
    expect(parts(sheet)).toEqual({ before: 'Une femme regarde', after: 'homme' });
  });
});

describe('AnswerSheetComponent keyboard', () => {
  type Keyed = { result: 'correct' | 'wrong' | null; action: { emit: () => void }; host: { nativeElement: Element } };
  const press = (sheet: Keyed) => (AnswerSheetComponent.prototype.onKeydown as (e: KeyboardEvent) => void)
    .call(sheet as never, new KeyboardEvent('keydown', { key: 'Enter' }));

  const sheetWith = (result: Keyed['result']) => {
    const emit = vi.fn();
    const sheet: Keyed = { result, action: { emit }, host: { nativeElement: document.createElement('div') } };
    return { sheet, emit };
  };

  it('presses the sheet action with Enter while a result is showing', () => {
    const { sheet, emit } = sheetWith('correct');
    press(sheet);
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('does nothing once the sheet is gone', () => {
    const { sheet, emit } = sheetWith(null);
    press(sheet);
    expect(emit).not.toHaveBeenCalled();
  });
});