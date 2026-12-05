import { describe, expect, it } from 'vitest';
import { buildAudioBank, shuffleWords } from './audio-bank';

/** Preserve the random source so repeated runs are stable. */
function seeded(seed = 1): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('buildAudioBank', () => {
  it('contains every target token, including duplicates', () => {
    const bank = buildAudioBank(['Une', 'table', 'et', 'une', 'chaise'], ['le', 'un'], seeded(2));
    expect(bank.filter(w => w === 'une')).toHaveLength(1);
    expect(bank.filter(w => w === 'Une')).toHaveLength(1);
    expect(bank).toEqual(expect.arrayContaining(['Une', 'table', 'et', 'une', 'chaise']));
  });

  it('adds only words that are not already part of the sentence', () => {
    const bank = buildAudioBank(['une', 'chaise'], ['une', 'chaise', 'le', 'la', 'table'], seeded(3));
    const extras = bank.filter(w => !['une', 'chaise'].includes(w));
    expect(new Set(extras).size).toBe(extras.length);
    expect(extras).not.toContain('une');
    expect(extras).not.toContain('chaise');
    expect(extras.length).toBeGreaterThanOrEqual(2);
    expect(extras.every(w => ['le', 'la', 'table'].includes(w))).toBe(true);
  });

  it('never adds more than four distractors', () => {
    const pool = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
    const bank = buildAudioBank(['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], pool, seeded(4));
    expect(bank.length).toBeLessThanOrEqual(12);
    expect(bank.length).toBe(12);
  });

  it('shuffles instead of leaving the sentence in order', () => {
    const ordered = ['one', 'two', 'three', 'four', 'five'];
    expect(shuffleWords(ordered, seeded(5))).not.toEqual(ordered);
    // The input array is never mutated.
    expect(ordered).toEqual(['one', 'two', 'three', 'four', 'five']);
  });
});
