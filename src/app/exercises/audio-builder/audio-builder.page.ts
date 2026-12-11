/**
 * Audio Builder — hear a sentence, then rebuild it from word blocks.
 *
 * This replaces the old experimental Builder (grammar map + phrase list).
 * Learners reach it from the Home tile, which opens the normal practice list
 * (choose Explore or Duome, then a level), or as a Journey Builder node.
 * The sentence is NEVER shown before checking: only the audio and the blocks.
 *
 * @module app/exercises/audio-builder
 */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavController, ViewWillEnter, ViewWillLeave } from '@ionic/angular';
import { VocabularyCard, VocabularyDeck, VocabularyService, PracticeMode } from '../../services/vocabulary.service';
import { AudioService } from '../../services/audio.service';
import { FeedbackSoundService } from '../../services/feedback-sound.service';
import { SettingsService } from '../../services/settings.service';
import { I18nAngularService } from '../../services/i18n.service';
import { AddWordService } from '../../services/add-word.service';
import { ExerciseSessionBase } from '../exercise-session.base';
import { journeyBackUrl } from '../../maps/journey/journey-back';
import { readLessonRoute } from '../../maps/explore-plus/lesson-route';
import {
  buildTokens, buildTreeTokens, generatePhrases, type GeneratedPhrase,
} from '../../../core/phrase-builder/phrase-builder';
import { blockLabel, blockTokens, sameBlock } from '../../../core/phrase-builder/blocks';
import { lessonPhrases } from '../../maps/explore-plus/lessons/lessons';
import { buildAudioBank } from '../../../core/phrase-builder/audio-bank';
import { starsFromPercent } from '../../shared/star-rules';

type Phase = 'play' | 'complete';
type CheckResult = 'correct' | 'wrong' | null;

