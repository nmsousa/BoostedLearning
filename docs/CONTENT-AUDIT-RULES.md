# Explore+ content rules

The authored Explore+ lessons (`src/app/maps/explore-plus/lessons/`) are hand-written data. A
sentence has one focus word (`key`), three wrong options (`wrong`) and, for Write, complete
alternative answers (`alt`). Nothing about that data is generated at runtime, so a content defect
reaches the learner exactly as typed.

This document is the rulebook for that data and for `npm run content:check`, the deterministic
checker that applies it. The checker exists because reviewing 1 490 sentences by hand is not a
process: it is a favour. The rules below are written down so anyone — a person, an AI agent or a
content dashboard — can run the same check and get the same answer.

## 1. The one-answer contract

Every mode that offers options must have exactly one defensible answer. The blank is the
sentence with one word removed; the learner picks among the focus word and its three distractors.

| Mode | Answer shape | What that means for authors |
| --- | --- | --- |
| Quiz, Quiz Audio | one word | Word options come from `lessonQuizOptions`; they must differ in meaning, not only in spelling. |
| Blanks, Mix | one word in a sentence | `wrong` must not also fit the frame. This is the rule the old `Bonsoir, monsieur.` items broke. |
| Build, Audio Build | one word order | The words are the sentence; nothing to disambiguate. |
| Match | one pair | Pairs are words and glosses; duplicates are rejected at build time. |
| Write | free text | **No options**, so several correct answers are fine: list them in `alt`. `wrong` is never shown. |

So a sentence may have several valid answers only where the learner types it. Wherever the app
offers a choice, one option must win on meaning **and** on grammar. If that is impossible (every
word of the class fits), the sentence is a **model sentence** and is not used as a blank — see
§4.

## 2. Running the check

```bash
npm run content:check                # readable report; exit 1 on errors
npm run content:check -- --all       # list every warning, not just the first 20 per rule
npm run content:check -- --strict    # warnings also fail the check (use in CI)
npm run content:check -- --json      # machine-readable for the studio/dashboard
npm test                             # runs the same audit over the real curriculum
```

The CLI bundles the TypeScript sources with esbuild and imports them, so it audits exactly the
content the app ships, with no copy of the data. The rules live in
`src/app/maps/explore-plus/lessons/lesson-audit.ts`; `lesson-audit.spec.ts` runs the same function,
so the CLI and the test suite cannot disagree.

Exit codes: `0` no errors, `1` at least one error (or any warning with `--strict`). Warnings are
quality signals and do not fail a normal run.

## 3. The rules

Each issue carries a stable `rule` id, a `severity`, the `lessonId`, the French `sentence` (when
there is one) and a human-readable `detail`.

### `sentence-key-missing` — error

The focus word must appear in `fr`, token for token. If it does not, the blank cannot be built and
the sentence silently disappears from Blanks.

```ts
s('Bonjour, madame.', 'Hello, madam.', 'monsieur', [...]) // monsieur is not in the sentence
```

### `sentence-distractor-count` — error

Two or three distractors, all different: two in A1 (three choices on screen) and three from A2 on
(four choices). Duplicates waste an option and can make a question unanswerable by elimination,
and a count the band never shows is padded or truncated by the runtime gate (`gateDistractors`).

### `sentence-distractor-key` — error

A distractor equal to the key (ignoring case and accents) would be a second way to answer.

### `sentence-distractor-in-sentence` — error

An option that is already visible in the sentence is not an option: `Merci ___ monsieur.` with
`merci` among the choices produces `Merci merci monsieur.` It also teaches the learner to copy a
word instead of reading the sentence.

```ts
s('Merci beaucoup, monsieur.', 'Thank you very much, sir.', 'beaucoup', ['merci', ...]) // rejected
```

Determiners, pronouns, prepositions and conjunctions are exempt: `Une femme regarde ___ homme.`
with `une` among the options is a legitimate agreement question, because the article is the
grammar under test. Content words, verbs and nouns are never exempt.

### `sentence-distractor-also-valid` — error

The decisive rule. A distractor is rejected when **the course itself proves it fits**: another
authored sentence has the identical normalised frame (same words in the same order, with `___` at
the same token) and uses that distractor as its key. The report quotes the proving sentence.

```ts
s('Bonsoir, monsieur.', 'Good evening, sir.', 'Bonsoir', ['Bonjour', ...])
s('Bonjour, monsieur.', 'Hello, sir.', 'Bonjour', ['Bonsoir', ...])   // both are flagged
```

