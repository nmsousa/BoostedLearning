/* Content Studio · the plan tab.

   Every lesson becomes one proposal: which article set the learner has met by that
   point, how many options the band may show, which authored sentences still offer
   a wrong option the learner cannot use yet, and the grammar spread it already
   carries. Everything here is a function of the report the checker produced
   (lesson order, vocabulary, findings, spread counts); the studio owns no rule and
   computes no verdict of its own. */

export const PLAN_RULES = {
  'sentence-distractor-untaught': 'a word the course never teaches',
  'sentence-distractor-ahead': 'a word from a later lesson',
  'sentence-distractor-article-ahead': 'an article from a later lesson',
};

/** Findings that are about the option list of a sentence, in display order. */
const OPTION_RULES = ['sentence-distractor-untaught', 'sentence-distractor-ahead', 'sentence-distractor-article-ahead'];

// The lessons that teach each article set: the sets themselves are closed, so
// offering a member before its lesson breaks the closed-set exercise.
export const ARTICLE_SETS = {
  indefinite: { id: 'a1-01', label: 'un · une · des' },
  definite: { id: 'a1-05', label: 'le · la · les · l’' },
};

/** The sentence with its blank, short enough for one table cell. */
export function planExcerpt(fr, key, limit = 48) {
  const word = String(key ?? '');
  const at = word ? String(fr).indexOf(word) : -1;
  const text = at < 0 ? String(fr) : `${fr.slice(0, at)}___${fr.slice(at + word.length)}`;
  return text.length <= limit ? text : `${text.slice(0, limit - 1)}…`;
}

/** The option a finding is about: the first quoted word of its detail. */
export function quotedOption(detail) {
  const match = /"([^"]+)"/.exec(String(detail ?? ''));
  return match ? match[1] : null;
}

/**
 * One proposal per lesson, in authored order.
 *
 * `known` climbs with the lessons: an article set is known from the lesson that
 * teaches it on, so the last lesson of a band knows both.
 */
export function buildPlan(report) {
  const lessons = report?.lessons ?? [];
  const byLesson = new Map();
  for (const issue of report?.issues ?? []) {
    if (!byLesson.has(issue.lessonId)) byLesson.set(issue.lessonId, []);
    byLesson.get(issue.lessonId).push(issue);
  }
  const items = new Map((report?.items ?? []).map((item) => [item.uid, item]));
  const order = new Map(lessons.map((lesson, index) => [lesson.id, index]));
  const position = (id) => (order.has(id) ? order.get(id) : Number.POSITIVE_INFINITY);

  return lessons.map((lesson, index) => {
    const own = byLesson.get(lesson.id) ?? [];
    const fixes = own
      .filter((issue) => OPTION_RULES.includes(issue.rule))
      .sort((a, b) => OPTION_RULES.indexOf(a.rule) - OPTION_RULES.indexOf(b.rule))
      .map((issue) => ({
        uid: issue.uids[0],
        // Blank the sentence's focus word and name the offending option beside it:
        // the finding is about a wrong option, not about a word in the sentence.
        sentence: planExcerpt(issue.sentence, items.get(issue.uids[0])?.key ?? ''),
        option: quotedOption(issue.detail),
        rule: issue.rule,
        why: PLAN_RULES[issue.rule] ?? issue.rule,
      }));
    return {
      id: lesson.id,
      band: lesson.band,
      level: lesson.level,
      title: lesson.title,
      words: (lesson.words ?? []).length,
      /** Article sets the learner has met by the end of this lesson. */
      known: [
        ...(position(ARTICLE_SETS.indefinite.id) <= index ? [ARTICLE_SETS.indefinite.label] : []),
        ...(position(ARTICLE_SETS.definite.id) <= index ? [ARTICLE_SETS.definite.label] : []),
      ],
      /** Options the band may show, the answer included. */
      choices: lesson.band === 'a1' ? 3 : 4,
      fixes,
      /** The grammar spread as authored: pages (rules + “À toi”) and quick checks. */
      spread: lesson.teaching ?? null,
    };
  });
}