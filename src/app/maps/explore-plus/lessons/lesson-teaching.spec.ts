import { LESSONS } from './lessons';
import {
  isPracticeSection, ruleLines, ruleSpans, tableView, teachingChapters, teachingPages, teachingTabs,
} from './lesson-teaching';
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
    // One chapter per authored rule, one for the closing review, plus the word
    // list and the recap.
    const sections = lesson.teaching!.sections;
    expect(chapters.filter(c => c.kind === 'rule'))
      .toHaveLength(sections.filter(section => !isPracticeSection(section)).length);
    expect(chapters.filter(c => c.kind === 'review'))
      .toHaveLength(sections.filter(isPracticeSection).length);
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

  it('closes with a review of checks only, never a second "practise now" page', () => {
    // Regression: "À toi" was a rule page with its own body, so the reader met
    // a quick-check page, then a heading that looked like practice starts, then
    // more quick checks — after practice had already begun.
    const pages = teachingPages(lesson);
    const review = lesson.teaching!.sections.find(section => isPracticeSection(section))!;
    expect(review).toBeTruthy();
    expect(pages.some(page => page.kind === 'lesson' && page.section === review)).toBe(false);
    const checks = pages.filter(page => page.kind === 'check' && page.section === review);
    expect(checks).toHaveLength(review.checks?.length ?? 0);
    expect(teachingChapters(pages).filter(c => c.kind === 'review')).toHaveLength(1);
  });

  it('hides a table label column that repeats the same label on every row', () => {
    // Regression: the gender table printed "un / une" three times in a first
    // column that carried no information; the two data columns are enough.
    const a1_01 = LESSONS.find(l => l.id === 'a1-01')!;
    expect(tableView(a1_01.teaching!.sections[0].table!).showLabels).toBe(false);
    expect(tableView(a1_01.teaching!.sections[1].table!).showLabels).toBe(true);
  });

  it('drops the English column: the dotted words already say it on a tap', () => {
    // Regression: a three-column table printed "je | I | je suis", where the
    // middle column only repeated what tapping the French says.
    const view = tableView({
      head: ['Structure', 'English', 'Followed by'],
      rows: [['si + présent', 'if + present', 'futur simple'], ['quand + futur', 'when + future', 'futur simple']],
      tones: ['masc', 'masc'],
    });
    expect(view.head).toEqual(['Structure', 'Followed by']);
    expect(view.rows).toEqual([
      { label: 'si + présent', cells: ['futur simple'] },
      { label: 'quand + futur', cells: ['futur simple'] },
    ]);
    expect(view.tones).toEqual(['masc']);

    // A person table prints the pronoun once: "je" + "je vais manger".
    const person = tableView({
      head: ['Person', 'English', 'Near future'],
      rows: [['je', 'I am going to eat', 'je vais manger'], ['tu', 'you are going to eat', 'tu vas manger']],
    });
    expect(person.rows).toEqual([
      { label: 'je', cells: ['vais manger'] },
      { label: 'tu', cells: ['vas manger'] },
    ]);

    // A table keyed by English keeps it: that column is the label, not a
    // translation of a French cell.
    const keyed = tableView({ head: ['English', 'French form'], rows: [['I am', 'je suis']] });
    expect(keyed.head).toEqual(['English', 'French form']);
    expect(keyed.rows[0].cells).toEqual(['je suis']);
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
    // A semicolon and an authored newline both start a new line: "Tu goes to
    // one person; vous goes to several" read like code on a phone.
    expect(ruleLines('Tu goes to one person. Vous goes to several;\nJe is the speaker.')).toEqual([
      'Tu goes to one person.',
      'Vous goes to several',
      'Je is the speaker.',
    ]);
    expect(ruleLines('')).toEqual([]);
  });

  it('marks the words a rule wants the reader to notice', () => {
    expect(ruleSpans('**Tu** goes to one person, **vous** to several.')).toEqual([
      { text: 'Tu', strong: true },
      { text: ' goes to one person, ', strong: false },
      { text: 'vous', strong: true },
      { text: ' to several.', strong: false },
    ]);
    expect(ruleSpans('plain line')).toEqual([{ text: 'plain line', strong: false }]);
  });

  it('teaches the être forms on the rule that asks about them', () => {
    // Regression: rule 1 asked for "suis" and "es" while the être table only
    // arrived in rule 2, so the pair was practised before it was taught.
    const a1_03 = LESSONS.find(l => l.id === 'a1-03')!;
    const [first, second] = a1_03.teaching!.sections;
    const taught = [first.body, ...(first.table?.rows ?? []).flat()]
      .join(' ').toLocaleLowerCase('fr');
    for (const form of ['suis', 'es', 'êtes', 'sommes', 'sont']) expect(taught).toContain(form);
    for (const check of first.checks ?? []) {
      expect(taught).toContain(check.answer.toLocaleLowerCase('fr'));
    }
    // Who you are talking to (tu or vous) is its own rule, with no English
    // "used for" column beside the French.
    expect(second.title.toLocaleLowerCase('fr')).toContain('vous');
    expect(second.table).toBeUndefined();
  });

  it('introduces un and une on their own before any noun', () => {
    // The reader hears the two shapes of "a" first, then meets them with a
    // noun in the table, then answers the checks.
    const a1_01 = LESSONS.find(l => l.id === 'a1-01')!;
    expect((a1_01.teaching!.sections[0].examples ?? []).map(example => example.fr))
      .toEqual(['un', 'une']);
    expect((a1_01.teaching!.sections[1].examples ?? []).map(example => example.fr))
      .toEqual(['des']);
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

  it('gives the reader Start, Exercises, Word list and To remember tabs — never numbered rules', () => {
    const pages = teachingPages(lesson);
    const tabs = teachingTabs(pages, new Set());
    expect(tabs.map(tab => tab.key)).toEqual(['start', 'exercises', 'words', 'remember']);
    // Start opens the first page; Exercises opens the first check; the two
    // closing tabs open their own pages.
    expect(tabs[0].index).toBe(0);
    expect(tabs[1].index).toBe(pages.findIndex(page => page.kind === 'check'));
    expect(tabs[2].index).toBe(pages.findIndex(page => page.kind === 'words'));
    expect(tabs[3].index).toBe(pages.findIndex(page => page.kind === 'remember'));
    expect(tabs.every(tab => !tab.done)).toBe(true);
  });

  it('marks Exercises done only once every check page has been seen', () => {
    const pages = teachingPages(lesson);
    const checks = pages.map((page, i) => (page.kind === 'check' ? i : -1)).filter(i => i >= 0);
    const tabs = teachingTabs(pages, new Set(checks.slice(0, -1)));
    expect(tabs.find(tab => tab.key === 'exercises')?.done).toBe(false);
    expect(teachingTabs(pages, new Set(checks)).find(tab => tab.key === 'exercises')?.done).toBe(true);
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
