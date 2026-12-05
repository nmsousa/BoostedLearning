/**
 * English glosses carry authoring notes in parentheses — "(tu)", "(formal)",
 * "(masculine)", "(m. plural)" — that are metadata, not part of the sentence.
 * They are stripped at DISPLAY time so quizzes can keep distinct accepted
 * answers while the learner never reads grammar jargon inside an exercise.
 *
 * Only a whole parenthetical made of annotation words is removed, so usage
 * text such as "(before a vowel)" or words like "(mass)" and "(for a person)"
 * are left alone.
 */
const ANNOTATION = '(?:tu|vous|formal|informal|familiar|polite|plural|singular|masculine|feminine|masc|fem|m|f|both|either)\\.?';
const NOTE_RE = new RegExp(
  '\\s*\\(' + ANNOTATION + '(?:(?:\\s*(?:\\/|,|&|and|or)\\s*|\\s+)' + ANNOTATION + ')*\\)',
  'gi',
);

export function stripGlossNotes(text: string): string {
  return text
    .replace(NOTE_RE, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

/**
 * Keep one item per visible English label. The Quiz and Match screens show
 * this stripped gloss, so two cards whose notes differ can collide; offering
 * the twin would create an impossible choice.
 */
export function uniqueByShownGloss<T>(items: T[], gloss: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter(item => {
    const label = stripGlossNotes(gloss(item)).toLowerCase();
    if (!label || seen.has(label)) return false;
    seen.add(label);
    return true;
  });
}
