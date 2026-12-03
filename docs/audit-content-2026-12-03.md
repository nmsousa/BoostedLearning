# Content and content-UX audit — Boostionary

**Date:** 2026-12-03
**Scope:** all authored learning content and the learner-facing surfaces that render it (Explore+ lessons, Tree curriculum, placement test, grammar hub, Dutch A1 content, and every exercise that consumes this content).
**Mode:** read-only. No application source, lesson source, generated export, or database was modified. The only file created by this audit is this report.

This audit is an enumeration, not a sample. Every lesson object in **lessons-pre-a1.ts**, **lessons-a1.ts**, **lessons-a2.ts**, **lessons-b1.ts**, **lessons-b2.ts**, every Tree tier in **tree-curriculum.ts**, every placement item in **placement-bank.ts**, every grammar point in **grammar.ts**, and every Dutch item in **dutch-a1-content.ts** was parsed and inspected. The language review was done manually against standard French (and Dutch) usage, with the English gloss checked for accuracy and naturalness.

Severity key:

- **P0** — wrong language or fact that is actively taught and scored; or a scored answer that marks a valid answer wrong.
- **P1** — a confirmed error or a defect that blocks or seriously misleads a learner in a normal flow.
- **P2** — confirmed minor error, inconsistency, or wording defect that does not change what is taught.
- **Style** — subjective preference, explicitly not an error.

---

## 1. Coverage

### 1.1 Explore+ authored lessons

| Band | File | Lessons | Words | Sentences | Sentences with alt | Grammar points | Sentence prompts with parenthetical notes | Word glosses with parenthetical notes |
|---|---|---|---:|---:|---:|---:|---:|---:|
| Pre-A1 | src/app/maps/explore-plus/lessons/lessons-pre-a1.ts | 4 | 74 | 120 | 0 | 12 | 12 | 9 |
| A1 | src/app/maps/explore-plus/lessons/lessons-a1.ts | 12 | 230 | 353 | 1 | 39 | 27 | 37 |
| A2 | src/app/maps/explore-plus/lessons/lessons-a2.ts | 12 | 144 | 240 | 14 | 0 | 42 | 5 |
| B1 | src/app/maps/explore-plus/lessons/lessons-b1.ts | 10 | 120 | 206 | 8 | 0 | 13 | 8 |
| B2 | src/app/maps/explore-plus/lessons/lessons-b2.ts | 10 | 129 | 204 | 8 | 0 | 12 | 20 |
| **Total** | | **48** | **697** | **1,123** | **31** | **51** | **106** | **79** |

Of the 79 word glosses with parentheses, 63 carry person, register, or gender notes ((tu), (vous), (formal), (informal), (masculine), (feminine), (m.), (f.)). The remaining 16 carry usage shorthand such as (subject), (object), (with de-verbs), (weather), (a law).

Structural validation of the lesson set (minimum word/sentence counts, unique sentence keys, three distinct distractors, valid lesson ids and order) returns **0 issues**. These validators check structure only, not language correctness.

### 1.2 Other content sources

| Source | Content | Enumeration result |
|---|---|---|
| src/app/maps/tree/tree-curriculum.ts | Core tiers | 17 tiers, 201 words. Tiers 15–17 are placeholders (**authored: false**) and are correctly excluded from play. |
| src/app/maps/tree/tree-curriculum.ts | Themes | 11 themes × 3 tiers = 331 words, all authored. |
| src/app/maps/explore-plus/lessons/grammar.ts | Grammar reference | 51 points: Pre-A1 12, A1 39, **A2/B1/B2 0**. |
| src/app/maps/explore-plus/lessons/placement-bank.ts | Placement | 84 items (28 global + 8 per band Pre-A1…C2). |
| src/content/data/dutch-a1-content.ts | Dutch A1 | 3 modules, 6 lessons, 19 learning items. Items per lesson: 4 / 2 / 10 / **0** / 3 / **0**. |

### 1.3 Pages checked visually (dev server on port 4400)

