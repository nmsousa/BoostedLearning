/**
 * Blanks Page - fill-in-the-blank multiple choice (French + Dutch).
 *
 * Shows a generated sentence with ONE word replaced by a blank, and four
 * options; the user taps the word that fits. Sentences come from the
 * phrase-builder core (the same generator the Builder uses), so no hand-authored
 * sentence list is needed. Scored like Quiz: first-try accuracy into stars under
 * the 'blanks' mode (or 'explore-blanks' as a Journey node).
 *
 * Supported languages: the phrase-builder has closed-class vocabulary for
 * French and Dutch. For any other language it yields no phrases, so the mode is
 * hidden on Home and the Journey node auto-passes.
 *
 * @module app/exercises/blanks
 */

import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef, ChangeDetectionStrategy, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { VocabularyService, VocabularyCard, VocabularyDeck, PracticeMode } from '../../services/vocabulary.service';
import { AudioService } from '../../services/audio.service';
import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { SettingsService } from '../../services/settings.service';
import { I18nAngularService } from '../../services/i18n.service';
import { ArcadeService, parseArcadeVariant } from '../../services/arcade.service';
import { AddWordService } from '../../services/add-word.service';
import { ExerciseSessionBase } from '../exercise-session.base';
import { journeyBackUrl } from '../../maps/journey/journey-back';
import { readLessonRoute } from '../../maps/explore-plus/lesson-route';
import { stripGlossNotes } from '../../shared/gloss-text';
import { optionLabel } from '../../shared/option-case';
import { endMarkOf, joinSentence, wordsWithoutMark } from '../../shared/sentence-marks';
import { GameRulesService } from '../../services/game-rules.service';
import { accuracyRulesText, tooManyMistakes } from '../../shared/star-rules';
import { BAND_SLOTS, bandOf, lessonAtLevel, lessonPhrases, lessonWriteWords, sentenceTokens } from '../../maps/explore-plus/lessons/lessons';
import {
  buildTokens, buildTreeTokens, generatePhrases, type BuilderToken, type BuilderLang,
  type GeneratedPhrase, type WordCategory,
} from '../../../core/phrase-builder/phrase-builder';

type BlanksPhase = 'play' | 'complete';

/**
 * Practice style from ?style=: 'classic' (the level/Journey blanks), 'plus'
 * (Blanks+: CEFR-test style, pick the word), 'write' (Write+: type the word
 * for its English meaning) and 'typed' (Write++: type the missing word in the
 * sentence). The non-classic styles are practice-only (level 0, no progress).
 */
type BlanksStyle = 'classic' | 'plus' | 'write' | 'typed';