This is a *proof*, not a guess: if the course teaches `Bonjour, monsieur.`, then `Bonjour` also
completes `___ , monsieur.` No list of synonyms is needed and no model call is involved.

The rule cannot see a valid alternative the course never authored. Category frames — greetings,
days of the week, clock times, nationalities, cities, left/right, `J'aime ___` — are ambiguous by
nature; treat them as model sentences rather than trying to out-guess them.

### `sentence-distractor-untaught` — warning

An option the course never teaches, in a word list or in any authored sentence. The complaint that
started this rulebook is exactly this: `___ monsieur` with `Noir` and `Pluie` among the options.
The word is real French, but the learner has never met it and cannot use it as a meaningful
distractor.

The check is a heuristic, and it counts a word as taught when any form of it appears anywhere: the
same token, an elided form (`l'hôtel` for `hôtel`), a shared four-letter stem (`marchons` for
`marcher`, `brille` for `briller`), or a closed family the stem cannot prove (`mes` for `mon`,
`nous` for `on`). It never matches on a prefix alone, because prefixes lie: `comprend` is not
`comment`, `va` is `aller` and not `mauvais`.

It is a warning because advanced lessons legitimately use vocabulary outside the course list. Fix by
reusing taught words, or promote the word into the lesson's `words` list when it is genuinely part
of the lesson — `nom` belongs beside `prénom` in `a1-03` for that reason. An option that is a
An option that is another form of the answer (`mes` for `mon`, `sait` for `savoir`) passes the
same family test: it gives the learner nothing to choose between.

### `sentence-source-missing` — warning

The studio attaches a file and line to every sentence through `lesson-source.ts`. That table is
hand-maintained (`npm run content:source` rewrites it from the lesson files) because the lessons
must stay plain data for the learner app. This rule fires when a newly authored sentence has no
reference yet: the finding is still correct, but the studio cannot link to its source line.

### `sentence-option-case-leak` — error

When the blank is mid-sentence and the key is capitalised (`Paris`, `Marie`), at least one
distractor must be capitalised too; otherwise capitalisation alone reveals the answer. At the
start of a sentence every option is capitalised by `optionLabel` (`src/app/shared/option-case.ts`),
so this rule only inspects mid-sentence blanks.

### `sentence-duplicate` — error

The same French sentence authored twice. Comparison lower-cases and collapses whitespace but keeps
punctuation: `Tu as un frère.` (statement) and `Tu as un frère ?` (question) are different
sentences and are allowed.

### Grammar-spread quick checks

The rules above are about the sentence pool. The quick checks of a lesson's grammar spread
(`lesson.teaching.sections[].checks`) are played exactly like sentence options, so they obey the
same contract, under their own ids:

### `check-answer-missing` — error

The check's `answer` is not one of its `options`. A learner would have no right answer to find.

### `check-blank-count` — error

A quick check has exactly one `___` blank. The check accepts one answer, so a prompt with two
blanks leaves one blank open and cannot be completed. Fix the other word in the sentence.

### `check-option-count` — error

Two or three distinct options. Duplicates and a one-option question both break the exercise.

### `check-option-untaught` — warning

An option the course never teaches. The first lesson can only ask about the words it just taught,
because there is nothing else to compare.

### `check-option-ahead` — warning

An option from a later lesson. Everything a check shows is presented as known material, so it must
already have been taught: a rule that introduces `pourrais` may not offer it as a wrong option in an
earlier lesson.

## 4. Model sentences (`model(...)`)

Some sentences have no single determinate word. `Il est ___ heures.` with `huit` / `neuf` / `dix`
is not a question with one answer; it is a translation prompt. If the English gloss is not shown,
any of the three is a defensible completion, and the exercise becomes a coin toss.

`model(...)` in `lesson-types.ts` marks such a sentence. It keeps it in the lesson and keeps its
translation, but removes the blank:

```ts
model('Il est huit heures.', 'It is eight o’clock.', 'huit', ['neuf', 'dix', 'onze'])
```

What changes:

- **Blanks and Mix** skip it. Both build questions only from phrases with a `blankIndex`, and
  `toPhrase` omits that index for a model sentence. This is why the learner no longer meets the
  ambiguous item.
- **Write** keeps it, with `alt` as accepted alternatives.
- **Build, Audio Build and Match** keep it: they never offer options.

