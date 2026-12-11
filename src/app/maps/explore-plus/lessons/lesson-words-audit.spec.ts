/**
 * The vocabulary a lesson hands the games must be the vocabulary the lesson
 * shows. These rules caught real drift: "une" missing from lesson 1's word
 * list, "des" shown without the singular it replaces, a "Feminine · une" badge
 * next to a word displayed without its article.
 */
import { LESSONS } from './lessons';
import { teachingPages } from './lesson-teaching';
import type { Lesson, LessonWord } from './lesson-types';

/** Every text a lesson shows, for one teaching page. */
function pageText(page: ReturnType<typeof teachingPages>[number]): string[] {
  if (page.kind === 'words' || page.kind === 'remember') return [];
  const { section } = page;
  const out: string[] = [section.title, section.body ?? ''];
  for (const example of section.examples ?? []) out.push(example.fr);
  for (const row of section.table?.rows ?? []) out.push(...row);
  for (const head of section.table?.head ?? []) out.push(head);
  if (page.kind === 'check') out.push(page.check.prompt, page.check.answer, ...page.check.options);
  return out;
}

/** True when the lesson shows that French form somewhere in its reading. */
function teaches(lesson: Lesson, form: string): boolean {
  const needle = form.trim().toLocaleLowerCase('fr');
  if (!needle) return true;
  const text = teachingPages(lesson).flatMap(pageText).join(' ').toLocaleLowerCase('fr');
  return text.includes(needle);
}

const articleOf = (fr: string) => /^(?:un|une|des|du|de la|le|la|les|l[’'])\s*/i.exec(fr.trim())?.[0].trim() ?? '';

describe('lesson vocabulary is what the lesson shows', () => {
  // A word may be met in words and sentences as well as in a rule: the games are
  // how the course practices it. What must never happen is a word list carrying
  // a form the course never puts in front of the learner.
  it('never lists a word the course never shows', () => {
    const shown = new Set<string>();
    for (const lesson of LESSONS) {
      const texts = teachingPages(lesson).flatMap(pageText).join(' ');
      const haystack = `${texts} ${lesson.words.map(w => w.fr).join(' ')} ${lesson.sentences.map(x => x.fr).join(' ')}`
        .toLocaleLowerCase('fr');
      for (const lessonWords of lesson.words) {
        if (haystack.includes(lessonWords.fr.trim().toLocaleLowerCase('fr'))) {
          shown.add(lessonWords.fr.trim().toLocaleLowerCase('fr'));
        }
      }
    }
    const missing: string[] = [];
    for (const lesson of LESSONS) {
      const haystack = [lesson.title, lesson.goal, lesson.grammar, lesson.grammarExplanation,
        ...(lesson.grammarExamples ?? []), ...teachingPages(lesson).flatMap(pageText),
        ...lesson.sentences.map(x => x.fr)].join(' ').toLocaleLowerCase('fr');
      for (const w of lesson.words) {
        const fr = w.fr.trim().toLocaleLowerCase('fr');
        if (articleOf(w.fr)) continue;   // articles live in the tables that build them
        if (!haystack.includes(fr) && !shown.has(fr)) missing.push(`${lesson.id} ${w.fr}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('shows a bare article with the singular and plural it builds', () => {
    // Lesson 1 teaches "des": the reader must also see what it replaces.
    const first = LESSONS[0];
    const articles = first.words.map(w => w.fr).filter(fr => ['un', 'une', 'des'].includes(fr));
    expect(articles).toEqual(['un', 'une', 'des']);
    const text = teachingPages(first).flatMap(pageText).join(' ');
    for (const form of ['des livres', 'des maisons']) expect(text).toContain(form);
  });

  it('never badges a word with an article it does not show', () => {
    // "prénom" alone must not carry "Feminine · une"; "une maison" may.
    const wrong: string[] = [];
    for (const lesson of LESSONS) {
      for (const w of lesson.words as LessonWord[]) {
        if (!w.gender) continue;
        const bare = !articleOf(w.fr);
        if (bare && w.note && /\b(?:un|une|le|la|les)\b/.test(w.note) && /^(?:Masculine|Feminine)/.test(w.en)) {
          wrong.push(`${lesson.id} ${w.fr}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

});
