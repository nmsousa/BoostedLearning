import { optionLabel, sentenceInitial } from './option-case';
import { LESSONS, keyIndex, sentenceTokens } from '../maps/explore-plus/lessons/lessons';

describe('answer-option casing', () => {
  it('shares the sentence-opening capital between every option', () => {
    // The reported bug: "Une femme parle ici." offered Une/un/des/le, so the only
    // capitalised option was the answer. In the first slot every option takes the
    // capital the sentence requires.
    const labels = ['Une', 'un', 'des', 'le'].map(w => optionLabel(w, true));
    expect(labels).toEqual(['Une', 'Un', 'Des', 'Le']);
    expect(labels.every(l => l.charAt(0) === l.charAt(0).toLocaleUpperCase())).toBe(true);
  });

  it('never strips a capital a word always carries', () => {
    expect(optionLabel('Paris')).toBe('Paris');
    expect(optionLabel('Marie', true)).toBe('Marie');
    expect(optionLabel('paris')).toBe('paris'); // an authored lowercase form is not recapitalised mid-sentence
  });

  it('leaves dictionary case alone away from the first slot', () => {
    expect(optionLabel('une')).toBe('une');
    expect(optionLabel('école')).toBe('école');
    expect(sentenceInitial('une')).toBe('Une');
    expect(sentenceInitial('')).toBe('');
  });

  it('gives every authored sentence-initial option the same capital', () => {
    const cases = LESSONS.flatMap(l => l.sentences)
      .map(sentence => {
        const tokens = sentenceTokens(sentence.fr);
        const idx = keyIndex(sentence);
        if (idx !== 0 || !tokens.length) return null;
        return { answer: tokens[0], wrong: sentence.wrong };
      })
      .filter((c): c is { answer: string; wrong: [string, string, string] } => c !== null);

    expect(cases.length).toBeGreaterThan(0);
    for (const c of cases) {
      const labels = [c.answer, ...c.wrong].map(w => optionLabel(w, true));
      // No option may differ by case: every label starts with the capital the
      // slot requires, so the sentence capital is never a clue.
      expect(labels.every(l => l.charAt(0) === l.charAt(0).toLocaleUpperCase())).toBe(true);
    }
  });

  it('keeps authored mid-sentence options in their own case', () => {
    const mid = LESSONS.flatMap(l => l.sentences)
      .map(sentence => {
        const tokens = sentenceTokens(sentence.fr);
        const idx = keyIndex(sentence);
        return idx > 0 ? tokens[idx] : null;
      })
      .filter((w): w is string => Boolean(w));
    expect(mid.length).toBeGreaterThan(0);
    for (const w of mid) expect(optionLabel(w)).toBe(w);
  });
});
