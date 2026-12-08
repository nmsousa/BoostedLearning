# Explore+ lessons — review copy

Source revision `ba0e307e` · 62 lessons · 881 words · 1490 sentences.

Everything a language reviewer needs to judge these lessons, and nothing else:
every lesson, every word, every sentence with its answer and its options.

## How to review this

This is a French course for an English-speaking beginner, taught in order.
**Lesson N teaches only what lessons 1…N−1 introduced** (plus its own vocabulary).
A false friend, a bad translation, the wrong gender, or a natural-sounding but
wrong option is a real defect.

For each sentence, check four things:

1. **French** — is the sentence natural and correct, at the level stated?
2. **Answer** — is it the word a native speaker would put in that gap? Split
   bilinguals often accept the other option too; that is a defect.
3. **Options** — are all three wrong, clearly wrong, and of the same kind as the
   answer (a verb form against verb forms, not a noun against a verb)? An option
   that also fits, that repeats a word already visible in the sentence, or that
   a beginner could not possibly know, is a defect.
4. **Translation** — does it say exactly what the French says, in plain English?

A sentence marked _(model)_ has no single correct word: it is practised as free
writing only, never as a multiple-choice gap. Its wrong options are not used.

## Output format

Report only sentences with a problem, one block each:

```
ID: a1-01/s12
Problem: option "sappelle" is not a word (should be "s'appelle")
Fix: <the corrected sentence, or the corrected options>
Why: <one sentence>
```

Use the sentence **ID**, not the row number. If a sentence is fine, say nothing.
If you are unsure whether something is a defect, say so and give your confidence.

## Conventions in this file

- `__` marks the gap the learner fills.
- _Answer_ is the expected word; _Options_ are the three alternatives offered.
- _Accepts_ lists other full sentences also counted correct in free writing.
- The **Grammar** line is the rule the lesson teaches; the **Words** table is
  everything the learner is supposed to know by the end of it.

---
