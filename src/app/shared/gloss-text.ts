/**
 * English glosses carry authoring notes in parentheses — "(tu)", "(formal)",
 * "(masculine)" — that are metadata, not part of the sentence. They are
 * stripped at DISPLAY time so quizzes can keep distinct accepted answers
 * while the learner never reads grammar jargon inside an exercise prompt.
 */
const NOTE_RE = /\s*\((?:tu|vous|formal|informal|familiar|masc\.?|fem\.?|m\.?|f\.?|plural|singular|masculine|feminine|both|either)[^)]*\)/gi;

export function stripGlossNotes(text: string): string {
  return text
    .replace(NOTE_RE, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}
