# Reviewing the lessons with an outside model

`npm run content:pack` writes `docs/review/`: the lessons in a form you can hand to
a person or a model that has never seen this repository.

| File | Use |
| --- | --- |
| `README.md` | How to review, what counts as a defect, and the reply format. Send this first. |
| `lessons-a1.md` … `lessons-b2.md` | One band per file (~45–125 KB). Send the band you care about. |
| `lessons.md` | All 62 lessons in one file (~270 KB); only for a large-context model. |
| `lessons.json` | The same content, structured, if you want to diff or filter it yourself. |
| `review-pack.zip` | Everything above, ready to attach in one go. |

These files are generated. Never edit them by hand: edit the lesson source in
`src/app/maps/explore-plus/lessons/`, then run `npm run content:pack` again.

## What a reviewer sees

Exactly what a learner is shown: the French as authored, the gap, the English
translation, the expected answer, the three options offered, and any alternative
answer accepted in free writing. Model sentences (no single correct answer) are
marked and carry no options, because they are never offered as a gap choice.

Sentence rows carry an ID such as `a1-01/s12` (`lessons.md`) or `s12` inside a
band file. Ask for findings by ID so the reply maps straight back to the source.

## Suggested prompt

```
Read README.md, then lessons-a1.md. Review every sentence as a French teacher
reviewing a beginner course: correct French, natural at the stated level, a
single answer that a native speaker would choose, three options that are all
clearly wrong and none of which also fits, and a translation that says exactly
the same thing. Report only the defective sentences, by ID, in the format from
README.md.
```

Give the reviewer the lesson order. Which words come later is the whole point:
an option the learner has not met yet is a defect, and only the ordering shows it.

## Turning the reply back into a fix

1. Paste the reply into an agent session in this repository.
2. The agent edits the lesson source files (never the generated pack).
3. Run `npm test` and `npm run content:check`: the audit rejects the reply's
   findings that are mechanically provable (an option that also fits the gap,
   a duplicate, an option inside its own sentence).
4. Run `npm run content:pack` again, so the next review starts from the new state.

The audit and the outside review are complementary: the audit proves what can be
proved, the reviewer catches what needs judgement (false friends, register,
unnatural phrasing). Neither replaces the other.
