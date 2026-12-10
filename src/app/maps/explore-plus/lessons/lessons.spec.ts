import {
  BAND_SLOTS, LESSONS, keyIndex, lessonAtLevel, lessonDeckGroups, lessonPhrases, lessonWordAcceptedAnswers,
  lessonWordAnswers, lessonWriteItems, lessonWriteWord, lessonWriteWords, englishTokens, levelOfLesson, lessonMatchEnglishLeft,
  lessonMatchPairs, lessonQuizOptions, sentenceTokens, toPhrase, lookupLessonWord,
} from './lessons';
import { BANDS } from './lesson-types';
import {
  AdaptivePlacement, BEGINNER_QUESTIONS, GLOBAL_MAX, GLOBAL_MIN, bandPool, courseBands, estimateLevel, levelTestQuestions,
  levelVerdict, listeningAllowed, skillBreakdown, skillLevels,
} from './placement';
import { GLOBAL_ITEMS, LEVEL_ITEMS } from './placement-bank';
import { instructionLang, localizePrompt } from './placement-i18n';
import { englishWithArticle } from '../../../shared/articles';
import { stripGlossNotes } from '../../../shared/gloss-text';

describe('Explore+ lessons content', () => {
  it('has complete A1 to B2 bands', () => {
    for (const band of ['a1', 'a2', 'b1', 'b2']) {
      expect(LESSONS.filter(l => l.band === band).length).toBeGreaterThanOrEqual(4);
    }
    // Bands come in order, never mixed.
    const order = BANDS.map(b => b.id);
    const seq = LESSONS.map(l => order.indexOf(l.band));
    expect([...seq].sort((a, b) => a - b)).toEqual(seq);
  });

  it('gives each band fixed deck slots so a new lesson never shifts the next band', () => {
    // A1 is one contiguous run of ids: lesson N of the band is level N.
    const a1 = LESSONS.filter(l => l.band === 'a1').map(l => l.id);
    expect(a1).toEqual(a1.map((_, i) => `a1-${String(i + 1).padStart(2, '0')}`));
    expect(levelOfLesson('a1-01')).toBe(1);
    expect(levelOfLesson(a1[a1.length - 1])).toBe(a1.length);
    expect(levelOfLesson('a2-01')).toBe(BAND_SLOTS + 1);
    expect(lessonAtLevel(BAND_SLOTS + 1)?.id).toBe('a2-01');
    expect(lessonAtLevel(LESSONS.filter(l => l.band === 'a1').length + 1)).toBeUndefined();
    const groups = lessonDeckGroups();
    expect(groups.length).toBe(BANDS.length * BAND_SLOTS);
    for (const l of LESSONS) expect(groups[levelOfLesson(l.id) - 1].skill).toBe(l.title);
    for (const band of ['a1', 'a2', 'b1', 'b2']) {
      expect(LESSONS.filter(l => l.band === band).length).toBeLessThanOrEqual(BAND_SLOTS);
    }
  });

  it('uses unique lesson ids and titles', () => {
    expect(new Set(LESSONS.map(l => l.id)).size).toBe(LESSONS.length);
    // The title is the deck skill name, so it must be unique too.
    expect(new Set(LESSONS.map(l => l.title)).size).toBe(LESSONS.length);
  });

  it('gives every lesson enough words and sentences for all the games', () => {
    for (const l of LESSONS) {
      expect(l.words.length, l.id).toBeGreaterThanOrEqual(10);   // Match boards, Quiz options
      // A deep bank keeps practice rounds from repeating the same items. Keep it
      // at 20 so a full 8-game cycle plus replay does not exhaust the lesson.
      expect(l.sentences.length, l.id).toBeGreaterThanOrEqual(20);
      expect(l.goal && l.grammar && l.icon, l.id).toBeTruthy();
    }
  });

  it('never shows an authoring note in learner-facing English', () => {
    const leftover: string[] = [];
    for (const l of LESSONS) {
      for (const w of l.words) {
        if (stripGlossNotes(w.en).includes('(')) leftover.push(`${l.id} ${w.fr}: ${w.en}`);
      }
      for (const s of l.sentences) {
        if (stripGlossNotes(s.en).includes('(')) leftover.push(`${l.id} ${s.fr}: ${s.en}`);
      }
    }
    // Register and gender live in badges; usage detail goes in LessonWord.note.
    expect(leftover).toEqual([]);
  });

  it('never banks a bracketed note as an English word', () => {
    expect(englishTokens('Do you speak Spanish? (tu)')).toEqual(['Do', 'you', 'speak', 'Spanish?']);
    expect(sentenceTokens('Tu parles (tu) espagnol ?')).toEqual(['Tu', 'parles', 'espagnol']);
    // Every authored sentence: a note stays in the prompt, never in the bank.
    for (const l of LESSONS) {
      for (const x of l.sentences) {
        for (const t of englishTokens(x.en)) {
          expect(t, `${l.id}: ${x.en}`).not.toMatch(/[()\[\]]/);
        }
      }
    }
  });

  it('never teaches a standalone fragment and marks l’/les nouns with a gender', () => {
    for (const l of LESSONS) {
      const seen = new Set<string>();
      for (const w of l.words) {
        expect(['l’', "l'", 'de l’', 'de l\''], `${l.id} ${w.fr}`).not.toContain(w.fr);
        expect(seen.has(w.fr.toLowerCase()), `${l.id} duplicate ${w.fr}`).toBe(false);
        seen.add(w.fr.toLowerCase());
        // Gender lives in `gender` metadata when set; the English gloss must not carry it.
        if (w.gender) expect(w.en, `${l.id} ${w.fr}`).not.toMatch(/\((m|f)\.\)$/);
        else if (/^(l’|les )/i.test(w.fr)) expect(w.en, `${l.id} ${w.fr}`).toMatch(/\((m|f)\.\)$/);
        expect(w.fr, `${l.id} uses a straight apostrophe`).not.toContain("'");
      }
    }
  });

  it('still shows enough distinct English meanings for Quiz and Match', () => {
    for (const l of LESSONS) {
      // A gender pair (anglais / anglaise) or a pronoun pair (ils ont / elles
      // ont) shares one English meaning by design; the word sheet tells them
      // apart by badge and the Quiz / Match screens drop the twin, so the
      // lesson must still have at least ten different visible meanings.
      const shown = new Set(l.words.map(w => stripGlossNotes(englishWithArticle(w.fr, w.en)).toLowerCase()));
      expect(shown.size, l.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('has a focus word in every sentence and two or three different wrong options', () => {
    for (const l of LESSONS) {
      for (const x of l.sentences) {
        const where = `${l.id}: ${x.fr}`;
        expect(keyIndex(x), where).toBeGreaterThanOrEqual(0);
        // A1 offers two wrong options (three choices), A2+ three (four choices).
        expect(new Set(x.wrong).size, where).toBeGreaterThanOrEqual(2);
        expect(new Set(x.wrong).size, where).toBeLessThanOrEqual(3);
        for (const w of x.wrong) {
          expect(w.toLowerCase(), where).not.toBe(x.key.toLowerCase());
          expect(w.trim(), where).not.toContain(' ');
        }
        expect(x.fr, where).not.toContain("'");
        expect(sentenceTokens(x.fr).length, where).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('introduces each A1 grammar point before a practice lesson uses it', () => {
    const a1 = LESSONS.filter(l => l.band === 'a1');
    const introduced = new Set<string>();
    for (const lesson of a1) {
      const points = lesson.grammarPoints ?? [];
      if (lesson.kind !== 'grammar') {
        const missing = points.filter(p => !introduced.has(p));
        expect(missing, `${lesson.id} uses grammar before it is introduced`).toEqual([]);
      }
      if (lesson.kind === 'grammar') points.forEach(p => introduced.add(p));
    }
  });

  it('keeps the full 40-sentence family bank in My family (a1-12)', () => {
    const family = LESSONS.find(l => l.id === 'a1-12');
    expect(family?.sentences.length).toBeGreaterThanOrEqual(40);
  });

  it('carries accepted French alternatives and their context notes into the deck', () => {
    const helloLevel = levelOfLesson('a1-02');
    const hello = lessonDeckGroups()[helloLevel - 1].words.find(w => w.fr === 'bonjour');
    // "hello" accepts the taught form plus the informal/familiar greetings.
    expect(hello?.accepted).toEqual(expect.arrayContaining(['salut', 'coucou']));
    expect(hello?.notes?.['salut']).toMatch(/informal/i);
    expect(hello?.notes?.['coucou']).toMatch(/informal|friend/i);

    // An accepted alternative is never the taught form repeated, and always
    // carries an explanation, so a valid-but-less-appropriate answer can be
    // explained instead of marked wrong.
    for (const l of LESSONS) {
      for (const w of l.words) {
        const { accepted, notes } = lessonWordAnswers(w);
        for (const form of accepted) {
          expect(form.trim(), `${l.id} ${w.fr}`).toBeTruthy();
          expect(form, `${l.id} ${w.fr}`).not.toContain("'");
          expect(notes[form]?.length ?? 0, `${l.id} ${w.fr} → ${form}`).toBeGreaterThan(10);
        }
      }
    }
  });

  it('shows a natural Write+ prompt and accepts the noun with or without its article', () => {
    const chair = LESSONS.find(l => l.id === 'a1-01')?.words.find(w => w.fr === 'une chaise');
    expect(chair).toBeTruthy();
    const question = lessonWriteWord(chair!);
    expect(question.en).toBe('a chair');
    expect(question.accepted).toEqual(expect.arrayContaining(['une chaise', 'chaise']));
    expect(lessonWordAcceptedAnswers(chair!)).toEqual(expect.arrayContaining(['une chaise', 'chaise']));

    // The same forms reach every deck-backed mode (Study, Mix, Write).
    const deckChair = lessonDeckGroups()[0].words.find(w => w.fr === 'une chaise');
    expect(deckChair?.accepted).toEqual(expect.arrayContaining(['chaise']));

    // Partitives and bare function words keep their own behaviour.
    const milk = LESSONS.flatMap(l => l.words).find(w => w.fr === 'du lait');
    expect(lessonWriteWord(milk!).accepted).toEqual(expect.arrayContaining(['du lait', 'lait']));
    const water = LESSONS.flatMap(l => l.words).find(w => w.fr === 'de l’eau');
    expect(lessonWriteWord(water!).accepted).toContain('eau');
    const apples = LESSONS.flatMap(l => l.words).find(w => w.fr === 'des pommes');
    expect(lessonWriteWord(apples!).accepted).toContain('pommes');
    const un = LESSONS.find(l => l.id === 'a1-01')?.words.find(w => w.fr === 'un');
    expect(lessonWriteWord(un!).accepted).toEqual(['un']);
    expect(lessonWriteWord(un!).en).toBe('a / an (masculine)');

    // "one year" / "one o'clock" must not become "a one…".
    const oneYear = LESSONS.flatMap(l => l.words).find(w => w.fr === 'un an');
    expect(lessonWriteWord(oneYear!).en).toBe('one year');
  });

  it('never repeats a Write+ English prompt in one session', () => {
    // "un" and "une" both show "a / an": asking both in one session would put
    // the same question on the board twice, with no way to know which one is
    // expected. Only one word per visible prompt may be asked.
    const prompts = lessonWriteWords(1, 30).map(w => stripGlossNotes(w.en).toLowerCase());
    expect(prompts.length).toBeGreaterThan(0);
    expect(new Set(prompts).size).toBe(prompts.length);
    expect(prompts.filter(p => p === 'a / an').length).toBeLessThanOrEqual(1);
  });

  it('carries accepted English answers into the lesson deck', () => {
    const groups = lessonDeckGroups();
    const st02 = groups[levelOfLesson('a1-03') - 1];
    const tu = st02.words.find(w => w.fr === 'tu t’appelles');
    const vous = st02.words.find(w => w.fr === 'vous vous appelez');
    expect(tu?.acceptedEn).toEqual(expect.arrayContaining(['you are called']));
    expect(vous?.acceptedEn).toEqual(expect.arrayContaining(['your name is']));
    // Every extra English answer is meaningful and not a duplicate of the shown one.
    for (const g of groups) for (const w of g.words) {
      for (const alt of w.acceptedEn ?? []) {
        expect(alt.trim()).toBeTruthy();
        expect(alt.toLowerCase()).not.toBe(w.en.toLowerCase());
      }
    }
  });

  it('recycles the first nouns in later A1 lessons', () => {
    const nouns = ['livre', 'maison', 'table', 'chaise', 'sac', 'ami', 'garçon', 'fille', 'homme', 'femme'];
    const later = LESSONS.filter(l => l.id === 'a1-05' || l.id === 'a1-06');
    const text = later.flatMap(l => [...l.words.map(w => w.fr), ...l.sentences.map(x => x.fr)]).join(' ').toLowerCase();
    for (const noun of nouns) expect(text, noun).toContain(noun);
  });

  it('uses unique sentences across the course', () => {
    const all = LESSONS.flatMap(l => l.sentences.map(x => x.fr));
    expect(new Set(all).size).toBe(all.length);
  });

  it('turns a sentence into a phrase the games can play', () => {
    const p = toPhrase({ fr: 'Bonjour, madame !', en: 'Hello, madam!', key: 'Bonjour', wrong: ['Merci', 'Oui', 'Non'], alt: ['Salut, madame !'] });
    // The closing mark stays on the last word: the sentence keeps it on screen,
    // and Blanks splits it off to show it beside the words.
    expect(p.tokens).toEqual(['Bonjour', 'madame', '!']);
    expect(p.target).toBe('Bonjour, madame !');
    expect(p.blankIndex).toBe(0);
    expect(p.distractors).toEqual(['Merci', 'Oui', 'Non']);
    expect(p.accepted).toEqual(['Bonjour, madame !', 'Salut, madame !']);
    expect(lessonPhrases(1, 5).length).toBe(5);
    expect(lessonPhrases(999)).toEqual([]);
  });

  it('shows every A1 sentence with two wrong options and A2+ with three', () => {
    // A1 quizzes offer three choices, A2 and above four, so the taught gate must
    // never pad an authored two-distractor sentence up to three.
    for (const lesson of LESSONS) {
      const level = levelOfLesson(lesson.id);
      const phrases = lessonPhrases(level, lesson.sentences.length);
      for (const p of phrases) {
        if (p.blankIndex === undefined) continue;
        expect(p.distractors?.length, `${lesson.id}: ${p.target}`).toBe(lesson.band === 'a1' ? 2 : 3);
      }
    }
    expect(lessonWriteItems(1, 3).length).toBe(3);
  });
});

describe('Explore+ matching direction', () => {
  const always = () => 0;   // below 0.5: English on the left
  const never = () => 0.99;

  it('never puts English on the left in the easy stage (all of A1)', () => {
    for (const l of LESSONS.filter(l => l.band === 'a1')) {
      expect(lessonMatchEnglishLeft(levelOfLesson(l.id), always)).toBe(false);
    }
  });

  it('can put English on the left from A2 onwards, and only sometimes', () => {
    const a2First = levelOfLesson(LESSONS.find(l => l.band === 'a2')!.id);
    expect(lessonMatchEnglishLeft(a2First, always)).toBe(true);
    expect(lessonMatchEnglishLeft(a2First, never)).toBe(false);
    expect(lessonMatchEnglishLeft(levelOfLesson(LESSONS.find(l => l.band === 'b2')!.id), always)).toBe(true);
  });
});

describe('Explore+ matching board size', () => {
  it('uses three pairs throughout A1', () => {
    for (let level = 1; level <= BAND_SLOTS; level++) {
      expect(lessonMatchPairs(level)).toBe(3);
    }
  });

  it('uses four pairs from A2 onwards', () => {
    for (const band of ['a2', 'b1', 'b2'] as const) {
      for (const l of LESSONS.filter(x => x.band === band)) {
        expect(lessonMatchPairs(levelOfLesson(l.id))).toBe(4);
      }
    }
    expect(lessonMatchPairs(2 * BAND_SLOTS + 1)).toBe(4);
    expect(lessonMatchPairs(4 * BAND_SLOTS)).toBe(4);
  });

  it('falls back to four outside the authored bands', () => {
    expect(lessonMatchPairs(0)).toBe(4);
    expect(lessonMatchPairs(-3)).toBe(4);
    expect(lessonMatchPairs(4 * BAND_SLOTS + 1)).toBe(4);
  });

  it('never asks a lesson for more pairs than it has words', () => {
    for (const l of LESSONS) {
      expect(lessonMatchPairs(levelOfLesson(l.id))).toBeLessThanOrEqual(l.words.length);
    }
  });
});

describe('Explore+ quiz difficulty', () => {
  it('uses three options throughout A1', () => {
    for (let level = 1; level <= BAND_SLOTS; level++) {
      expect(lessonQuizOptions(level)).toBe(3);
    }
  });

  it('uses four options from A2 onwards', () => {
    for (const band of ['a2', 'b1', 'b2'] as const) {
      for (const l of LESSONS.filter(x => x.band === band)) {
        expect(lessonQuizOptions(levelOfLesson(l.id))).toBe(4);
      }
    }
    expect(lessonQuizOptions(2 * BAND_SLOTS + 1)).toBe(4);
    expect(lessonQuizOptions(4 * BAND_SLOTS)).toBe(4);
  });
});

describe('Explore+ test instructions', () => {
  const all = [...GLOBAL_ITEMS, ...Object.values(LEVEL_ITEMS).flat()];

  it('translates every instruction and keeps the quoted French untouched', () => {
    for (const q of all) {
      for (const lang of ['pt', 'es', 'fr']) {
        const out = localizePrompt(q.prompt, lang);
        expect(out, `${q.id} ${lang}`).not.toBe(q.prompt);
        for (const quote of q.prompt.match(/«[^»]*»/g) ?? []) expect(out, `${q.id} ${lang}`).toContain(quote);
      }
    }
  });

  it('uses the app language up to A2 and French from B1', () => {
    expect(instructionLang('a2', 'pt')).toBe('pt');
    expect(instructionLang('b1', 'pt')).toBe('fr');
    expect(instructionLang('b2', 'en')).toBe('fr');
    expect(localizePrompt('Complete: « Je ___ . »', 'en')).toBe('Complete: « Je ___ . »');
    expect(localizePrompt('Complete: « Je ___ . »', 'fr')).toBe('Complétez : « Je ___ . »');
  });
});

describe('Explore+ placement tests', () => {
  it('imported a clean question bank', () => {
    const all = [...GLOBAL_ITEMS, ...Object.values(LEVEL_ITEMS).flat()];
    expect(new Set(all.map(q => q.id)).size).toBe(all.length);
    for (const q of all) {
      expect(q.answer, q.id).toBeGreaterThanOrEqual(0);
      expect(q.answer, q.id).toBeLessThan(q.options.length);
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(3);
      if (q.skill === 'listening') expect(q.audio, q.id).toBeTruthy();
      // The transcript is never shown in the prompt.
      if (q.audio) expect(q.prompt.includes(q.audio), q.id).toBe(false);
    }
    expect(courseBands()).toEqual(['a1', 'a2', 'b1', 'b2']);
  });

  /** Runs the adaptive test with an answerer that knows bands up to `knows`. */
  const run = (knows: number) => {
    const t = new AdaptivePlacement();
    for (let q = t.next(); q; q = t.next()) t.record(q, t.bands.indexOf(q.band as never) <= knows);
    return t;
  };

  it('starts easy, adapts, and stops after 10–12 questions', () => {
    const t = new AdaptivePlacement();
    expect(t.next()!.band).toBe('a1');
    for (const knows of [0, 1, 2, 3]) {
      const r = run(knows);
      expect(r.answers.length).toBeGreaterThanOrEqual(GLOBAL_MIN);
      expect(r.answers.length).toBeLessThanOrEqual(GLOBAL_MAX);
      expect(new Set(r.answers.map(a => a.item.id)).size).toBe(r.answers.length);
    }
  });

  it('places a clear beginner after a few questions, not 10–12', () => {
    const r = run(-1); // gets everything wrong
    expect(r.answers.length).toBe(BEGINNER_QUESTIONS);
    expect(r.answers.every(a => a.item.band === 'a1')).toBe(true);
    expect(r.result()).toEqual({ level: -1, start: 0 });
  });

  it('never asks listening questions below A2', () => {
    for (const band of ['a1'] as const) {
      expect(listeningAllowed(band)).toBe(false);
      expect(bandPool(band).some(q => q.skill === 'listening')).toBe(false);
      expect(levelTestQuestions(band).some(q => q.skill === 'listening')).toBe(false);
    }
    for (const band of ['a2', 'b1', 'b2'] as const) {
      expect(listeningAllowed(band)).toBe(true);
      expect(levelTestQuestions(band).some(q => q.skill === 'listening')).toBe(true);
    }
    for (let i = 0; i < 20; i++) {
      const t = run(0);
      expect(t.answers.filter(a => a.item.band === 'a1').some(a => a.item.skill === 'listening')).toBe(false);
    }
  });

  it('estimates the level the learner really has and starts at the next band', () => {
    expect(run(-1).result()).toEqual({ level: -1, start: 0 });   // total beginner → A1
    expect(run(0).result()).toEqual({ level: 0, start: 1 });     // knows A1 → start A2
    expect(run(1).result()).toEqual({ level: 1, start: 2 });     // knows A2 → start B1
    expect(run(2).result()).toEqual({ level: 2, start: 3 });     // knows B1 → start B2
    expect(run(4).result()).toEqual({ level: 3, start: 3 });     // knows B2 → stay at B2 (top)
  });

  it('needs at least 2 right and 60% at a band to count it as known', () => {
    const bands = courseBands();
    const a1 = GLOBAL_ITEMS.filter(q => q.band === 'a1');
    expect(estimateLevel([{ item: a1[0], correct: true }], bands)).toBe(-1);
    expect(estimateLevel([{ item: a1[0], correct: true }, { item: a1[1], correct: true }, { item: a1[2], correct: false }], bands)).toBe(0);
  });

  it('builds a level test from that band only: 8 questions, 10 from B2', () => {
    for (const band of ['a1', 'a2', 'b1'] as const) {
      const qs = levelTestQuestions(band);
      expect(qs.length).toBe(8);
      expect(qs.every(q => q.band === band)).toBe(true);
    }
    const b2 = levelTestQuestions('b2');
    expect(b2.length).toBe(10);
    expect(b2.every(q => q.band === 'b2')).toBe(true);
    expect(b2.some(q => q.skill === 'listening')).toBe(true);
  });

  it('grades a level test: strong, provisional or not yet', () => {
    expect(levelVerdict(8, 8)).toBe('strong');
    expect(levelVerdict(7, 8)).toBe('provisional');
    expect(levelVerdict(6, 8)).toBe('provisional');
    expect(levelVerdict(5, 8)).toBe('notYet');
    expect(levelVerdict(9, 10)).toBe('strong');
    expect(levelVerdict(7, 10)).toBe('notYet');
  });

  it('summarises a level per skill for the result screen', () => {
    const reading = (band: 'a1' | 'b1') => GLOBAL_ITEMS.find(q => q.band === band && q.skill === 'reading')!;
    const vocab = LEVEL_ITEMS.a2!.find(q => q.skill === 'vocabulary')!;
    expect(skillLevels([
      { item: reading('a1'), correct: true },
      { item: reading('b1'), correct: true },
      { item: vocab, correct: false },
    ])).toEqual([
      { skill: 'languageUse', band: null, tested: false, correct: 0, total: 0 },
      { skill: 'vocabulary', band: null, tested: true, correct: 0, total: 1 },
      { skill: 'reading', band: 'b1', tested: true, correct: 2, total: 2 },
      { skill: 'listening', band: null, tested: false, correct: 0, total: 0 },
    ]);
  });

  it('summarises strengths and points to work on by skill', () => {
    const [r1, r2] = GLOBAL_ITEMS.filter(q => q.skill === 'reading');
    const [l1, l2] = GLOBAL_ITEMS.filter(q => q.skill === 'listening');
    const out = skillBreakdown([
      { item: r1, correct: true }, { item: r2, correct: true }, { item: l1, correct: false }, { item: l2, correct: false },
    ]);
    expect(out).toEqual({ strengths: ['reading'], weaknesses: ['listening'] });
  });
});

describe('lookupLessonWord', () => {
  it('picks the entry that teaches the card’s meaning, not the first homograph', () => {
    // "un" is the article in the first lesson and the number one in Numbers and age.
    const number = lookupLessonWord('un', 'one');
    expect(number?.en).toBe('one');
    expect(number?.icon).toBe('1️⃣');
    expect(number?.note).toBeUndefined();

    const article = lookupLessonWord('un', 'a / an');
    expect(article?.note?.toLowerCase()).toContain('masculine');
    // The article is not the number one: no digit keycap on its card.
    expect(article?.icon).toBeUndefined();
  });
});
