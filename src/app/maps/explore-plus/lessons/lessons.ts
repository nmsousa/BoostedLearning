/**
 * Explore+ lessons — the full ordered list + the helpers the games use.
 *
 * Lesson N (1-based, in LESSONS order) is deck level N of the "lesson-<lang>"
 * deck. Games read the level's words from the deck as usual, and its authored
 * sentences from `lessonPhrases(level)` (never generated).
 */
import type { GeneratedPhrase } from '../../../../core/phrase-builder/phrase-builder';
import { stripNotes } from '../../../../core/phrase-builder/blocks';
import type { BuildStage } from '../../../../core/phrase-builder/build-run';
import { englishWithArticle } from '../../../shared/articles';
import { uniqueByShownGloss } from '../../../shared/gloss-text';
import { BANDS, type BandDef, type Lesson, type LessonBand, type LessonSentence, type LessonWord } from './lesson-types';
import { LESSONS_STARTER } from './lessons-starter';
import { LESSONS_A1 } from './lessons-a1';
import { LESSONS_A2 } from './lessons-a2';
import { LESSONS_B1 } from './lessons-b1';
import { LESSONS_B2 } from './lessons-b2';
import { withSourceRefs } from './lesson-source';

export * from './lesson-types';

/**
 * Every lesson in learning order (band by band). Each sentence also carries the
 * file and line it was authored on (see lesson-source.ts); games ignore it.
 */
export const LESSONS: readonly Lesson[] = withSourceRefs([...LESSONS_STARTER, ...LESSONS_A1, ...LESSONS_A2, ...LESSONS_B1, ...LESSONS_B2]);

/**
 * Fixed deck layout: each band owns BAND_SLOTS levels (A1 → 1–40, A2 → 41–80,
 * B1 → 81–120, B2 → 121–160), so adding a lesson at the end of a band never
 * shifts the saved progress of the next bands. Unused slots are "—" placeholders.
 */
export const BAND_SLOTS = 40;

export function bandOf(band: LessonBand): BandDef {
  return BANDS.find(b => b.id === band) ?? BANDS[0];
}

function lessonsOfBand(band: LessonBand): Lesson[] {
  return LESSONS.filter(l => l.band === band);
}

/** The lesson at a deck level (1-based), or undefined (placeholder slot). */
export function lessonAtLevel(level: number): Lesson | undefined {
  if (level < 1) return undefined;
  const band = BANDS[Math.floor((level - 1) / BAND_SLOTS)];
  return band ? lessonsOfBand(band.id)[(level - 1) % BAND_SLOTS] : undefined;
}

/** Deck level (1-based) of a lesson id, or 0. */
export function levelOfLesson(id: string): number {
  const lesson = LESSONS.find(l => l.id === id);
  if (!lesson) return 0;
  const b = BANDS.findIndex(x => x.id === lesson.band);
  return b * BAND_SLOTS + lessonsOfBand(lesson.band).indexOf(lesson) + 1;
}

/** A word as the lesson deck receives it, with every accepted French form. */
export interface LessonDeckWord {
  fr: string;
  en: string;
  /** Other valid French answers (spelling variants + `acceptedFr` entries). */
  accepted?: string[];
  /** Learner-facing note per accepted form, so a valid alternative can be explained. */
  notes?: Record<string, string>;
  /** Other valid English answers (e.g. “you are called” for “your name is”). */
  acceptedEn?: string[];
}

/** Accepted alternatives of a lesson word, plus their notes. */
export function lessonWordAnswers(w: LessonWord): { accepted: string[]; notes: Record<string, string> } {
  const accepted = [...new Set([...(w.variants ?? []), ...(w.acceptedFr ?? []).map(a => a.fr)])]
    .filter(f => f.trim() && f.trim().toLowerCase() !== w.fr.trim().toLowerCase());
  const notes: Record<string, string> = {};
  for (const alt of w.acceptedFr ?? []) if (alt.note) notes[alt.fr] = alt.note;
  return { accepted, notes };
}