| Page | URL | What was checked |
|---|---|---|
| Explore+ lesson list | /practice/explore-plus | Per-band cards, continuous A1 numbering 1–16, pre-A1 folded into A1, locked/gated CTAs, badges |
| Lesson detail | /practice/tier/pa1-01/1?origin=explore-plus | Goal, mode list, word-sheet entry points |
| Word sheet (Pre-A1) | same, “Words in this lesson” | 16 rows, Informal/Formal badges render |
| Lesson detail + word sheet (A1) | /practice/tier/a1-04/1?origin=explore-plus | Adjective rows, missing gender metadata |
| Word sheet (B2) | /practice/tier/b2-06/1?origin=explore-plus | Relative-pronoun rows, raw authoring notes |
| Grammar hub | /grammar | Rule count, section headers, jump navigation, lesson labels |

The browser console showed only the IonicModule deprecation warnings; no application errors. Quiz, Match, Write, Blanks, and Flashcards were **not** visually inspected because games are gated behind Learn for a fresh profile; their rendering of these fields was verified in source instead (references below).

---

## 2. Findings

### P0 — confirmed blocking content errors

#### P0-1. “midi et demie” is wrong French, and it is the tested answer

- **Location:** src/app/maps/explore-plus/lessons/lessons-a1.ts:512 (lesson **a1-08**), and the same string in **grammarExamples** at lessons-a1.ts:478.
- **Current:** French: “Il est midi et demie.” — English: “It is half past twelve.”
- **Proposed:** “Il est midi et demi.”
- **Why:** **Midi** and **minuit** are masculine; **demie** agrees only with the feminine **heure** (“une heure et demie”). The wrong form is not only displayed; “demie” is the blank key and the correct option in Blanks, so the app scores the error as the right answer.
- **Related rule fix:** grammar.ts:200–202 and lessons-a1.ts:477 explain only that **heure** is feminine. Add the exception explicitly: “Demie agrees with the feminine **heure**. With **midi** and **minuit**, use **demi**: midi et demi, minuit et demi.”

#### P0-2. “Un mois a trente jours” is factually false

- **Location:** src/app/maps/explore-plus/lessons/lessons-a1.ts:527 (lesson **a1-08**).
- **Current:** “Un mois a trente jours.” — “A month has thirty days.”
- **Proposed:** “Un mois compte en moyenne trente jours.” — “A month has thirty days on average.” (Or replace the item with “Certains mois ont trente et un jours.”)
- **Why:** Seven months have 31 days, February has 28 or 29, and only four have 30. As written, the sentence teaches a false fact and the item’s blank (“mois”) depends on that false statement. The alternatives (semaine / année / heure) are otherwise fine.

#### P0-3. Two different French sentences share the identical Write prompt “A coffee, please.”

- **Location:** src/app/maps/explore-plus/lessons/lessons-pre-a1.ts:62 and :74 (lesson **pa1-01**).
- **Current:**
  - :62 — “Un café, s’il vous plaît.” — “A coffee, please.”
  - :74 — “Un café, s’il te plaît.” — “A coffee, please.”
- **Problem:** Neither sentence has an **alt** or a disambiguating note. Write draws a random sentence and accepts only the exact register. The learner sees the same English prompt twice and is marked wrong 50% of the time with no cue.
- **Proposed (content-only mitigation):** Add the opposite register to **alt** on both items, so either correct French sentence is accepted:
  - :62 alt: [‘Un café, s’il te plaît.’]
  - :74 alt: [‘Un café, s’il vous plaît.’]
- **Recommended product fix:** Register is metadata, not prose. Show a **tu/vous** badge on the Write prompt (derived from the French sentence, or added as sentence metadata) so the prompt is distinguishable without parenthetical notes.

#### P0-4. Blanks marks a female learner’s correct answer wrong (occupé / occupée)

