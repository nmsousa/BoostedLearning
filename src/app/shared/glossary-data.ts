/**
 * The authored French glossary (no Angular): hand-written words + the lesson
 * and curriculum words. The service adds the course deck on top as a fallback.
 */
import { Glossary, type GlossEntry } from './glossary';
import { COMMON_FRENCH } from './french-glosses';
import { LESSONS } from '../maps/explore-plus/lessons/lessons';
import { CORE_TIERS, THEME_DEFS } from '../maps/explore-core/explore-curriculum';
import { withoutRegister } from './register';

const real = (e: GlossEntry): boolean => !!e.fr && e.fr !== '—';

/**
 * The lesson + curriculum words (they add to each other's meanings).
 * Register suffixes ("please (formal)") are stripped: the word's register is
 * metadata on the card and shows as a badge, not as part of the meaning.
 */
export function curriculumFrenchEntries(): GlossEntry[] {
  return [
    ...LESSONS.flatMap(l => l.words.map(w => ({ fr: w.fr, en: w.en }))),
    ...CORE_TIERS.flatMap(c => c.words.map(w => ({ fr: w.fr, en: w.en }))),
    ...THEME_DEFS.flatMap(th => th.tiers.flat().map(w => ({ fr: w.fr, en: w.en }))),
  ].filter(real).map(e => ({ ...e, en: withoutRegister(e.en) }));
}

/** Hand-written words are final; curriculum words add to the rest. */
export function authoredFrenchGlossary(): Glossary {
  const common = COMMON_FRENCH.map(e => ({ ...e, en: withoutRegister(e.en) }));
  return new Glossary().add(common, { lock: true }).add(curriculumFrenchEntries());
}