/** Normalise a typed answer for comparison (case and spacing). */
function normAnswer(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

interface BlankOption {
  label: string;
  correct: boolean;
  revealed: boolean;
  chosen: boolean;
}

/** One ready-to-play question: sentence parts + blank + options. */
interface BlankQuestion {
  /** Tokens before the blank, already joined with spaces. */
  before: string;
  /** Tokens after the blank, already joined with spaces. */
  after: string;
  /**
   * The closing mark of the sentence ("?", "!", "…", or ""), split off the
   * tokens so the sentence on screen keeps it. Without it a question reads as a
   * statement ("Salut, ça va" looks like a reply, not a question), and an
   * answer-like option (Oui / Non / Merci) looks acceptable.
   */
  endMark: string;
  /** The full sentence as words + closing mark (for the result + audio). */
  full: string;
  /** Every word of the sentence in order, including the blank's word. */
  tokens: string[];
  /** English gloss shown as a hint under the sentence. */
  gloss: string;
  /** The correct missing word. */
  answer: string;
  /** Every typed spelling accepted as correct (Write / Write++). */
  accepted: string[];
  options: BlankOption[];
  /** Result once the exercise was checked (feeds the progress slices). */
  correct?: boolean;
}

@Component({
  selector: 'app-blanks',
  templateUrl: './blanks.page.html',
  styleUrls: ['./blanks.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlanksPage extends ExerciseSessionBase implements OnInit, OnDestroy, ViewWillEnter, ViewWillLeave {
  private route = inject(ActivatedRoute);
  readonly arcade = inject(ArcadeService);
  private router = inject(Router);
  private navCtrl = inject(NavController);
  private vocabularyService = inject(VocabularyService);
  private audio = inject(AudioService);
  private feedbackSound = inject(FeedbackSoundService);
  private settings = inject(SettingsService);
  private cdr = inject(ChangeDetectorRef);
  private i18n = inject(I18nAngularService);
  private addWordService = inject(AddWordService);
  private rules = inject(GameRulesService);

  /** Admin mode: shows the star-rules button. */
  get adminMode(): boolean { return this.settings.adminMode(); }
  /** ADMIN: how stars are earned in this round. */
  showRules(): void { void this.rules.showRules(accuracyRulesText('Blanks', this.questions.length)); }

  ngOnDestroy(): void { this.exitSession(); }
  /** How many times this view has been entered. A cold load (F5 on an exercise URL)
   *  bails out to the level page and leaves this instance cached underneath it,
   *  still on its loading spinner. Ionic REUSES that instance on the next visit
   *  without re-running ngOnInit, so it would sit on the spinner forever. */
  private enterCount = 0;

  ionViewWillEnter(): void {
    this.enterSession();
    // Re-entered while still loading = a stale instance left by an earlier bail-out:
    // run the setup again for the NEW route.
    if (++this.enterCount > 1 && this.isLoading) void this.ngOnInit();
  }
  ionViewWillLeave(): void { this.exitSession(); }

  /** True when there is unsaved progress worth confirming before leaving. */
  protected get hasProgress(): boolean {
    return this.phase === 'play' && this.currentIndex > 0;
  }

  /** Navigate away (shared by the X button, the confirm's End, finish). */
  protected leave(): void { this.leaving = true; this.navCtrl.navigateBack(this.backUrl); }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }

  /** Translation key of the mode being played (header fallback + report menu). */
  get modeNameKey(): string {
    if (this.style === 'plus') return 'mode.blanksPlusTag';
    if (this.style === 'write') return 'mode.writePlusTag';
    if (this.style === 'typed') return 'mode.writePlusPlusTag';
    return 'mode.titleBlanks';
  }

  /** Completion headline for the mode being played — never "Blanks" in Write+. */
  get completeKey(): string {
    if (this.style === 'plus') return 'mode.blanksPlusComplete';
    if (this.style === 'write') return 'mode.writePlusComplete';
    if (this.style === 'typed') return 'mode.writePlusPlusComplete';
    return 'mode.blanksComplete';
  }

  deck: VocabularyDeck | null = null;
  levelNumber = 0;
  /** Level whose content is shown; stays > 0 for practice styles, which use 0 for progress. */
  private contentLevel = 0;
  /** Practice style (see BlanksStyle). */
  style: BlanksStyle = 'classic';
  /** Blanks+: the option the user has tapped, before Check. */
  selected: BlankOption | null = null;
  /** Write / Write++: the text typed for the current question. */
  typedValue = '';
  /** Write+ answer input (focused on every new question so typing can start at once). */
  @ViewChild('wpInput') private wpInput?: ElementRef<HTMLInputElement>;
  /** Write++ answer slot (same auto-focus). */
  @ViewChild('wppInput') private wppInput?: ElementRef<HTMLInputElement>;
  /** Deck the session runs on (cached so a restart can rebuild it). */
  private deckId = '';
  /** Progress namespace: 'blanks' normally, 'explore-blanks' as a Journey node. */
  private mode: PracticeMode = 'blanks';
  private backUrl = '/practice';
  /** True for a Journey node: one pass, back to the map. */
  singlePass = false;

  private readonly OPTION_COUNT = 4;
  /** How many questions a session generates. */
  private readonly MAX_QUESTIONS = 8;

  questions: BlankQuestion[] = [];
  currentIndex = 0;
  /** Lesson/skill name shown in the toolbar. */
  levelTitle = '';
  /** CEFR level + lesson number shown in the exercise head badge, e.g. "A1 - Lesson 3". */
  levelBadge = '';

  phase: BlanksPhase = 'play';
  isLoading = true;
  correctCount = 0;
  mistakes = 0;
  earnedStars = 0;
  isNewBest = false;
  answered = false;
  /** The word the user picked for the current blank (fills the blank once
   *  chosen), and whether it was correct. Reset for each question. */
  chosenLabel = '';
  chosenCorrect = false;

  /**
   * Start this session again from the first question, with fresh questions and
   * a cleared score. Used by the stop-early sheet once more than half of the
   * answers were wrong: the learner gets the round back instead of being sent
   * away, and can still choose to leave with its secondary button.
   */
  async restart(): Promise<boolean> {
    this.stopping = false;
    this.questions = [];
    this.currentIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.earnedStars = 0;
    this.isNewBest = false;
    this.answered = false;
    this.selected = null;
    this.typedValue = '';
    this.chosenLabel = '';
    this.chosenCorrect = false;
    this.isLoading = true;
    this.phase = 'play';
    this.cdr.detectChanges();
    await this.loadSession();
    return false; // the dialog's handler keeps the round going: nothing to await
  }

  async ngOnInit(): Promise<void> {
    this.arcade.begin(parseArcadeVariant(this.route.snapshot.queryParamMap.get('variant')));
    await this.vocabularyService.initialize();

    if (!this.deckId) this.deckId = this.route.snapshot.paramMap.get('id') ?? '';
    await this.loadSession();
  }

  /** Read the route into this page's state and build the session's questions.
   *  Runs on entry and again on a restart (which reuses the same URL). */
  private async loadSession(): Promise<void> {
    const lesson = readLessonRoute(this.route);
    const levelParam = this.route.snapshot.queryParamMap.get('level');
    this.contentLevel = lesson?.level ?? (levelParam ? parseInt(levelParam, 10) : 0);
    this.levelNumber = this.contentLevel;
    const styleParam = this.route.snapshot.queryParamMap.get('style');
    if (styleParam === 'plus' || styleParam === 'write' || styleParam === 'typed') {
      this.style = styleParam;
      // Practice-only styles earn no progress/stars, but keep the content level
      // from the URL so the exercise still shows the lesson the user picked.
      this.levelNumber = 0;
    }
    if (lesson) {
      this.deckId = lesson.deckId;
      this.mode = lesson.mode;
      this.backUrl = lesson.backUrl;
      this.singlePass = true;
    } else if (this.route.snapshot.queryParamMap.get('mode') === 'explore-blanks') {
      this.mode = 'explore-blanks';
      this.backUrl = journeyBackUrl(this.route.snapshot.queryParamMap);
      this.singlePass = true;
    }

    this.stopping = false;
    const deckId = this.deckId;
    if (!deckId) { this.router.navigateByUrl(this.backUrl); return; }
    this.deck = this.vocabularyService.getDeck(deckId);
    if (!this.deck) { this.router.navigateByUrl(this.backUrl); return; }
    // Explore lessons: the lesson name is the page title, while the head badge
    // keeps the CEFR band and lesson number. Blanks+/Write+ are practice-only,
    // so levelNumber stays 0 even though the metadata still comes from ?level=.
    const exploreLesson = deckId.startsWith('lesson') && this.contentLevel > 0
      ? lessonAtLevel(this.contentLevel)
      : undefined;
    if (exploreLesson) {
      this.levelTitle = exploreLesson.title;
      this.levelBadge = `${bandOf(exploreLesson.band).cefr} - Lesson ${((this.contentLevel - 1) % BAND_SLOTS) + 1}`;
    }

    // TEMPORARY: admin test level — the phrase-builder can't make sentences
    // from "wifi"/"internet", so build 2 trivial one-word questions directly.
    // No persistence (completeSession is guarded by levelNumber > 0).
    if (this.vocabularyService.isTestLevel(this.contentLevel)) {
      this.levelTitle = 'Level 0 (test)';
      this.levelBadge = 'Level 0 (test)';
      this.questions = this.buildTestQuestions(deckId);
      this.phase = this.questions.length === 0 ? 'complete' : 'play';
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    if (this.levelNumber > 0) {
      const isUnlocked = await this.vocabularyService.isLevelUnlocked(deckId, this.mode, this.levelNumber);
      if (!isUnlocked) { this.router.navigateByUrl(this.backUrl); return; }
      if (!this.levelTitle) {
        this.levelTitle = this.vocabularyService.getLevelCards(deckId, this.levelNumber)[0]?.skill ?? '';
      }
    }

    this.questions = this.style === 'write'
      ? this.buildWriteQuestions(this.contentLevel)
      : this.buildQuestions(deckId, this.contentLevel);

    // No phrases could be generated (non-French deck, or too few words). As a
    // Journey node, auto-pass so the chapter isn't blocked; standalone shows a
    // friendly empty complete screen.
    if (this.questions.length === 0) {
      if (this.mode === 'explore-blanks' && this.levelNumber > 0) {
        await this.vocabularyService.saveRoundProgress(deckId, this.mode, this.levelNumber, 100);
        this.leaving = true;
        this.navCtrl.navigateBack(this.backUrl);
        return;
      }
      this.phase = 'complete';
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = false;
    this.cdr.detectChanges();
    this.focusAnswerInput();
  }

  /** Write+: lesson words as "type the word for this meaning" questions. */
  private buildWriteQuestions(level: number): BlankQuestion[] {
    return lessonWriteWords(level, this.MAX_QUESTIONS).map(w => ({
      before: '',
      after: '',
      endMark: '',
      full: w.fr,
      tokens: sentenceTokens(w.fr),
      gloss: stripGlossNotes(w.en),
      answer: w.fr,
      accepted: w.accepted,
      options: [],
    }));
  }

  /**
   * TEMPORARY: build the admin test-level questions. The phrase-builder can't
   * form sentences from arbitrary words, so each test word becomes a trivial
   * "pick the word" question (blank-only sentence) with 3 distractors drawn
   * from the deck's other translations.
   */
  private buildTestQuestions(deckId: string): BlankQuestion[] {
    const testCards = this.vocabularyService.getTestLevelCards(deckId);
    // Distractor pool: other words from the deck (clean, de-duplicated).
    const pool = Array.from(new Set(
      (this.deck?.cards ?? [])
        .map(c => c.text.trim())
        .filter(t => t && !testCards.some(tc => tc.text.toLowerCase() === t.toLowerCase()))
    ));

    return testCards.map(card => {
      const answer = card.text;
      const distractors = this.shuffle(pool).slice(0, this.OPTION_COUNT - 1);
      const labels = this.shuffle([answer, ...distractors]);
      return {
        before: '',
        after: '',
        endMark: '',
        full: answer,
        tokens: [answer],
        gloss: stripGlossNotes(card.translations[0] ?? answer),
        answer,
        accepted: [answer],
        options: labels.map(label => ({
          label,
          correct: label === answer,
          revealed: false,
          chosen: false,
        })),
      };
    });
  }

  /**
   * Which closed-class vocabulary the phrase-builder should use, from the
   * deck's language. Only 'fr' and 'nl' are supported; any other language
   * falls back to 'fr', whose word lists won't match, so no phrases are
   * generated (the mode stays hidden / the Journey node auto-passes).
   */
  private builderLang(): BuilderLang {
    return this.deck?.languageCode === 'nl' ? 'nl' : 'fr';
  }

  /**
   * Generate fill-in-the-blank questions for the deck level. Explore+ lesson
   * decks use their AUTHORED sentences; Explore's tree and ordinary vocabulary
   * decks keep the phrase-builder path they have always used.
   */
  private buildQuestions(deckId: string, level: number): BlankQuestion[] {
    const toSrc = (c: { text: string; translations: string[] }) => ({ text: c.text, translations: c.translations });
    const current = (level > 0
      ? this.vocabularyService.getLevelCards(deckId, level)
      : this.vocabularyService.getPracticeQueue(deckId, 20)).map(toSrc);
    const earlier: { text: string; translations: string[] }[] = [];
    for (let n = 1; n < level; n++) {
      for (const c of this.vocabularyService.getLevelCards(deckId, n)) earlier.push(toSrc(c));
    }

    const lang = this.builderLang();
    let tokens: BuilderToken[];
    let phrases: GeneratedPhrase[];
    if (this.vocabularyService.isLessonDeckId(deckId)) {
      // Explore+ lessons: the lesson's AUTHORED sentences (nothing generated).
      tokens = [];
      phrases = lessonPhrases(level, this.MAX_QUESTIONS * 2);
    } else if (this.vocabularyService.isCurriculumDeckId(deckId)) {
      // Explore: the v2 generator over this level + the levels in ?pool=.
      const poolParam = this.route.snapshot.queryParamMap.get('pool');
      const earlierLevels = poolParam
        ? [...new Set(poolParam.split(',').map(x => Number(x.trim())))].filter(n => Number.isInteger(n) && n > 0 && n !== level)
        : [];
      const pooled: { text: string; translations: string[] }[] = [];
      for (const n of earlierLevels) for (const c of this.vocabularyService.getLevelCards(deckId, n)) pooled.push(toSrc(c));
      tokens = buildTreeTokens(current, pooled);
      phrases = generatePhrases(tokens, this.MAX_QUESTIONS * 2, 'fr', { engine: 'v2', seed: 1 + Math.floor(Math.random() * 1e6) });
    } else {
      tokens = buildTokens(current, earlier, lang);
      phrases = generatePhrases(tokens, this.MAX_QUESTIONS * 2, lang);
    }
    phrases = phrases.filter(p => p.blankIndex !== undefined);

    const questions: BlankQuestion[] = [];
    const seen = new Set<string>();
    for (const p of phrases) {
      if (questions.length >= this.MAX_QUESTIONS) break;
      // One question per sentence: the same sentence must never come up twice
      // in a session (the generated pools can repeat it).
      const key = p.target.trim().toLowerCase();
      if (seen.has(key)) continue;
      const q = this.toQuestion(p, tokens);
      if (q) {
        seen.add(key);
        questions.push(q);
      }
    }
    return this.shuffle(questions);
  }

  /** Turn a generated phrase into a question with 4 options, or null. */
  private toQuestion(p: GeneratedPhrase, tokens: BuilderToken[]): BlankQuestion | null {
    const idx = p.blankIndex;
    if (idx === undefined || idx < 0 || idx >= p.tokens.length) return null;
    const answer = p.tokens[idx];
    // The sentence's closing mark belongs to the sentence, not to the last
    // word: split it off the end so the prompt shows "Salut, ça va ?" — a
    // statement without its "?" reads as a reply and invites Oui / Non.
    const beforeTokens = wordsWithoutMark(p.tokens.slice(0, idx));
    const afterTokens = wordsWithoutMark(p.tokens.slice(idx + 1));
    // The mark can ride on ANY word (a sentence whose blank is its last word, or
    // one that tokenises "va ?" as two), so scan the whole sentence for it.
    const endMark = endMarkOf(p.tokens);

    // The sentence as it reads, with the answer in the blank.
    const words = [...beforeTokens, answer, ...afterTokens];
    const full = joinSentence(words, endMark);
    const before = beforeTokens.join(' ');

    // Authored alternatives (e.g. the masculine form of the same sentence) that
    // differ from the key only at the blank also make their word correct.
    const alts = (p.accepted ?? []).map(a => sentenceTokens(a));
    const sameExceptBlank = (a: string[]) =>
      a.length === words.length &&
      a.every((t, i) => i === idx || t.toLowerCase() === words[i].toLowerCase());
    const correctWords = [answer];
    for (const a of alts) {
      if (!sameExceptBlank(a)) continue;
      if (!correctWords.some(w => w.toLowerCase() === a[idx].toLowerCase())) correctWords.push(a[idx]);
    }
    const isCorrectWord = (w: string) => correctWords.some(c => c.toLowerCase() === w.toLowerCase());

    // Authored (Explore+) and v2 phrases carry wrong options that can never form
    // another correct sentence; otherwise fall back to same-category words.
    const need = this.OPTION_COUNT - correctWords.length;
    const own = (p.distractors ?? []).filter(d => !isCorrectWord(d));
    // One option per word: "Un" and "un" must never both appear.
    const distinctOwn = [...new Map(own.map(d => [d.toLocaleLowerCase(), d])).values()];
    // A lesson may teach a CLOSED set (un/une/des): the authored options are
    // then the whole exercise, and padding it with a word the lesson has not
    // taught would be the very leak the content audit reports.
    const distractors = p.distractors !== undefined
      ? this.shuffle(distinctOwn).slice(0, need)
      : this.pickDistractors(tokens, answer, p.blankCategory, need).filter(d => !isCorrectWord(d));
    if (distractors.length < (p.distractors !== undefined ? 1 : need)) return null;

    const labels = this.shuffle([...correctWords, ...distractors]);
    // A blank that opens the sentence gives EVERY option the capital the slot
    // requires, so the answer is never the only capitalised one. Proper nouns
    // keep their own capital everywhere (see option-case.ts).
    const opensSentence = idx === 0;
    return {
      before,
      after: afterTokens.join(' '),
      endMark,
      full,
      tokens: words,
      gloss: stripGlossNotes(p.en),
      answer,
      accepted: correctWords,
      options: labels.map(label => ({
        label: optionLabel(label, opensSentence),
        correct: isCorrectWord(label),
        revealed: false,
        chosen: false,
      })),
    };
  }

  /**
   * Pick `n` distinct distractor words of the SAME category as the answer (so a
   * noun blank gets other nouns, etc.), falling back to any other word if the
   * category pool is too small.
   */
  private pickDistractors(tokens: BuilderToken[], answer: string, category: WordCategory | undefined, n: number): string[] {
    const answerLower = answer.toLowerCase();
    const sameCat = tokens
      .filter(t => t.category === category && t.text.toLowerCase() !== answerLower)
      .map(t => t.text);
    const others = tokens
      .filter(t => t.category !== category && t.text.toLowerCase() !== answerLower)
      .map(t => t.text);

    const unique = (arr: string[]) => [...new Set(arr)];
    const pool = [...this.shuffle(unique(sameCat)), ...this.shuffle(unique(others))];
    const out: string[] = [];
    for (const w of pool) {
      if (out.length >= n) break;
      if (w.toLowerCase() === answerLower) continue;
      if (out.some(o => o.toLowerCase() === w.toLowerCase())) continue;
      out.push(w);
    }
    return out;
  }

  get current(): BlankQuestion | null {
    return this.questions[this.currentIndex] ?? null;
  }

  /** Reserved width (ch) for the blank: the longest option, so filling the
   * blank never changes the sentence width or the number of lines. */
  get blankWidthCh(): number {
   const labels = (this.current?.options ?? []).map(o => o.label);
   const longest = labels.reduce((n, l) => Math.max(n, l.length), 0);
   return Math.max(longest, this.chosenLabel.length) + 2;
  }

  /** Reserved width (ch) of the dashed blank of the sentence, sized for the
   * longest option so writing the chosen word in never rewraps the sentence. */
  get gapWidthCh(): number {
    const labels = (this.current?.options ?? []).map(o => o.label);
    return labels.reduce((n, l) => Math.max(n, l.length), 0) + 2;
  }

  /** Write++: width of the inline input, so it has room for a typed word. */
  get typedWidthCh(): number {
    return Math.max(8, this.typedValue.length + 2);
  }

  get progress(): number {
    if (this.questions.length === 0) return 0;
    return (this.currentIndex / this.questions.length) * 100;
  }

  get total(): number {
    return this.questions.length;
  }

  /** One solid progress slice per exercise of the session (8 → 8 slices). */
  get slices(): number[] {
    return Array.from({ length: this.questions.length }, (_, i) => i);
  }

  /**
   * How many slices are filled: one per exercise already CHECKED. The bar fills
   * as you complete exercises (not before), so the first question starts with
   * an empty bar and the last answer is the one that completes it.
   */
  get filledSlices(): number {
    // A dismissed result stops counting in the same pass the sheet's button is
    // pressed: the new question opens with the last exercise's slice unfilled
    // again (it comes back the moment the question is checked), never with a
    // stale green/red slice.
    return this.currentIndex + (this.answered && !this.resultDismissed ? 1 : 0);
  }

  /** Per-slice result for the shared header progress bar. */
  get sliceResults(): ('correct' | 'wrong' | null)[] {
    return this.questions.map(q => q.correct === true ? 'correct' : q.correct === false ? 'wrong' : null);
  }

  /** Slice i is filled and GREEN: that exercise was answered correctly. */
  sliceRight(i: number): boolean {
    return i < this.filledSlices && this.questions[i]?.correct === true;
  }

  /** Slice i is filled and RED: that exercise was answered wrong. */
  sliceWrong(i: number): boolean {
    return i < this.filledSlices && this.questions[i]?.correct === false;
  }

  playFull(): void {
    const full = this.current?.full;
    if (full) void this.audio.playWord(full, undefined, this.settings.learningLanguage());
  }

  /**
   * Picking an option (classic Blanks): only the radio is marked. The word is
   * written into the dashed slot by Check, so the sentence shows the answer
   * with the result instead of before it. The pick can be changed until then.
   */
  pickClassic(option: BlankOption): void {
    if (this.answered) return;
    for (const o of this.current?.options ?? []) o.chosen = o === option;
    this.chosenLabel = option.label;
    this.chosenCorrect = option.correct;
    this.cdr.detectChanges();
  }

  /** Blanks+: the picked word also sits in the sentence until Check. */
  pickPlus(option: BlankOption): void {
    if (this.answered) return;
    for (const o of this.current?.options ?? []) o.chosen = o === option;
    this.selected = option;
    this.cdr.detectChanges();
  }

  /** The footer Check is live as soon as an option (or a typed word) is there. */
  get canCheck(): boolean {
    if (this.answered) return false;
    return this.style === 'write' || this.style === 'typed'
      ? !!this.typedValue.trim()
      : !!(this.selected ?? this.current?.options.find(o => o.chosen));
  }

  /** Footer button: reveal the result (the sheet shows it), then Next / Ok. */
  check(): void {
    if (!this.canCheck) return;
    if (this.style === 'write' || this.style === 'typed') { this.submitTyped(); return; }
    const picked = this.selected ?? this.current?.options.find(o => o.chosen);
    if (picked) this.choose(picked);
  }

  // ── Result sheet (bottom): Correct → green Next, Incorrect → red Ok ─────────
  get sheetResult(): 'correct' | 'wrong' | null {
    if (!this.answered || this.stopping) return null;
    return this.chosenCorrect ? 'correct' : 'wrong';
  }

  /**
   * True once the learner has pressed the sheet's button: the result has been
   * read, so the card drops its green/red state right away. The sheet emits its
   * action while the template still shows the old index, so waiting for
   * advance() to clear the state would flash a coloured slot/dashes for a frame
   * between the two change-detection passes.
   */
  resultDismissed = false;

  /** The sheet's answer line, shown only when wrong: the key word of the sentence. */
  get sheetAnswer(): string | null {
    const q = this.current;
    if (!q) return null;
    return q.options.find(o => o.correct)?.label ?? q.answer;
  }

  /**
   * Sentence shown around the underlined answer in the result sheet: the
   * answer is the option's own label (a sentence-initial blank capitalised
   * every option, so it matches what was on screen) and the closing mark is
   * printed the way this language writes it.
   */
  get sheetBefore(): string {
    return this.current?.before ?? '';
  }

  get sheetAfter(): string {
    const q = this.current;
    if (!q) return '';
    const mark = this.markSpaced ? ` ${q.endMark}` : q.endMark;
    return q.after + mark;
  }

  /** Languages that put a space before "?" and "!": French and Dutch do. */
  private get markSpaced(): boolean {
    const code = this.deck?.languageCode ?? this.settings.learningLanguage() ?? '';
    return code === 'fr' || code === 'nl';
  }

  /** The full sentence once checked (also what the Listen action reads). */
  get sheetSentence(): string | null {
    return this.current?.full ?? null;
  }

  /**
   * Report a problem with the exercise just answered, straight from the result
   * sheet (it replaces the header menu's report entry). The word, the mode and
   * the accepted answer travel with the report so it is actionable.
   */
  reportExercise(): void {
    void this.addWordService.reportProblem({
      languageCode: this.deck?.languageCode,
      modeName: this.t(this.modeNameKey),
      currentWord: this.current?.answer ?? null,
      correctAnswer: this.sheetAnswer,
      reportContext: 'exercise',
    });
  }

  /** Sheet button: Next (right) / Ok (wrong), or the stop-early sheet's Retry. */
  sheetAction(): void {
    if (!this.answered || this.stopping) return;
    // Retire the result in THIS pass, before advance() moves the card.
    this.resultDismissed = true;
    this.answered = false;
    this.chosenLabel = '';
    this.chosenCorrect = false;
    this.selected = null;
    this.typedValue = '';
    for (const o of this.current?.options ?? []) {
      o.chosen = false;
      o.revealed = false;
    }
    this.cdr.detectChanges();
    this.advance();
  }

  /** Write / Write++: check the typed text against the accepted spellings. */
  submitTyped(): void {
    const q = this.current;
    if (this.answered || !q || !this.typedValue.trim()) return;
    this.resultDismissed = false;
    const ok = q.accepted.some(a => normAnswer(a) === normAnswer(this.typedValue));
    this.answered = true;
    this.chosenLabel = this.typedValue.trim();
    this.chosenCorrect = ok;
    q.correct = ok;
    if (ok) {
      this.feedbackSound.playCorrect();
      this.correctCount++;
      this.arcade.correct();
    } else {
      this.feedbackSound.playWrong();
      this.mistakes++;
      this.arcade.wrong();
    }
    this.cdr.detectChanges();
  }

  choose(option: BlankOption): void {
    if (this.answered) return;
    this.answered = true;
    this.resultDismissed = false;
    option.chosen = true;
    const q = this.current;
    if (!q) return;
    for (const o of q.options) o.revealed = true;

    // Fill the blank with the chosen word so the full sentence is readable.
    this.chosenLabel = option.label;
    this.chosenCorrect = option.correct;
    q.correct = option.correct;

    if (option.correct) {
      this.feedbackSound.playCorrect();
      this.correctCount++;
      this.arcade.correct();
    } else {
      this.feedbackSound.playWrong();
      this.mistakes++;
      this.arcade.wrong();
    }

    this.cdr.detectChanges();

    // Explore / Explore+: more than half wrong stops with an encouraging message.
    if (!option.correct && this.singlePass && tooManyMistakes(this.mistakes, this.questions.length)) {
      this.stopping = true;
      this.cdr.detectChanges();
      setTimeout(() => void this.rules.stopEarly({
        onRetry: () => this.restart(),
        onLeave: () => { void this.finish(); },
      }), 1500);
    }
  }

  /** True while the stop-early sheet is coming: its buttons take over. */
  private stopping = false;

  /** Move to the next question (or finish) once the result has been shown. */
  private advance(): void {
    this.currentIndex++;
    this.answered = false;
    this.selected = null;
    this.typedValue = '';
    // Reset the pick right away, so a re-render can't resurrect the last answer.
    this.chosenLabel = '';
    this.chosenCorrect = false;
    for (const o of this.current?.options ?? []) {
      o.chosen = false;
      o.revealed = false;
    }
    if (this.currentIndex >= this.questions.length) {
      void this.completeSession();
    } else {
      this.cdr.detectChanges();
      this.focusAnswerInput();
    }
  }

  /** Focus the answer input of the current question (Write+ / Write++). */
  private focusAnswerInput(): void {
    if (this.style !== 'write' && this.style !== 'typed') return;
    // The input is created by *ngIf / *ngFor in this same change-detection pass.
    setTimeout(() => {
      const el = (this.style === 'write' ? this.wpInput : this.wppInput)?.nativeElement;
      el?.focus({ preventScroll: true });
    });
  }

  private async completeSession(): Promise<void> {
    const total = this.questions.length;
    const scorePercent = total > 0 ? Math.round((this.correctCount / total) * 100) : 0;

    if (this.levelNumber <= 0 || !this.deck) {
      this.phase = 'complete';
      this.earnedStars = this.vocabularyService.calculateStars(scorePercent);
      this.cdr.detectChanges();
      return;
    }

    // Journey node has no real fail bar beyond the shared 70%; save a single
    // pass. Standalone saves one round (the mode isn't 5-round like quiz here —
    // it's a one-session accuracy score, which is enough for stars/display).
    const result = await this.vocabularyService.saveRoundProgress(
      this.deck.id, this.mode, this.levelNumber, scorePercent
    );
    this.earnedStars = result.stars;
    this.isNewBest = result.levelComplete || this.singlePass;
    this.phase = 'complete';
    this.cdr.detectChanges();
  }

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  finish(): Promise<boolean> { this.leaving = true; return this.navCtrl.navigateBack(this.backUrl); }
  close(): void { this.confirmExit(); }
}