/** The noun without its indefinite/partitive article ("une chaise" → "chaise"). */
function withoutArticle(fr: string): string | null {
  const t = fr.trim();
  const bare = t
    .replace(/^(?:un|une|du|des)\s+/i, '')
    .replace(/^de la\s+/i, '')
    .replace(/^de l['’]\s*/i, '');
  return bare !== t ? bare.trim() : null;
}

/**
 * Every French answer accepted when the learner translates a lesson word.
 *
 * The English gloss is intentionally bare ("chair", "milk"), so a noun typed
 * without the article that the lesson displays ("une chaise", "du lait") is a
 * valid translation too. Alternatives keep their own article forms as well.
 */
export function lessonWordAcceptedAnswers(w: LessonWord): string[] {
  const answers = [w.fr, ...lessonWordAnswers(w).accepted];
  const out = new Set(answers);
  for (const form of answers) {
    const bare = withoutArticle(form);
    if (bare) out.add(bare);
  }
  return [...out];
}

/** The deck groups to register: one per slot, in level order. */
export function lessonDeckGroups(): { skill: string; words: LessonDeckWord[] }[] {
  return Array.from({ length: BANDS.length * BAND_SLOTS }, (_v, i) => {
    const lesson = lessonAtLevel(i + 1);
    if (!lesson) return { skill: `— ${i + 1}`, words: [{ fr: '—', en: '—' }] };
    return {
      skill: lesson.title,
      words: lesson.words.map(w => {
        const { notes } = lessonWordAnswers(w);
        const accepted = lessonWordAcceptedAnswers(w)
          .filter(f => f.trim().toLowerCase() !== w.fr.trim().toLowerCase());
        return {
          fr: w.fr,
          en: w.en,
          ...(accepted.length ? { accepted } : {}),
          ...(Object.keys(notes).length ? { notes } : {}),
          ...(w.acceptedTranslations?.length ? { acceptedEn: w.acceptedTranslations } : {}),
        };
      }),
    };
  });
}

/**
 * Word metadata (note / icon) by French text for the Learn cards.
 *
 * The same French form can be taught in more than one lesson ("un" is the
 * article in the first lesson and the number one in Numbers and age). When the
 * card's English meaning is given, prefer the entry that teaches that meaning,
 * so a card never borrows another lesson's note or icon.
 */
export function lookupLessonWord(fr: string, en?: string): LessonWord | undefined {
  const k = fr.trim().toLowerCase();
  const meaning = en?.trim().toLowerCase();
  const matches: LessonWord[] = [];
  for (const l of LESSONS) {
    for (const w of l.words) if (w.fr.toLowerCase() === k) matches.push(w);
  }
  if (matches.length === 0) return undefined;
  if (!meaning) return matches[0];
  const same = matches.find(w => w.en.trim().toLowerCase() === meaning);
  if (same) return same;
  const related = matches.find(w => {
    const e = w.en.trim().toLowerCase();
    return e.includes(meaning) || meaning.includes(e);
  });
  return related ?? matches[0];
}

/**
 * The sentence's words, without punctuation ("Bonjour, madame !" → Bonjour,
 * madame). `keepEndMark` leaves the closing "?" / "!" / "…" on the last word
 * instead of dropping it, so a game can show it as part of the sentence.
 */
export function sentenceTokens(fr: string, opts: { keepEndMark?: boolean } = {}): string[] {
  return stripNotes(fr)
    .split(/\s+/)
    .map((t) => t
      .replace(/^[«"“(¿¡]+/, '')
      .replace(opts.keepEndMark ? /[.,;:»"”)]+$/ : /[.,!?;:…»"”)]+$/, ''))
    .filter((t) => Boolean(t) && !/[()\[\]]/.test(t));
}

/**
 * Index of the sentence's focus word in its tokens (-1 if missing). The tokens
 * keep punctuation ("va ?"), so the key is matched without it — otherwise a
 * question whose key is its last word ("Bonjour, Léa. Ça va ?" → "va") found no
 * blank at all and never became a question.
 */
export function keyIndex(sentence: LessonSentence): number {
  const k = sentence.key.toLowerCase().replace(/[.,!?;:…]+$/, '');
  return sentenceTokens(sentence.fr, { keepEndMark: true })
    .findIndex(t => t.toLowerCase().replace(/[.,!?;:…]+$/, '') === k);
}

/** An authored sentence in the shape every phrase game already uses. */
export function toPhrase(sentence: LessonSentence): GeneratedPhrase {
  // Keep the closing mark on the last word (stripped below): the games show the
  // mark as part of the sentence, and Blanks splits it off to display it.
  const tokens = sentenceTokens(sentence.fr, { keepEndMark: true });
  const idx = keyIndex(sentence);
  return {
    tokens,
    target: sentence.fr,
    en: sentence.en,
    // A model sentence (blank: false) has no determinate answer, so it never
    // reaches Blanks or Mix: both skip phrases without a blankIndex.
    ...(idx >= 0 && sentence.blank !== false ? { blankIndex: idx } : {}),
    distractors: [...sentence.wrong],
    accepted: [sentence.fr, ...(sentence.alt ?? [])],
    ...(sentence.__file && sentence.__line ? { source: { file: sentence.__file, line: sentence.__line } } : {}),
  };
}

/** Fisher–Yates shuffle (copy). */
export function shuffled<T>(a: readonly T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** Up to `max` of a lesson's authored sentences as phrases, in random order. */
/** Up to `max` authored sentences: the level's lesson, or every lesson at level 0. */
export function lessonPhrases(level: number, max = 12): GeneratedPhrase[] {
  const sentences = level > 0 ? (lessonAtLevel(level)?.sentences ?? []) : LESSONS.flatMap(l => l.sentences);
  return shuffled(sentences).slice(0, max).map(toPhrase);
}

/**
 * How the Build games present a lesson's sentences: the whole of A1 uses the
 * easier direction only; A2+ mixes both and sometimes starts with the harder
 * direction.
 */
export function lessonBuildStage(level: number): BuildStage {
  const lesson = lessonAtLevel(level);
  if (!lesson) return 'hard';
  return lesson.band === 'a1' ? 'easy' : 'advanced';
}

/** Matching: whether this session shows English on the left (learning word on the right).
 *  Same progression as Build: never in the easy stage; sometimes from A2 on. */
export function lessonMatchEnglishLeft(level: number, random: () => number = Math.random): boolean {
  return lessonBuildStage(level) !== 'easy' && random() < 0.5;
}

/** CEFR band that owns a deck level, or undefined outside the authored slots. */
function bandAtLevel(level: number): BandDef | undefined {
  if (!Number.isFinite(level) || level < 1) return undefined;
  return BANDS[Math.floor((level - 1) / BAND_SLOTS)];
}

/**
 * Match: how many pairs are on the board at once.
 *
 * Beginners should not meet a big board in their first lesson: A1 keeps the
 * board at three pairs, and A2 and above use four.
 */
export function lessonMatchPairs(level: number): number {
  return bandAtLevel(level)?.id === 'a1' ? 3 : 4;
}

/**
 * Quiz: how many answer options to offer.
 *
 * All of A1 stays at three options so a beginner only compares two wrong
 * answers; A2 and above use four.
 */
export function lessonQuizOptions(level: number): number {
  return bandAtLevel(level)?.id === 'a1' ? 3 : 4;
}

/** English words of a lesson, as distractors for the reverse (build-English) direction. */
export function lessonEnglishPool(level: number): string[] {
  const lesson = lessonAtLevel(level);
  if (!lesson) return [];
  return lesson.words.map(w => w.en.trim()).filter(w => w && !/\s/.test(w));
}

/**
 * The word tokens of an English sentence, as the Build games bank them.
 * Parenthetical notes ("(tu)", "(formal)") are dropped: they describe the
 * French, they are not part of the English sentence.
 */
export function englishTokens(en: string): string[] {
  return stripNotes(en).split(/\s+/).filter(Boolean);
}

/**
 * One Write+ question: the English prompt shown, and every French form accepted.
 * The English gloss is stored bare, so show its first natural alternative with
 * the article the French answer needs ("chair" → "a chair").
 */
export function lessonWriteWord(w: LessonWord): { fr: string; en: string; accepted: string[] } {
  // "un an" / "une heure" mean "one year" / "one o'clock", not "a one…".
  const en = /^one\b/i.test(w.en) ? w.en : englishWithArticle(w.fr, w.en);
  return { fr: w.fr, en, accepted: lessonWordAcceptedAnswers(w) };
}

/**
 * Up to `max` lesson words for Write+ (the level's lesson, or every lesson at
 * level 0), one per VISIBLE English prompt.
 *
 * Two words can show the same prompt ("un" and "une" both display "a / an");
 * asking both in one session would repeat the question with no way to tell
 * which French word is expected. The first word of each prompt is kept.
 */
export function lessonWriteWords(level: number, max: number): { fr: string; en: string; accepted: string[] }[] {
  const words = level > 0 ? (lessonAtLevel(level)?.words ?? []) : LESSONS.flatMap(l => l.words);
  return uniqueByShownGloss(shuffled(words).map(lessonWriteWord), w => w.en).slice(0, max);
}

/** Up to `max` sentences for Write: the French to type + every accepted answer. */
export function lessonWriteItems(level: number, max: number): { fr: string; en: string; accepted: string[] }[] {
  const lesson = lessonAtLevel(level);
  if (!lesson) return [];
  return shuffled(lesson.sentences).slice(0, max).map(x => ({
    fr: x.fr, en: x.en, accepted: [x.fr, ...(x.alt ?? [])],
  }));
}