- **Location:** src/app/maps/explore-plus/lessons/lessons-a2.ts:89 (lesson **a2-02**).
- **Current:** “Désolé, je suis occupé ce soir.” — “Sorry, I’m busy tonight.” — key **occupé**, wrong [‘occupée’, ‘occupés’, ‘libre’], alt [‘Désolée, je suis occupée ce soir.’]
- **Problem:** Blanks shows the English prompt and offers **occupé** and **occupée** as options. It marks exactly one correct by string equality (blanks.page.ts:256 and :334). A female learner who selects **occupée** is marked wrong, even though the item’s own **alt** declares that sentence valid. The English prompt contains no gender cue.
- **Proposed:** Remove agreement variants that **alt** legitimises from the distractor set, or make Blanks compare the completed sentence against **accepted** instead of the single key. Minimal content fix: wrong → [‘occuper’, ‘occupons’, ‘libre’].

#### P0-5. Same defect with “allé / allée”, and the feminine form is impossible for a male learner

- **Location:** src/app/maps/explore-plus/lessons/lessons-a2.ts:176 (lesson **a2-04**).
- **Current:** “Je suis allée au marché ce matin.” — “I went to the market this morning.” — key **allée**, wrong [‘allé’, ‘aller’, ‘allés’], alt [‘Je suis allé au marché ce matin.’]
- **Problem:** Both **allé** and **allée** are offered; one is marked wrong, although **alt** says it is correct. Conversely, in **b1-07** (lessons-b1.ts:307) the sentence is “Je suis très motivée par ce projet.”, the key is **motivée**, and no masculine option is offered, so a male learner has no correct option.
- **Proposed:** Same rule as P0-4: never use a form that **alt** accepts as a distractor, and accept **alt** in Blanks. For b1-07, add **motivé** and accept it.

---

### P1 — confirmed significant errors and defects

#### P1-1. Authoring notes leak into learner-facing English (systemic)

- **Locations:** 106 sentence prompts across all five lesson files; 79 word glosses (63 of them person/register/gender notes). Per band: Pre-A1 12 sentences / 9 glosses, A1 27 / 37, A2 42 / 5, B1 13 / 8, B2 12 / 20.
- **Examples:**
  - lessons-a1.ts:55 — “Do you speak Spanish? (tu)”
  - lessons-pre-a1.ts:272 — “How old are you? (vous)”
  - lessons-a1.ts:48 — “I am Portuguese. (masculine)”
  - lessons-b1.ts:108 — “you should (tu)”
  - lessons-b1.ts:118 — “if I were you (tu)”
  - lessons-b2.ts:387 — “please (formal instruction)”
  - lessons-b2.ts:243–254 — “which (masculine singular)”, “to which (feminine plural)”, “of which (masculine singular)”, and the rest of the lequel series
- **Where it surfaces:** Learn (**card.en**, learn.page.html:38), Flashcards back, Quiz options, Match pairs, Write prompts (study.page.ts:634–639 via lessonWriteItems), and the lesson **grammar** sheet. Blanks (stripGlossNotes), the tier word sheet, and the grammar hub strip the same notes, so the same word is displayed inconsistently across modes.
- **Extra defect:** On Learn, the note is rendered in the prose **and** converted into a badge. learn.page.ts:148 derives the register badge from **registerOf(meta.en)**, i.e. from the “(informal)” text, so the learner sees “you go (informal)” plus an “Informal” badge.
- **Proposed:** Move person/register/gender into explicit metadata (as badges) and strip every parenthetical from English at the deck boundary, not only in Blanks. Rewrite the affected English strings naturally: “you should”, “if I were you”, “please”, “which (masculine singular)” → “which” + a masculine/singular badge or a clearer gloss such as “which (m. sg.)” in a metadata slot. This is mandated by AGENTS.md: learner-facing prose must not carry parenthetical authoring notes.

#### P1-2. The lesson word sheet drops the note and has no gender badge for adjectives

