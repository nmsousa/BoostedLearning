import { describe, expect, it } from 'vitest';
import { splitSentences } from './sentence-lines';

describe('splitSentences', () => {
  it('splits a run of rules into one line per sentence', () => {
    const text =
      'Bonjour is the normal daytime greeting. Bonsoir is used in the evening. ' +
      'Salut is informal and works at any time of day.';
    expect(splitSentences(text)).toEqual([
      'Bonjour is the normal daytime greeting.',
      'Bonsoir is used in the evening.',
      'Salut is informal and works at any time of day.',
    ]);
  });

  it('keeps abbreviations and initials inside one sentence', () => {
    const text = 'Use a pronoun (e.g. je, tu) before the verb. Dr. Dupont agrees.';
    expect(splitSentences(text)).toEqual([
      'Use a pronoun (e.g. je, tu) before the verb.',
      'Dr. Dupont agrees.',
    ]);
  });

  it('does not split decimals or text without punctuation', () => {
    expect(splitSentences('It costs 1.5 euros')).toEqual(['It costs 1.5 euros']);
  });

  it('collapses whitespace and returns nothing for empty input', () => {
    expect(splitSentences('  One.\n\n Two.  ')).toEqual(['One.', 'Two.']);
    expect(splitSentences('')).toEqual([]);
    expect(splitSentences('   ')).toEqual([]);
  });

 it('splits a semicolon-joined list into separate lines', () => {
 expect(splitSentences('parce que…; c’est génial')).toEqual(['parce que…', 'c’est génial']);
 });

  it('splits questions and exclamations too', () => {
    expect(splitSentences('Are you ready? Yes! Let us go.')).toEqual([
      'Are you ready?',
      'Yes!',
      'Let us go.',
    ]);
  });
});
