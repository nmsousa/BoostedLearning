# Boostionary Explore+ curriculum update

## Included files

- `lesson-types.ts` — additive optional curriculum metadata and vocabulary typing.
- `lessons-starter.ts` — revised four absolute-beginner lessons (they now open A1).
- `lessons-a1.ts` — revised A1 lessons (they follow the four absolute-beginner ones).
- `vocabulary.ts` — central vocabulary registry built from all four bands.
- `grammar.ts` — reusable grammar reference for the revised A1 curriculum.
- `curriculum.ts` — lesson sequence metadata and prerequisite validation.

## Integration

Copy these files into `src/app/maps/explore-plus/lessons/`, replacing the matching files.

The existing `lessons.ts` imports `LESSONS_STARTER` and `LESSONS_A1` and therefore does not need to change. The new registries import `LESSONS` from `./lessons`; import them directly where needed:

```ts
import { VOCABULARY, getNewVocabularyForLesson, getVocabularyItem } from './vocabulary';
import { GRAMMAR_POINTS, grammarForLesson, validateGrammarLinks } from './grammar';
import { CURRICULUM, validateCurriculum, validateLessonContent } from './curriculum';
```

## Showing grammar explanations

The existing lesson card can continue to show `lesson.grammar`. To show the expanded teaching note, add a collapsible “Grammar tip” section that reads:

- `lesson.grammarExplanation`
- `lesson.grammarExamples`

A simple Ionic template example:

```html
<ion-accordion-group *ngIf="lesson.grammarExplanation || lesson.grammarExamples?.length">
  <ion-accordion value="grammar">
    <ion-item slot="header"><ion-label>Grammar tip</ion-label></ion-item>
    <div slot="content" class="ion-padding">
      <p>{{ lesson.grammarExplanation }}</p>
      <ul *ngIf="lesson.grammarExamples?.length">
        <li *ngFor="let example of lesson.grammarExamples">{{ example }}</li>
      </ul>
    </div>
  </ion-accordion>
</ion-accordion-group>
```

These fields are optional, so older A2–B2 lessons remain valid. Do not make the new fields required until those bands have been migrated.

## New-word behaviour

Use `getNewVocabularyForLesson(lessonId)` to show the words first introduced by that lesson. Do not decide novelty by checking whether a string appears in the current sentence.

The registry determines the curriculum introduction point. Learner-specific state (seen, remembered, mastered, due for review) belongs in the progress store and should be keyed by the stable vocabulary `id`.

Example:

```ts
const newWords = getNewVocabularyForLesson('a1-03');
const item = getVocabularyItem('fr-je-voudrais');
const newIds = new Set(newWords.map(word => word.id));
const word = getVocabularyItem(lessonWord.fr);
const showNewBadge = !!word && newIds.has(word.id);
```

The registry canonicalises articles and regular plural forms, so `un livre` / `le livre` and `une pomme` / `des pommes` share one stable ID. For homonyms or genuinely different senses, set `vocabularyId` explicitly on the `LessonWord`.

`VOCABULARY` automatically includes existing A2–B2 vocabulary too. Its inferred gender and part of speech for those legacy entries are conservative defaults; add explicit metadata to `explicitMetadata` or to individual `LessonWord` entries when migrating those lessons.

## Prerequisites and unlocks

`prerequisites` are stable lesson IDs. The revised A1 lessons (including the four absolute-beginner ones that open the band) use a simple sequential chain. The existing deck layout and lesson IDs are unchanged.

`validateCurriculum()` checks that prerequisites exist and appear earlier in the course. Run `validateCurriculum()`, `validateLessonContent()` and `validateGrammarLinks()` in a unit test or content-validation script. The deeper content validator checks lesson minimums, duplicate entries/sentences, focus keys and distractor shape.

## Important content-engine notes

- The authored sentence arrays remain in the existing game-facing shape.
- Every lesson has at least 10 words and 8 sentences to satisfy current game requirements.
- Sentence focus keys and distractors remain single tokens.
- The curriculum registry does not infer mastery. A word can be introduced in an earlier lesson and still be unseen by a learner who skipped that lesson; learner progress should handle that state separately.
- New content is a curriculum draft and should receive a final native-speaker review, especially for regional usage and the English glosses.
