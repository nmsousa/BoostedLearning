# Explore+ content rules

Authoritative rules for writing or editing Explore+ lessons
(`src/app/maps/explore-plus/lessons/`). They are enforced by
`lessons.spec.ts` where a test exists; everything else is a review rule.

> **Master-prompt block.** Paste the section below into the prompt that
> generates lesson content. It is mandatory, not stylistic advice.

---

## Mandatory rule: one English prompt may have several correct French answers

A vocabulary item is a *meaning*, not a single French string. Never mark a
learner wrong for giving a legitimate translation just because it is not the
form the lesson displays. Register, region and context change which answer is
the most natural one; they do not make the others incorrect.

```
For every vocabulary item and every sentence you author:
1. List every French answer that a native speaker would accept as a correct
   translation of the English prompt, including formal/informal pairs,
   regional variants and context-dependent alternatives.
2. Keep ONE form as the taught/displayed answer. The others go in
   acceptedFr (words) or alt (sentences).
3. Every acceptedFr entry MUST carry a short learner-facing note explaining
   when it is used (register or context). Never add an alternative without a
   note.
4. Never invent a wrong-but-plausible French form as an alternative, and never
   accept a form that is actually a different meaning (bonsoir for hello).
5. English glosses carry British/American alternatives with ' / ', best first:
   'trousers / pants', 'the Underground / the subway'.
6. Grading never penalises a valid alternative. It only reports it:
   'correct, but informal'. A genuinely different meaning stays a wrong answer.
```

### Worked example

```ts
['bonjour', 'hello / good morning', 'The usual greeting during the day.', '👋', [
  { fr: 'salut', register: 'informal', note: 'Correct — but « salut » is informal. Use « bonjour » with strangers, in shops and in formal situations.' },
  { fr: 'coucou', register: 'familiar', note: 'Correct — but « coucou » is very informal and friendly. Best with close friends and family, never in formal situations.' },
]],
```

`lessonDeckGroups()` passes `acceptedFr` (plus `variants`) to the deck as
`accepted`/`notes`; `registerTreeDeck()` stores them on the card as
`acceptedForms`/`acceptedNotes`; Write shows the note under the green result.

### When to accept an alternative

| Difference | Example | Handling |
| --- | --- | --- |
| Formality / register | `bonjour` · `salut` · `coucou` | Accept all; note the register |
| Regional English | `metro` · `subway` · `the Underground` | `acceptedTranslations` (or ` / ` in `en`) |
| Context / situation | `au revoir` · `salut` (as goodbye) | Accept; note the context |
| Pronoun register | `s’il vous plaît` · `s’il te plaît` | Accept; note tu/vous |
| Accents | `cafe` for `café` | Already accepted (`accent`); do not add a variant |
| Elision apostrophe | `cest` for `c’est` | Already accepted for French (`typo`); do not add a variant |
| Spelling/inflection | plural, elided article | `variants` |
| Different meaning | `bonsoir` for `hello` | **Reject**: not an alternative |

## Words

- 10–27 words per lesson; every word is used by the lesson's games.
- Nouns ALWAYS include their article (`le métro`, `l’école`) and the English
  gloss stays bare (`metro`, `school`). The app adds English articles.
- Gender is metadata (`gender: 'masculine' | 'feminine'`), never `(m.)`/`(f.)`
  in the gloss.
- Register is metadata too: never write `please (formal)`, `you go (informal)`.
  The app reads a trailing `(formal)`/`(informal)` and shows it as a badge
  (`shared/register.ts`); new content should simply leave the suffix out.
- Use straight apostrophes nowhere: French text uses `’` (U+2019) only.
- All English alternatives go in `en` with `' / '` (`hello / good morning`);
  the FIRST one is what the app displays. `acceptedTranslations` adds more
  answers without changing the display.
- `acceptedFr[].note` is shown only when the learner gives that form, so it
  must make sense on its own.

## Sentences

- Unique across the entire course (case-insensitive), and each lesson needs at
  least 20. The games draw from this bank, and a learner plays 6 of the 8 of
  them, so a thin bank repeats the same sentences round after round. Aim for
  25–30 in starter/A1 and 20–25 from A2 up.
- `key` is exactly one token that appears in `fr`; it is the word Blanks hides.
- `wrong` is exactly three distinct single-token distractors, none equal to the
  key, all plausible members of the same word class.
- `alt` lists complete alternative French sentences that mean the same thing
  (e.g. `['Je m’appelle Ana.', 'Je suis Ana.']`).
- Sentences must reuse words already taught by that lesson or earlier ones.
— no new vocabulary smuggled in through examples.

## Structure and safety

- Never change a published `id`, its band position or its order: progress is
  keyed by level slot. New lessons are appended at the end of their band's
  40 slots.
- Keep `goal`, `grammar`, `icon` on every lesson.
- Run `npm test` (or the narrowest lesson spec) after content changes; never
  change accepted answers, scoring or level slots silently.

## Checklist before submitting content

1. Every English prompt that has more than one natural French translation
   lists them in `acceptedFr` with notes.
2. No accepted alternative has the same meaning as a *different* item.
3. British/American variants are present where they exist.
4. Gender and register are metadata; apostrophes are `’`; no gender or
   register suffixes in glosses.
5. Sentence keys appear in their sentence; distractors are 3, distinct, and
   single tokens.
6. Sentences are unique across the course and reuse known vocabulary.

Validation lives in `lessons.spec.ts`; grading behaviour in
`docs/LEVEL-ALGORITHM.md` §9.