- **Locations:** src/app/maps/tier-detail/tier-detail.page.ts:118–127 (**sheetWords** drops **note**) and src/app/maps/tier-detail/lesson-sheet.component.ts:46–67 (renders only fr, stripped en, gender/register badges).
- **Current visual result:**
  - **a1-04:** eight rows read “grand / tall / big”, “grande / tall / big”, “petit / small / short”, “petite / small / short”, “vieux / old”, “vieil / old”, “vieille / old”, “beau / handsome / beautiful”, “belle / beautiful” — no gender or agreement cue. (The word **note** exists in the source but is dropped.)
  - **b2-06:** four rows read “lequel / which”, “laquelle / which”, “lesquels / which”, “lesquelles / which”; another four read “to which”; another four “of which”. Twelve rows are indistinguishable. “ce qui / what (subject)”, “ce que / what (object)”, “ce dont / what (with de-verbs)” still show raw authoring parentheticals because they are not register/gender keywords.
- **Why:** **genderOf** derives gender from the article, so adjectives and pronouns get no badge; the only disambiguating information (the note and the French form) is either dropped or hidden in the French column.
- **Proposed:** Render **note** in the sheet; derive adjective gender/agreement from the pair (grand/grande, beau/belle) and show an m/f badge; for pronoun tables, show the case/agreement as a badge, not as English parentheses.

#### P1-3. The grammar hub has no A2, B1, or B2 content, despite claiming “All the grammar in one place”

- **Locations:** src/app/maps/explore-plus/lessons/grammar.ts (51 points, all band pre-a1 or a1); every A2/B1/B2 lesson has **grammarPoints: []** (32 lessons).
- **Current:** The hub header says “51 rules · rules from the Explore+ path” and the page describes itself as “All the grammar in one place”. For the 32 lessons above A1, the hub offers nothing, and the only grammar available is the lesson’s own **grammarExplanation** in the “Grammar tip” sheet.
- **Proposed:** Author at least one **grammarPoints** entry per A2/B1/B2 lesson (the existing explanations are already written and can be split), or relabel the hub honestly (“A1 grammar reference”) and link A2+ learners to the lesson tip.

#### P1-4. The grammar hub shows two identical “A1” sections, duplicate navigation buttons, and lesson numbers that contradict Explore+

- **Locations:** src/app/grammar/grammar-index.ts:43–69 and grammar.page.html (section loop/nav), driven by lesson-types.ts **BANDS**, where **pre-a1** and **a1** both have **cefr: ‘A1’** and **nameKey: ‘xp.band.a1’**.
- **Current:** Two “A1” jump buttons, two “A1 / Beginner” headings (12 and 39 rules), and labels such as “A1 · Lesson 1 — Hello and goodbye” (pre-A1) next to “A1 · Lesson 1 — Where are you from?” (A1). In Explore+ the latter is **Lesson 5 of 16**.
- **Why:** **buildGrammarSections** emits one section per **BANDS** entry (so two A1s) and computes the number as ((level − 1) % 40) + 1 (grammar-index.ts:49), i.e. per band, not per the displayed path.
- **Proposed:** Key sections by band id, label them “Pre-A1” and “A1”, and show the same continuous number the Explore+ list uses (or omit the number and use the lesson title only).

#### P1-5. Ambiguous distractors in a1-04: sympa / gentil / gentille are synonyms

- **Locations:** lessons-a1.ts:272, :275, :278 (lesson **a1-04**).
- **Current:**
  - :272 “Mon oncle est gentil.” wrong [‘gentille’, ‘grande’, ‘sympa’] — **sympa** is a valid synonym; “Mon oncle est sympa.” is correct French and matches “kind”.
  - :275 “Mes amis sont très sympas.” wrong [‘sympa’, ‘gentils’, ‘jeunes’] — **gentils** is a valid synonym; “Mes amis sont très gentils.” is correct.
  - :278 “Elle est sympa.” wrong [‘gentille’, …] — **gentille** is a valid synonym for a female subject.
- **Proposed:** Replace the synonym distractors with clearly different adjectives, e.g. **méchant**, **timide**, **sérieux**, **ennuyeux**; keep only one member of the sympa/gentil family in a question.

