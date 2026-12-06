/**
 * Tests for the round composition of FlashcardService — one session must never
 * ask the same card twice (the final round draws this level's own misses from
 * the same pool as its "new" words).
 */

import { describe, it, expect } from 'vitest';
import { FlashcardService, Flashcard, FlashcardDeck } from './flashcard.service';

const DECK = 'deck-rounds';

/** A plain course deck (no skills): CARDS_PER_LEVEL = 20, so 3 levels = 60 cards. */
function seedDeck(svc: FlashcardService): void {
  const cards: Flashcard[] = Array.from({ length: 60 }, (_, i) => ({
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
  const deck: FlashcardDeck = {
    id: DECK,
    name: DECK,
    languageCode: 'fr',
    isBundled: true,
    createdAt: '',
    updatedAt: '',
    cards,
  };
  // Reach the private deck signal in tests to seed the deck.
  (svc as unknown as { decksSignal: { set: (d: FlashcardDeck[]) => void } })
    .decksSignal.set([deck]);
}

describe('FlashcardService.getRoundCards', () => {
  it('never puts the same card twice in one round', () => {
    const svc = new FlashcardService(null as never);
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
