import { LESSONS } from './lessons';
import { ruleLines, teachingChapters, teachingPages } from './lesson-teaching';
import type { Lesson } from './lesson-types';
import type { TeachingPage } from './lesson-teaching';

describe('teaching pages as chapters', () => {
  const lesson = LESSONS.find(l => l.id === 'a1-02')!;

  it('starts on the first rule and closes with the word list and the recap', () => {
    // Regression: the reader opened on a separate index page before rule 1.
    // The lesson now starts learning immediately; the outline lives in the header.
    const pages = teachingPages(lesson);
    const first = pages[0] as Extract<TeachingPage, { kind: 'lesson' }>;
    expect(first.kind).toBe('lesson');
    expect(first.section).toBe(lesson.teaching!.sections[0]);
    expect(pages[pages.length - 1].kind).toBe('remember');
  });

  it('groups every quick check under the rule it belongs to', () => {
    const pages = teachingPages(lesson);
    const chapters = teachingChapters(pages);
    // One chapter per authored rule, plus the word list and the recap.
    const rules = lesson.teaching!.sections.length;
    expect(chapters.filter(c => c.kind === 'rule')).toHaveLength(rules);
    expect(chapters.filter(c => c.kind === 'words')).toHaveLength(1);
    expect(chapters.filter(c => c.kind === 'remember')).toHaveLength(1);

    // Every page of the lesson belongs to exactly one chapter, in order.
    const covered = chapters.flatMap(c => c.pages);
    expect(covered).toEqual(pages.map((_, i) => i));

    // A rule chapter holds its rule page first, then the rule's checks.
    for (const chapter of chapters.filter(c => c.kind === 'rule')) {
      const first = pages[chapter.pages[0]] as Extract<TeachingPage, { kind: 'lesson' }>;
      expect(first.kind).toBe('lesson');
      for (const index of chapter.pages.slice(1)) {
        const page = pages[index] as Extract<TeachingPage, { kind: 'check' }>;
        expect(page.kind).toBe('check');
        expect(page.section).toBe(first.section);
      }
      expect(chapter.pages).toHaveLength(1 + (first.section.checks?.length ?? 0));
    }
  });

  it('reads rule, examples, checks, next rule in one run, with no contents page', () => {
    const pages = teachingPages(lesson);
    expect(pages.some(page => (page as { kind: string }).kind === 'contents')).toBe(false);

    // The first rule's own page is followed by its checks, then the next rule.
    const firstRule = pages[0] as Extract<TeachingPage, { kind: 'lesson' }>;
    const checks = firstRule.section.checks ?? [];
    for (let i = 0; i < checks.length; i++) {
      const page = pages[1 + i] as Extract<TeachingPage, { kind: 'check' }>;
      expect(page.kind).toBe('check');
      expect(page.check).toBe(checks[i]);
    }
    expect(pages[1 + checks.length].kind).toBe('lesson');
  });

  it('gives a lesson without authored teaching the single word-list page', () => {
    const plain: Lesson = {
      id: 'plain', band: 'a1', icon: '📖', title: 'Plain lesson', goal: '',
      grammar: '', words: [], sentences: [],
    };
    expect(teachingPages(plain)).toEqual([{ kind: 'words' }]);
  });

  it('splits a rule body into one line per idea', () => {
    expect(ruleLines('Merci thanks someone. De rien answers it.')).toEqual([
      'Merci thanks someone.',
      'De rien answers it.',
    ]);
    expect(ruleLines('')).toEqual([]);
  });

  it('teaches the goodbyes before it asks about them in lesson 2', () => {
    // Regression: the quick checks asked bonne journée, bonne soirée, bonne
    // nuit and à bientôt before any rule had explained them.
    const a1_02 = LESSONS.find(l => l.id === 'a1-02')!;
    const sections = a1_02.teaching!.sections;
    const practice = sections.findIndex(section => section.label === 'À toi');
    const taught = sections.slice(0, practice).map(section => [
      section.title,
      section.body,
      ...(section.examples ?? []).flatMap(example => [example.fr, example.en ?? '']),
      ...(section.table?.rows ?? []).flat(),
    ].join(' ')).join(' ').toLocaleLowerCase('fr');

    for (const term of ['bonne journée', 'bonne soirée', 'bonne nuit', 'à bientôt', 'au revoir']) {
      expect(taught).toContain(term);
    }
  });

  it('gives every page exactly one chapter, so the outline always marks the reader', () => {
    for (const authored of LESSONS) {
      const pages = teachingPages(authored);
      const chapters = teachingChapters(pages);
      for (let index = 0; index < pages.length; index++) {
        expect(chapters.filter(c => c.pages.includes(index))).toHaveLength(1);
      }
    }
  });
});