#### P1-6. “proche” is a valid answer offered as a wrong option

- **Location:** lessons-a2.ts:356 (lesson **a2-08**).
- **Current:** “Le bureau est près de la gare.” wrong [‘prêt’, ‘prêts’, ‘proche’].
- **Why:** “Le bureau est proche de la gare.” is correct French with the same meaning.
- **Proposed:** Remove **proche**; use **loin** or **devant**.

#### P1-7. “fière” is valid for a female speaker but is scored wrong

- **Location:** lessons-b1.ts:221 (lesson **b1-05**).
- **Current:** “C’est un ami dont je suis très fier.” wrong [‘fière’, ‘fierté’, ‘fiers’].
- **Why:** The speaker’s gender is unspecified; “très fière” is correct for a female speaker.
- **Proposed:** Remove **fière**; use **fierté** and **fiers** only, or add an alt and accept it.

#### P1-8. “C’était un bon temps” is an unnatural calque

- **Location:** lessons-a2.ts:413 (lesson **a2-10**, grammarExamples).
- **Current:** “C’était un bon temps.” — “It was a good time.”
- **Why:** **un bon temps** is not idiomatic for a period of one’s life; it suggests weather or a good tempo. The natural expressions are “C’était le bon temps.” (the good old days) or “On a passé un bon moment.”
- **Proposed:** “C’était le bon temps.” — “Those were the good old days.” (or “On a passé un bon moment.” — “We had a good time.”)

#### P1-9. A past hypothesis uses the imparfait where the lesson’s own rule requires the plus-que-parfait

- **Location:** lessons-b2.ts:182 (lesson **b2-04**).
- **Current:** “Nous serions arrivés à temps si le train n’était pas en retard.” — “We would have arrived on time if the train had not been late.”
- **Why:** The si-clause describes a past cause preceding the past result; standard French requires **si + plus-que-parfait**: “si le train n’avait pas été en retard”. The lesson’s grammar line (lessons-b2.ts:150) states exactly that rule, so the example contradicts the explanation. (The nearby line 175 is correct: “était parti” is plus-que-parfait.)
- **Proposed:** “Nous serions arrivés à temps si le train n’avait pas été en retard.”

#### P1-10. “Le sandwich est avec du fromage” is not French

- **Location:** lessons-a1.ts:212 (lesson **a1-03**).
- **Current:** “Le sandwich est avec du fromage.” — “The sandwich has cheese.”
- **Why:** **être avec** is an English calque for containing an ingredient. French uses **au / à la / aux**: “Le sandwich est au fromage.”
- **Proposed:** “Le sandwich est au fromage.” (If the drill needs **fromage** as the blank, “Le sandwich est au fromage.” still works; otherwise use “Il y a du fromage dans le sandwich.”)

#### P1-11. Two Dutch A1 lessons contain no learning items, and a third is mislabelled

- **Locations:** src/content/data/dutch-a1-content.ts:126 (**les-dutch-004**, “Numbers 11-20”) and :145 (**les-dutch-006**, “Extended Family”); **les-dutch-002** “Introductions” at :107 contains only **zijn** and **hebben** (lines 562, 637).
- **Current:** 004 and 006 have zero items and zero exercises; 002 has two grammar items but no introduction vocabulary (“hoe heet je”, “ik heet”, “aangenaam”).
- **Why:** The course lists six lessons; two open empty, and one does not teach its stated topic.
- **Proposed:** Author the missing items (11–20, extended family) or hide the lessons until authored; move the introductions vocabulary into 002 and the **zijn/hebben** conjugation into a grammar-focused lesson.

#### P1-12. Dutch answer keys accept English spellings, misspellings, and digits in spelling tasks

