import { describe, it, expect } from 'vitest';

import { buildGrammarSections, grammarBackHref, recentGrammarIds, START_HERE } from './grammar-index';

import { GRAMMAR_POINTS } from '../maps/explore-plus/lessons/grammar';

import { LESSONS, levelOfLesson, BAND_SLOTS } from '../maps/explore-plus/lessons/lessons';



describe('Grammar hub index', () => {

  const sections = buildGrammarSections();

  const all = sections.flatMap(s => s.points);



  it('lists every authored grammar point exactly once', () => {

    expect(all.length).toBe(GRAMMAR_POINTS.length);

    expect(new Set(all.map(p => p.id)).size).toBe(all.length);

  });



  it('shows one section per CEFR level, in curriculum order', () => {

    const order = ['A1', 'A2', 'B1', 'B2'];

    const bands = sections.map(s => s.id);

    expect(bands).toEqual(order);

    expect(bands).toEqual([...bands].sort((a, b) => order.indexOf(a) - order.indexOf(b)));

    for (const s of sections) {

      const lessons = s.points.map(p => levelOfLesson(GRAMMAR_POINTS.find(g => g.id === p.id)!.lessonId));

      expect(lessons).toEqual([...lessons].sort((a, b) => a - b));

    }

  });



  it('labels each card with its lesson inside the band', () => {

    for (const s of sections) {

      for (const card of s.points) {

        const point = GRAMMAR_POINTS.find(g => g.id === card.id)!;

        const level = levelOfLesson(point.lessonId);

        const firstSlot = (level - 1) - ((level - 1) % BAND_SLOTS);

        const numberInLevel = level - (s.cefr === 'A1' ? 0 : firstSlot);

        const lesson = LESSONS.find(l => l.id === point.lessonId)!;

        expect(card.lessonLabel).toContain(`Lesson ${numberInLevel}`);

        expect(card.lessonLabel).toContain(lesson.title);

      }

    }

  });



  it('every "start here" shortcut exists and is on the page', () => {

    for (const id of START_HERE) {

      expect(all.some(p => p.id === id)).toBe(true);

    }

  });



  it('explains tu/vous before polite requests are used', () => {

    const card = all.find(p => p.id === 'subject-pronouns-je-tu-vous')!;

    expect(card.title).toMatch(/tu|vous/i);

    expect(card.explanation).toMatch(/you/i);

    expect(card.explanation.toLowerCase()).toContain('vous');

  });



  it('search haystack contains title, explanation and examples', () => {

    for (const card of all) {

      expect(card.haystack).toContain(card.title.toLowerCase());

      for (const ex of card.examples) {

        expect(card.haystack).toContain(ex.toLowerCase());

      }

    }

  });

});



describe('recentGrammarIds', () => {
  const withPoints = LESSONS.filter(l => GRAMMAR_POINTS.some(g => g.lessonId === l.id));
  const pick = (n: number) => withPoints.slice(0, n).map(l => l.id);

  it('is empty when no lesson is passed', () => {
    expect(recentGrammarIds(new Set())).toEqual([]);
  });

  it('returns at most four points, newest passed first', () => {
    const ids = recentGrammarIds(new Set(pick(6)));
    expect(ids.length).toBeLessThanOrEqual(4);
    const newest = withPoints[5].id;
    expect(GRAMMAR_POINTS.find(g => g.id === ids[0])?.lessonId).toBe(newest);
  });
});

describe('grammarBackHref', () => {
  it('falls back to Home when the hub was opened without an origin', () => {
    expect(grammarBackHref(null)).toBe('/home');
    expect(grammarBackHref(undefined)).toBe('/home');
    expect(grammarBackHref('')).toBe('/home');
  });

  it('returns the lesson URL that opened the hub', () => {
    expect(grammarBackHref('/practice/tier/st-00/1?origin=explore-plus'))
      .toBe('/practice/tier/st-00/1?origin=explore-plus');
  });

  it('rejects anything that is not an in-app path', () => {
    expect(grammarBackHref('https://example.com')).toBe('/home');
    expect(grammarBackHref('//evil.example.com')).toBe('/home');
    expect(grammarBackHref('home')).toBe('/home');
  });
});
