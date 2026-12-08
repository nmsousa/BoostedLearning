/**
 * Tests for the round composition of VocabularyService — one session must never
 * ask the same card twice (the final round draws this level's own misses from
 * the same pool as its "new" words).
 */

import { describe, it, expect } from 'vitest';
import { VocabularyService, VocabularyCard, VocabularyDeck } from './vocabulary.service';

const DECK = 'deck-rounds';

/** A plain course deck (no skills): CARDS_PER_LEVEL = 20, so 3 levels = 60 cards. */
function seedDeck(svc: VocabularyService): void {
  const cards: VocabularyCard[] = Array.from({ length: 60 }, (_, i) => ({
    id: `c${i}`,
    deckId: DECK,
    text: `mot${i}`,
    translations: [`word ${i}`],
    correctCount: 0,
    incorrectCount: 0,
    lastSeen: null,
    nextReview: null,
    streak: 0,
  }));
  const deck: VocabularyDeck = {
    id: DECK,
    name: DECK,
    languageCode: 'fr',
    isBundled: true,
    createdAt: '',
    updatedAt: '',
    cards,
  };
  // Reach the private deck signal in tests to seed the deck.
  (svc as unknown as { decksSignal: { set: (d: VocabularyDeck[]) => void } })
    .decksSignal.set([deck]);
}

describe('VocabularyService.getRoundCards', () => {
  it('never puts the same card twice in one round', () => {
    const svc = new VocabularyService(null as never);
    seedDeck(svc);
    // The final round reviews every card the learner missed in this level.
    const missed = svc.getLevelCards(DECK, 2).map(c => c.id);
    expect(missed.length).toBe(20);
    for (let run = 0; run < 25; run++) {
      const ids = svc.getRoundCards(DECK, 2, 5, missed).map(c => c.id);
      expect(new Set(ids).size, `run ${run}`).toBe(ids.length);
    }
  });
});