- **Locations:** dutch-a1-content.ts:186 (**hallo** acceptedAnswers [‘hallo’, ‘hello’]), :288 (**tot ziens** acceptedAnswers [‘tot ziens’, ‘totziens’]), :725 (numbers acceptedAnswers [word, String(num)]).
- **Current:** A Dutch spelling exercise accepts the English “hello”; accepts the misspelling “totziens”; and accepts “7” when the objective is “Spell the Dutch number seven” (:754).
- **Why:** These keys defeat the purpose of a spelling/production exercise and teach wrong forms.
- **Proposed:** Accept only Dutch target forms (“hallo”; “tot ziens”; “zeven”); accept digits only in a separate meaning-recognition item.

#### P1-13. Placement item p.b1.05 has a correct option that does not match the audio

- **Location:** src/app/maps/explore-plus/lessons/placement-bank.ts:820–832.
- **Current:** Audio: “Ma connexion a coupé…” (“my connection dropped”). Correct option index 1: “A delayed connection”. Explanation: “The speaker explains that the video connection failed.”
- **Why:** The audio says the connection cut out, not that it was delayed; the explanation contradicts the option wording. The other options are clearly wrong, so the item is still answerable, but the key is inaccurate.
- **Proposed:** Change option 1 to “A dropped connection” (or “A connection failure”) and keep the same answer index.

---

### P2 — confirmed minor errors and inconsistencies

| # | Location | Current | Proposed | Why |
|---|---|---|---|---|
| P2-1 | lessons-a1.ts:767 (a1-12) | “Il y a de la pluie.” | “Il pleut.” | **Il y a de la pluie** is a calque; French uses the verb. |
| P2-2 | lessons-a1.ts:515 (a1-08) | “Une année a douze mois.” | “Une année compte douze mois.” | Grammatical but stilted; **compter** is the natural verb for a total. |
| P2-3 | lessons-a2.ts:261 (a2-06) | “My back has hurt since yesterday.” | “My back has been hurting since yesterday.” | English requires the progressive with **since**. |
| P2-4 | lessons-a2.ts:265 (a2-06) | “Take a medicine after the meal.” | “Take some medicine after the meal.” | **Medicine** is uncountable in this sense. |
| P2-5 | lessons-a2.ts:323–325 vs :342 (a2-08) | Rule teaches “elle est professeure”; model sentence uses “Elle est professeur depuis deux ans.” | Use “professeure” in the model, or state that both are accepted | The explanation and the model disagree on the feminine form. |
| P2-6 | lessons-b1.ts:311 (b1-07) | “Je parle couramment…” wrong includes **parfaitement** | Replace with **lentement**, **difficilement**, or **rarement** | “Je parle parfaitement anglais” is a plausible true sentence; **parfaitement** is a weak distractor for “fluently”. |
| P2-7 | lessons-b1.ts:345 (b1-08) vs lessons-a1.ts:611, :632, :634 | “la salle de bain” vs “la salle de bains” | Standardise on “la salle de bains” | The standard spelling has a plural **bains**; the app currently teaches both. |
| P2-8 | grammar.ts:201 | “The word heure is feminine, which explains demie.” | Add the **midi/minuit** exception | Omits the exception that causes the P0-1 error. |
| P2-9 | src/services/i18n/i18n-service.ts:2159 (grammar.sub) | “51 rules · rules from the Explore+ path” | “51 rules · from the Explore+ path” (or change **grammar.points** to “grammar points”) | “rules” is repeated. |
| P2-10 | placement-bank.ts:1123 (p.c2.01) | French explanation: “Après « il eût été préférable que », on emploie le subjonctif…” | English, matching every other item | The test UI and all other explanations are English; this one switches language without warning. |
| P2-11 | placement-bank.ts:138 (g.a2.01) | “Paul and the speaker form a masculine/mixed nous” | “Paul and the speaker make a masculine/mixed ‘we’” | Awkward English in an explanation. |
| P2-12 | lessons-b2.ts:243–254 (b2-06) | Word glosses “which (masculine singular)”, “to which (feminine plural)”, … | “which” + gender/number badge | These are the most visible instance of P1-1 and P1-2; at B2 the learner meets twelve indistinguishable glosses. |

---

### Style suggestions (subjective — not errors)

