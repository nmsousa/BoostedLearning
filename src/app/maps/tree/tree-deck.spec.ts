import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { VocabularyService } from '../../services/vocabulary.service';

/**
 * Regression test for the "Travel opens Education" bug: the synthetic Tree deck
 * must map each skill to a STABLE, contiguous level, even when the SAME English
 * word recurs across skills (core words reused across themes). The engine's
 * global cross-skill de-dup + empty-skill dropping must NOT apply to tree decks.
 */
describe('Tree synthetic deck level mapping', () => {
  let svc: VocabularyService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    svc = TestBed.inject(VocabularyService);
  });

  it('keeps every skill as its own contiguous level, including shared words', () => {
    // 'travel' and 'education' both include "to use/book"-style shared words to
    // force the old global de-dup to collapse a skill if it were applied.
    const groups = [
      { skill: 'Core 1', words: [{ fr: 'je', en: 'I' }, { fr: 'tu', en: 'you' }] },
      { skill: 'travel:1', words: [{ fr: 'la gare', en: 'station' }, { fr: 'le livre', en: 'book' }] },
      { skill: 'education:1', words: [{ fr: 'l’école', en: 'school' }, { fr: 'le livre', en: 'book' }] },
      { skill: 'nature:1', words: [{ fr: 'l’arbre', en: 'tree' }] },
    ];
    const deckId = svc.registerTreeDeck('fr', groups);

    // Level N (1-based) must contain exactly the Nth group's words.
    expect(svc.getLevelCards(deckId, 1).map(c => c.text)).toEqual(['je', 'tu']);
    expect(svc.getLevelCards(deckId, 2).map(c => c.text)).toEqual(['la gare', 'le livre']);
    // education keeps "le livre" even though travel already had it (no global
    // de-dup for tree decks) — so it does NOT shift to nature's cards.
    expect(svc.getLevelCards(deckId, 3).map(c => c.text)).toEqual(['l’école', 'le livre']);
    expect(svc.getLevelCards(deckId, 4).map(c => c.text)).toEqual(['l’arbre']);
  });

  it('uses the id prefix for a fresh progress namespace', () => {
    const deckId = svc.registerTreeDeck('fr', [{ skill: 'Core 1', words: [{ fr: 'je', en: 'I' }] }], 'tree-v2');
    expect(deckId).toBe('tree-v2-fr');
    expect(svc.isTreeDeckId(deckId)).toBe(true);
    expect(svc.getLevelCards(deckId, 1)[0].id).toBe('tree-v2-fr-0-0');
  });

  it('plays only the level\'s own words in Match (other slots are not lessons)', () => {
    const groups = [
      { skill: 'Core 1', words: [{ fr: 'je', en: 'I' }, { fr: 'et', en: 'and' }] },
      { skill: 'Core 2', words: [{ fr: '—', en: '—' }] },
      { skill: 'food:1', words: [{ fr: 'le café', en: 'coffee' }, { fr: 'le thé', en: 'tea' }] },
    ];
    const deckId = svc.registerTreeDeck('fr', groups, 'tree-v2');
    expect(svc.getMatchSessionCards(deckId, 3).map(c => c.text)).toEqual(['le café', 'le thé']);
  });

  it('borrows recordings from the same-language course deck (exact + article-stripped)', () => {
    // Seed a tiny "course" deck with recordings for café and école.
    const svcAny = svc as unknown as {
      decksSignal: { update: (fn: (list: unknown[]) => unknown[]) => void };
    };
    svcAny.decksSignal.update((list) => [...list, {
      id: 'french', name: 'French', languageCode: 'fr', isBundled: true,
      createdAt: '', updatedAt: '',
      cards: [
        { id: 'c1', deckId: 'french', text: 'café', translations: ['coffee'], audioUrl: 'https://clip/cafe.mp3', correctCount: 0, incorrectCount: 0, lastSeen: null, nextReview: null, streak: 0 },
        { id: 'c2', deckId: 'french', text: 'l’école', translations: ['school'], audioUrl: 'https://clip/ecole.mp3', correctCount: 0, incorrectCount: 0, lastSeen: null, nextReview: null, streak: 0 },
      ],
    }]);

    const deckId = svc.registerTreeDeck('fr', [
      { skill: 'food:1', words: [{ fr: 'le café', en: 'coffee' }, { fr: 'l’école', en: 'school' }, { fr: 'je suis', en: 'I am' }] },
    ], 'tree-v2');
    const cards = svc.getLevelCards(deckId, 1);
    // "le café" borrows the "café" clip (article stripped); "l’école" matches exactly.
    expect(cards.find(c => c.text === 'le café')!.audioUrl).toBe('https://clip/cafe.mp3');
    expect(cards.find(c => c.text === 'l’école')!.audioUrl).toBe('https://clip/ecole.mp3');
    // "je suis" has no recording → undefined (will use TTS).
    expect(cards.find(c => c.text === 'je suis')!.audioUrl).toBeUndefined();
  });

  it('accepts authored alternatives for a prompt and keeps their notes', () => {
    const deckId = svc.registerTreeDeck('fr', [
      { skill: 'Hello', words: [
        {
          fr: 'bonjour', en: 'hello',
          accepted: ['salut', 'coucou'],
          notes: { salut: 'Correct, but informal.', coucou: 'Correct, but very informal.' },
        },
        { fr: 'merci', en: 'thank you' },
      ] },
    ], 'tree-v2');

    // The taught form is shown first and the alternatives are accepted too.
    for (const card of [svc.getDedupedCards(deckId)[0], svc.getLevelCards(deckId, 1)[0]]) {
      expect(card.text).toBe('bonjour');
      expect(card.acceptedForms).toEqual(['bonjour', 'salut', 'coucou']);
      expect(card.acceptedNotes?.['salut']).toMatch(/informal/);
    }
  });

  it('keeps extra accepted English answers alongside the shown one', () => {
    const deckId = svc.registerTreeDeck('fr', [{ skill: 'Intro', words: [
      { fr: 'tu t’appelles', en: 'your name is', acceptedEn: ['you are called'] },
    ] }], 'tree-v2');
    const card = svc.getLevelCards(deckId, 1)[0];
    expect(card.translations).toEqual(expect.arrayContaining(['your name is', 'you are called']));
    expect(svc.bestTranslation(card)).toBe('your name is');
  });

  it('shows the authored English, never the course deck\'s curated overrides', () => {
    const deckId = svc.registerTreeDeck('fr', [{ skill: 'Core 3', words: [{ fr: 'ma', en: 'my (f.)' }] }], 'tree-v2');
    expect(svc.bestTranslation(svc.getLevelCards(deckId, 1)[0])).toBe('my (f.)');
  });

  it('reports a word as mastered only when its streak is high AND it is not due', () => {
    const deckId = svc.registerTreeDeck('fr', [
      { skill: 'Core 1', words: [{ fr: 'une', en: 'a (f.)' }, { fr: 'et', en: 'and' }] },
    ], 'tree-v2');
    // Mutate the REAL deck cards (getLevelCards returns deduped copies).
    const cards = svc.getDeck(deckId)!.cards;
    const une = cards.find(c => c.text === 'une')!;
    const et = cards.find(c => c.text === 'et')!;
    const future = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const past = new Date(Date.now() - 1000).toISOString();

    // "une": strong streak, scheduled ahead → mastered (drop from drills).
    une.streak = 3; une.correctCount = 3; une.lastSeen = past; une.nextReview = future;
    // "et": strong streak but DUE now → not mastered (spaced-rep resurfaces it).
    et.streak = 5; et.correctCount = 5; et.lastSeen = past; et.nextReview = past;

    const mastered = svc.masteredWordIdentities(deckId);
    expect(mastered.has(svc.wordIdentity(une))).toBe(true);
    expect(mastered.has(svc.wordIdentity(et))).toBe(false);
  });

  it('shares mastery across duplicate cards of the same word (identity-keyed)', () => {
    // "une" appears in two levels (Core 1 + a theme) as separate cards; mastering
    // either copy marks the word known everywhere.
    const deckId = svc.registerTreeDeck('fr', [
      { skill: 'Core 1', words: [{ fr: 'une', en: 'a (f.)' }] },
      { skill: 'food:1', words: [{ fr: 'une', en: 'a (f.)' }, { fr: 'le café', en: 'coffee' }] },
    ], 'tree-v2');
    const future = new Date(Date.now() + 3600_000).toISOString();
    const cards = svc.getDeck(deckId)!.cards;
    // Master only the Core-1 copy of "une".
    const uneCore = cards.find(c => c.text === 'une' && c.skill === 'Core 1')!;
    uneCore.streak = 4; uneCore.correctCount = 4; uneCore.lastSeen = future; uneCore.nextReview = future;
    const mastered = svc.masteredWordIdentities(deckId);
    // The theme copy of "une" shares the identity → also considered mastered.
    const uneTheme = svc.getLevelCards(deckId, 2).find(c => c.text === 'une')!;
    expect(mastered.has(svc.wordIdentity(uneTheme))).toBe(true);
  });

  it('never reports mastery for a non-tree deck', () => {
    expect(svc.masteredWordIdentities('french').size).toBe(0);
  });

  it('exposes one level per registered skill', async () => {
    const groups = [
      { skill: 'Core 1', words: [{ fr: 'je', en: 'I' }] },
      { skill: 'travel:1', words: [{ fr: 'la gare', en: 'station' }] },
      { skill: 'health:1', words: [{ fr: 'le médecin', en: 'doctor' }] },
    ];
    const deckId = svc.registerTreeDeck('fr', groups);
    const levels = await svc.getDeckLevels(deckId, 'journey-flip');
    expect(levels.length).toBe(3);
  });
});