@Component({
  selector: 'app-audio-builder',
  templateUrl: './audio-builder.page.html',
  styleUrls: ['./audio-builder.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AudioBuilderPage extends ExerciseSessionBase implements OnInit, OnDestroy, ViewWillEnter, ViewWillLeave {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private navCtrl = inject(NavController);
  private vocabulary = inject(VocabularyService);
  private audio = inject(AudioService);
  private feedbackSound = inject(FeedbackSoundService);
  private settings = inject(SettingsService);
  private addWordService = inject(AddWordService);
  private i18n = inject(I18nAngularService);
  private cdr = inject(ChangeDetectorRef);

  readonly playing = this.audio.playing;
  /** Icon animation: which clip is playing, and a counter bumped on every play. */
  readonly playKind = this.audio.playKind;
  readonly playSeq = this.audio.playSeq;

  isLoading = true;
  phase: Phase = 'play';
  deck: VocabularyDeck | null = null;
  level = 0;
  langCode = 'fr';
  phrases: GeneratedPhrase[] = [];
  currentIndex = 0;
  bank: string[] = [];
  chosen: number[] = [];
  result: CheckResult = null;
  /** Per-sentence result for the shared header bar (green/red). */
  progressResults: CheckResult[] = [];
  cleanCount = 0;
  mistakes = 0;
  earnedStars = 0;
  finished = false;

  private mode: PracticeMode = 'audio-builder';
  private journeyMode = false;
  private backUrl = '/practice';
  private journeyBack = '/practice/journey-plus';
  private saved = false;
  private didSetup = false;
  /** Pending auto-play for the sentence that just appeared. */
  private autoPlayTimer: ReturnType<typeof setTimeout> | null = null;

  async ngOnInit(): Promise<void> { await this.setup(); }

  async ionViewWillEnter(): Promise<void> {
    this.enterSession();
    if (this.didSetup) await this.setup();
  }

  ionViewWillLeave(): void { this.clearAutoPlay(); this.exitSession(); }
  ngOnDestroy(): void { this.clearAutoPlay(); this.exitSession(); }

  protected get hasProgress(): boolean {
    return this.phase === 'play' && !this.finished
      && (this.currentIndex > 0 || this.chosen.length > 0 || this.mistakes > 0);
  }

  protected leave(): void {
    this.leaving = true;
    this.clearAutoPlay();
    this.navCtrl.navigateBack(this.backUrl);
  }

  close(): void { this.confirmExit(); }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }

  get total(): number { return this.phrases.length; }

  get currentPhrase(): GeneratedPhrase | null {
    return this.phrases[this.currentIndex] ?? null;
  }

  get targetTokens(): string[] {
    return this.currentPhrase ? blockTokens(this.currentPhrase.tokens).map(blockLabel) : [];
  }

  get chosenWords(): string[] {
    return this.chosen.map(i => this.bank[i]);
  }

  /**
   * Check is live as soon as ONE word is placed: the sentence may be shorter or
   * longer than the answer (the missing pronoun, a dropped negation…), so the
   * learner must be able to submit before the word count matches.
   */
  get canCheck(): boolean {
    return !this.result && this.chosen.length > 0;
  }

  get progress(): number {
    if (this.total === 0) return 0;
    // Count the sentence on screen so the bar is visible from the first word.
    const answered = this.currentIndex + 1;
    return Math.round((answered / this.total) * 100);
  }

  get scorePercent(): number {
    return this.total > 0 ? Math.round((this.cleanCount / this.total) * 100) : 0;
  }

  async setup(): Promise<void> {
    this.clearAutoPlay();
    this.didSetup = true;
    this.isLoading = true;
    this.phase = 'play';
    this.finished = false;
    this.saved = false;
    this.currentIndex = 0;
    this.cleanCount = 0;
    this.mistakes = 0;
    this.earnedStars = 0;
    this.chosen = [];
    this.result = null;
    this.progressResults = [];
    this.phrases = [];
    this.bank = [];
    this.cdr.detectChanges();

    await this.vocabulary.initialize();
    this.langCode = this.settings.learningLanguage();

    const lesson = readLessonRoute(this.route);
    const deckId = lesson?.deckId ?? this.route.snapshot.paramMap.get('id');
    const modeParam = lesson?.mode ?? this.route.snapshot.queryParamMap.get('mode');
    this.journeyMode = modeParam === 'explore-builder';
    this.mode = this.journeyMode ? 'explore-builder' : 'audio-builder';
    this.backUrl = deckId ? '/practice' : '/home';

    if (lesson) this.backUrl = lesson.backUrl;
    if (this.journeyMode && !lesson) {
      this.journeyBack = journeyBackUrl(this.route.snapshot.queryParamMap);
      this.backUrl = this.journeyBack;
    }

    this.level = lesson?.level ?? (Number(this.route.snapshot.queryParamMap.get('level') ?? 0) || 0);

    if (!deckId) {
      this.leaving = true;
      this.router.navigateByUrl(this.backUrl);
      return;
    }

    this.deck = this.vocabulary.getDeck(deckId);
    if (!this.deck) {
      this.leaving = true;
      this.router.navigateByUrl(this.backUrl);
      return;
    }

    if (!this.journeyMode && this.level > 0) {
      const unlocked = await this.vocabulary.isLevelUnlocked(deckId, this.mode, this.level);
      if (!unlocked) {
        this.leaving = true;
        this.navCtrl.navigateBack(this.backUrl);
        return;
      }
    }

    this.phrases = this.buildPhrases(deckId, this.level);
    if (this.phrases.length === 0) {
      this.isLoading = false;
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = false;
    this.openPhrase();
    this.cdr.detectChanges();
  }

  /**
   * Load the session's phrases using exactly the same sources as the old
   * Journey Builder: authored Explore sentences, authored Explore nouns (v2), or
   * generated phrases from a Duome deck.
   */
  private buildPhrases(deckId: string, level: number): GeneratedPhrase[] {
    const current = this.cardsForLevel(deckId, level);
    if (this.vocabulary.isLessonDeckId(deckId)) {
      return lessonPhrases(level, 5);
    }
    const earlierLevels = level > 0
      ? Array.from({ length: Math.max(0, level - 1) }, (_v, i) => i + 1)
      : [];
    const earlier: VocabularyCard[] = [];
    for (const n of earlierLevels) earlier.push(...this.vocabulary.getLevelCards(deckId, n));

    if (this.vocabulary.isCurriculumDeckId(deckId)) {
      const tokens = buildTreeTokens(current, earlier);
      return generatePhrases(tokens, 5, this.langCode === 'nl' ? 'nl' : 'fr', {
        engine: 'v2',
        seed: 1 + Math.floor(Math.random() * 1e6),
      });
    }
    const tokens = buildTokens(current, earlier);
    return generatePhrases(tokens, 5, this.langCode === 'nl' ? 'nl' : 'fr');
  }

  /** Level cards, or the quick-study queue when the list launched level 0. */
  private cardsForLevel(deckId: string, level: number): VocabularyCard[] {
    if (level > 0) return this.vocabulary.getLevelCards(deckId, level);
    return this.vocabulary.getPracticeQueue(deckId, 20);
  }

  /** Load the current phrase into the blocks/bank, and hear it immediately. */
  private openPhrase(): void {
    const phrase = this.currentPhrase;
    if (!phrase) return;
    this.chosen = [];
    this.result = null;
    const tokens = this.targetTokens;
    const pool = phrase.distractors?.length
      ? phrase.distractors
      : this.phrases.flatMap(p => blockTokens(p.tokens));
    this.bank = buildAudioBank(tokens, blockTokens(pool).map(blockLabel));
    // Each new sentence is read once; the Listen button replays it. Cancel any
    // pending read so leaving or moving on cannot play over the next screen.
    this.clearAutoPlay();
    this.autoPlayTimer = setTimeout(() => {
      this.autoPlayTimer = null;
      if (!this.leaving && this.phase === 'play') void this.play();
    }, 220);
    this.cdr.detectChanges();
  }

  pick(index: number): void {
    if (this.result || this.chosen.includes(index)) return;
    this.chosen = [...this.chosen, index];
    this.cdr.detectChanges();
  }

  unpick(position: number): void {
    if (this.result) return;
    this.chosen = this.chosen.filter((_, i) => i !== position);
    this.cdr.detectChanges();
  }

  reset(): void {
    if (this.result) return;
    this.chosen = [];
    this.cdr.detectChanges();
  }

  check(): void {
    if (!this.canCheck) return;
    const target = this.targetTokens;
    const answer = this.chosenWords;
    const correct = answer.length === target.length && target.every((t, i) => sameBlock(t, answer[i]));
    if (correct) {
      this.result = 'correct';
      this.cleanCount++;
      this.feedbackSound.playCorrect();
    } else {
      this.result = 'wrong';
      this.mistakes++;
      this.feedbackSound.playWrong();
    }
    this.progressResults[this.currentIndex] = this.result;
    this.cdr.detectChanges();
  }

  next(): void {
    if (!this.result) return;
    if (this.currentIndex >= this.total - 1) {
      void this.finish();
      return;
    }
    this.currentIndex++;
    this.openPhrase();
  }

  /** Report the sentence just answered (the sheet is the only report entry). */
  reportExercise(): void {
    void this.addWordService.reportProblem({
      languageCode: this.langCode,
      modeName: this.t('audioBuilder.title'),
      currentWord: this.currentPhrase?.target ?? null,
      correctAnswer: this.currentPhrase?.target ?? null,
      reportContext: 'exercise',
    });
  }

  private async finish(): Promise<void> {
    this.phase = 'complete';
    this.finished = true;
    this.earnedStars = starsFromPercent(this.scorePercent);
    if (!this.saved && this.deck) {
      this.saved = true;
      if (this.journeyMode) {
        await this.vocabulary.saveRoundProgress(this.deck.id, 'explore-builder', this.level, 100);
      } else if (this.level > 0) {
        await this.vocabulary.saveRoundProgress(this.deck.id, 'audio-builder', this.level, this.scorePercent);
      }
    }
    this.cdr.detectChanges();
  }

  done(): void {
    this.leaving = true;
    this.clearAutoPlay();
    this.navCtrl.navigateBack(this.backUrl);
  }

  private clearAutoPlay(): void {
    if (this.autoPlayTimer !== null) {
      clearTimeout(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
  }

  async play(): Promise<void> {
    const phrase = this.currentPhrase;
    if (phrase) await this.audio.playWord(phrase.target, undefined, this.langCode);
  }
}