- **a1-07, lessons-a1.ts:420 and :445:** “Pourquoi tu es belge ?” uses informal word order inside a lesson that otherwise teaches **est-ce que** and inversion. It is correct spoken French; consider “Pourquoi est-ce que tu es belge ?” or an explicit “informal” badge.
- **a1-01, lessons-a1.ts:60:** “belges” is a valid sentence (“Nous sommes belges.”) but the English gloss (“We are Spanish.”) disambiguates it. Acceptable in Blanks; do not reuse it in a mode without the gloss.
- **B2-08, lessons-b2.ts:373:** “scroller” is an informal anglicism. Defensible at B2 for digital life, but it is not in the word list, so learners meet it only inside one sentence; consider a note or **faire défiler**.
- **grammar.ts:127:** the adjective-agreement examples deliberately put **grand** and **vieux** after the noun (“un garçon grand”, “un homme vieux”). The agreement is correct, but the order is marked; “un grand garçon” / “un vieil homme” would model natural French better.
- **Explore+ folding:** Pre-A1 and A1 are displayed as one continuous “A1” path (Lessons 1–16). This is a deliberate product decision and works on the list, but it is the root of the grammar-hub duplication (P1-4). Any surface that groups by **cefr** must not assume band identity.
- **Templated lesson shape:** every A2 lesson has exactly 12 words and 20 sentences, and most B1/B2 lessons have 12/20. This is not an error, but it makes the upper bands feel mechanically filled; varying word count and sentence count would improve CEFR texture.

---

## 3. Cross-cutting recommendations

1. **Sanitise at one boundary.** Put the parenthetical stripping in **lessonDeckGroups** / **bestTranslation** (and in the lesson/grammar sheet), not in three consumers. Then add explicit **register**, **gender**, and **note** metadata to the lesson schema and render badges. This fixes P1-1 and P1-2 together and removes the current mode-by-mode inconsistency.
2. **One answer-validation rule for Blanks.** Compare the completed sentence against **accepted** (fr + alt), not the single key token. Until that exists, never put a form that **alt** accepts into **wrong**.
3. **Authoring lint for the content files.** Add checks that fail on: parenthetical notes in **en**, duplicate English prompts within a lesson, sentence **en** duplicates with different **fr** and no alt, and distractor strings that normalise to the same meaning as the key (reuse **sameMeaning**). This would have caught P0-3, P1-1, P1-5, P1-6, and P1-7 automatically.
4. **Fact-check numeric and encyclopaedic sentences.** “Un mois a trente jours” (P0-2) and “midi et demie” (P0-1) are both cases where the grammar is fine and the fact is not. A short review checklist for time, dates, and counts would help.
5. **Fix the band identity in the grammar data model.** Use **band.id** for sections and **band.cefr** only for display; give Pre-A1 its own label. This also makes the lesson numbering consistent with Explore+.
6. **Finish or hide Dutch lessons 004 and 006,** and audit Dutch accepted answers for target-language-only policy. The Dutch course currently has 19 items for six lessons; two lessons cannot be played.
7. **Keep English and French typography consistent.** The lesson content uses narrow spaces before **? ! : ;**; the grammar examples and a few placement explanations do not. Normalise at the content level.
8. **Add a “content shown in each mode” test.** A small table-driven test that asserts, for one lesson, the exact strings Quiz, Match, Write, Learn, Blanks, and the word sheet display would lock in the sanitisation and badge behaviour.

---

## 4. Appendix — per-lesson counts

Columns: lesson id | words | sentences | sentence prompts with parenthetical notes | word glosses with parenthetical notes | grammar points.