Use `model(...)` when the slot is a category, not a word: greetings, politeness formulas, days,
months, clock times, nationalities, cities and countries, weather, colours, preferences
(`J'aime ___`), and answers to yes/no questions. Keep `key` and `wrong` accurate anyway: they
document the class and keep the model sentence consistent if it is ever turned back into a blank.

Do **not** use `model(...)` to hide a fixable option. `Je mange une ___` with `pomme` / `poire` /
`banane` is fixable: replace the semantically valid distractor with a word of the same class that
is wrong here (an agreement variant, a different part of speech, a word that contradicts the
sentence). Model sentences are the exception for genuinely unbounded slots.

## 5. Distractor quality

The checker can only reject what it can prove. These are the authoring rules it cannot fully
enforce, and they matter more than the machinery:

1. **Same slot, wrong word.** A distractor must be the kind of word the blank could take: an
   article for an article slot, a verb form for a verb slot. `Bonjour` / `Noir` / `Pluie` for
   `___ , monsieur.` is not a question; it is noise.
2. **Plausible, not silly.** Prefer the error a learner actually makes: agreement
   (`belge` / `belges`), person (`suis` / `es`), tense (`serai` / `serais`), gender
   (`petit` / `petite`).
3. **No synonym of the key.** If `calme` completes `Le village était petit et ___.` as well as
   `tranquille`, the two are indistinguishable. Replace the synonym, not the key.
4. **No option that repeats the sentence.** See `sentence-distractor-in-sentence`.
5. **Different shapes.** Never offer two forms that differ only by a letter if only one is wrong
   for a reason the learner can see.
6. **Never let formatting answer.** Case, spacing and accents must not single out the key.
7. **Write gets alternatives, not distractors.** `alt` lists complete sentences that mean the
   same thing (`Je m'appelle Marc.` / `Je me nomme Marc.`). It is never shown as an option.

## 6. Known limits

The audit is deterministic by design. It does not use a language model at runtime and it does not
ship one. Consequences:

- It cannot prove that two words are synonyms. `calme` vs `tranquille` is caught only when the
  course happens to author the same frame with the other key.
- It cannot parse parts of speech. `sentence-distractor-untaught` is the proxy for "the learner
  has never seen this word"; it is a warning, not a verdict.
- It does not audit the bundled decks (`src/assets/decks/*.json`). Those are a separate content
  family with their own generator and `scripts/audit-french.mjs`.
- It does not judge translation quality or CEFR level. Those stay editorial decisions.

When a rule and a sentence disagree, the sentence is usually right and the rule needs a narrower
definition — but only after the case has been checked by hand. Never silence a rule by weakening
it globally; fix the data or add a documented exemption.

## 7. Extending the rules

1. Add the id to `AuditRuleId` in `lesson-audit.ts` and push an issue where it belongs.
2. Add a title to `RULE_TITLES` in `scripts/content-check.mjs` so the report reads well.
3. Add a fixture to `lesson-audit.spec.ts`: one positive case, one negative case. Fixtures are
   tiny synthetic lessons, not real content, so they keep testing the rule and not the curriculum.
4. Add the rule to this document, including why it exists and how to fix a finding.
5. Run `npm run content:check` and `npm test`.

The real curriculum must stay at zero errors (`expect(auditErrors(auditLessons(LESSONS))).toEqual([])`).
If a new rule finds real defects, fix the content in the same change; do not land a red audit.

## 8. For the content studio

`npm run content:studio` serves `tools/content-studio/` on `127.0.0.1` (see
`tools/content-studio/README.md`). It is a developer tool: it is never bundled into `www`, never
shipped by OTA and never reaches the learner app. It renders the report from
`npm run content:check -- --json`; it does not re-implement a single rule.

- Rows are **sentences**, not lessons: one row per authored sentence with its focus word, its
  options, the modes that offer them and its source file/line.
- Severity, rule and detail come from the audit; the studio only groups, filters and links.
- There is no write button. Fixes are edits to the TypeScript source, reviewed and tested like
  any other change; the studio copies a locator (`file:line`) or the finding summary to the
  clipboard so an agent or an editor can jump straight to it.

Any other consumer (the `boostionary-content-studio-pack`, a future dashboard) should read the same
report instead of re-implementing the rules. It contains `totals`, the full `issues` array (stable
rule ids, severity, lesson, sentence, detail, affected `uids`) and `items`: every sentence with its
options, the modes that use it and its source file/line.