| Lesson | Words | Sentences | Note-bearing EN sentences | Note-bearing EN glosses | Grammar points |
|---|---:|---:|---:|---:|---:|
| pa1-01 | 16 | 30 | 0 | 2 | 2 |
| pa1-02 | 15 | 30 | 5 | 5 | 3 |
| pa1-03 | 16 | 29 | 0 | 1 | 4 |
| pa1-04 | 27 | 31 | 7 | 1 | 3 |
| a1-01 | 22 | 29 | 6 | 10 | 4 |
| a1-02 | 20 | 46 | 0 | 3 | 2 |
| a1-03 | 19 | 29 | 2 | 1 | 3 |
| a1-04 | 16 | 29 | 0 | 11 | 3 |
| a1-05 | 18 | 28 | 8 | 2 | 3 |
| a1-06 | 22 | 29 | 1 | 2 | 4 |
| a1-07 | 15 | 28 | 7 | 4 | 3 |
| a1-08 | 21 | 28 | 0 | 0 | 4 |
| a1-09 | 18 | 27 | 0 | 0 | 4 |
| a1-10 | 19 | 26 | 0 | 0 | 2 |
| a1-11 | 20 | 29 | 3 | 2 | 3 |
| a1-12 | 20 | 25 | 0 | 2 | 4 |
| a2-01 | 12 | 20 | 4 | 1 | 0 |
| a2-02 | 12 | 20 | 3 | 1 | 0 |
| a2-03 | 12 | 20 | 3 | 0 | 0 |
| a2-04 | 12 | 20 | 3 | 0 | 0 |
| a2-05 | 12 | 20 | 4 | 0 | 0 |
| a2-06 | 12 | 20 | 4 | 0 | 0 |
| a2-07 | 12 | 20 | 1 | 0 | 0 |
| a2-08 | 12 | 20 | 2 | 0 | 0 |
| a2-09 | 12 | 20 | 3 | 0 | 0 |
| a2-10 | 12 | 20 | 0 | 0 | 0 |
| a2-11 | 12 | 20 | 9 | 1 | 0 |
| a2-12 | 12 | 20 | 6 | 2 | 0 |
| b1-01 | 12 | 21 | 1 | 1 | 0 |
| b1-02 | 12 | 21 | 1 | 0 | 0 |
| b1-03 | 12 | 21 | 4 | 4 | 0 |
| b1-04 | 12 | 21 | 4 | 0 | 0 |
| b1-05 | 12 | 20 | 0 | 2 | 0 |
| b1-06 | 12 | 20 | 0 | 0 | 0 |
| b1-07 | 12 | 21 | 1 | 0 | 0 |
| b1-08 | 12 | 20 | 0 | 0 | 0 |
| b1-09 | 12 | 21 | 1 | 0 | 0 |
| b1-10 | 12 | 20 | 1 | 1 | 0 |
| b2-01 | 12 | 21 | 1 | 0 | 0 |
| b2-02 | 12 | 21 | 2 | 2 | 0 |
| b2-03 | 13 | 20 | 4 | 1 | 0 |
| b2-04 | 12 | 20 | 2 | 0 | 0 |
| b2-05 | 12 | 21 | 0 | 1 | 0 |
| b2-06 | 20 | 21 | 1 | 15 | 0 |
| b2-07 | 12 | 20 | 0 | 0 | 0 |
| b2-08 | 12 | 20 | 2 | 0 | 0 |
| b2-09 | 12 | 20 | 0 | 1 | 0 |
| b2-10 | 12 | 20 | 0 | 0 | 0 |

---

## 5. Limitations and what was not changed

- No application source, lesson file, generated export, or database record was modified. This report is the only created file. Pre-existing modified SCSS files in the working tree were left untouched.
- Language review is a careful manual teacher review, not a formal corpus check. The French and Dutch findings above are the confirmed ones; the style section is explicitly subjective.
- The placement bank’s audio files were not listened to; listening items were reviewed from their transcripts, option sets, and explanations. The one mismatch found (P1-13) is visible in the transcript.
- Quiz, Match, Write, Blanks, and Flashcards were not visually exercised because they are locked behind Learn on a fresh profile. Their use of **en** / **bestTranslation** / **alt** is verified by source at the cited lines.
- Structural validators pass; they do not detect any of the language, ambiguity, or metadata findings above.
