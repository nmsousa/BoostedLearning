/**
 * Grammar hub — every grammar point of the Explore curriculum in one place.
 *
 * Lessons still show their own rule in the lesson sheet, but a learner who
 * wants to look something up should not have to open lessons one by one. The
 * hub is grouped by CEFR band, searchable, and deep-linkable with
 * ?point=<grammar id>, so "see all the grammar" lands on the current rule.
 *
 * @module app/grammar
 */
import {
  ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { I18nAngularService } from '../services/i18n.service';
import { VocabularyService } from '../services/vocabulary.service';
import { SettingsService } from '../services/settings.service';
import { LessonEngine } from '../maps/explore-plus/lesson-engine';
import { LESSONS, lessonDeckGroups, levelOfLesson } from '../maps/explore-plus/lessons/lessons';
import { isModePassed, tierProgress } from '../maps/explore-core/explore-modes';
import { stripGlossNotes } from '../shared/gloss-text';
import {
  START_HERE, buildGrammarSections, grammarBackHref, recentGrammarIds, type GrammarSection,
} from './grammar-index';

@Component({
  selector: 'app-grammar',
  templateUrl: './grammar.page.html',
  styleUrls: ['./grammar.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GrammarPage implements OnInit {
  private route = inject(ActivatedRoute);
  private i18n = inject(I18nAngularService);
  private cdr = inject(ChangeDetectorRef);
  private vocabulary = inject(VocabularyService);
  private settings = inject(SettingsService);

  query = '';
  /** Fallback for the back button: the page that opened the hub, else Home. */
  backHref = '/home';
  private readonly opened = new Set<string>();

  /** Shortcut ids: the recently learned rules once lessons are passed, else the defaults. */
  startHere: string[] = [...START_HERE];
  /** Label of the shortcut row. */
  startLabelKey = 'grammar.startHere';
  readonly sections: GrammarSection[] = buildGrammarSections();

  ngOnInit(): void {
    void this.loadRecent();
    this.backHref = grammarBackHref(this.route.snapshot.queryParamMap.get('from'));
    const point = this.route.snapshot.queryParamMap.get('point');
    if (point && this.hasPoint(point)) {
      this.opened.add(point);
      // The list must be on screen before it can be scrolled to.
      setTimeout(() => this.scrollToPoint(point), 120);
    }
  }

  t(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }

 /** Hide authoring notes like "(tu)" from learner-facing grammar text. */
 clean(text: string): string {
 return stripGlossNotes(text);
 }

  /** Shows the rules of the lessons the learner has passed most recently. */
  private async loadRecent(): Promise<void> {
    const lang = this.settings.learningLanguage();
    if (!LessonEngine.LANGS.includes(lang)) return;
    const deckId = this.vocabulary.registerCurriculumDeck(lang, lessonDeckGroups(), LessonEngine.DECK_PREFIX);
    const progress = await this.vocabulary.getDeckLevelProgressMap(deckId);
    const completed = new Set<string>();
    for (const lesson of LESSONS) {
      const level = levelOfLesson(lesson.id);
      const done = tierProgress(m => isModePassed(progress.get(`${m.mode}-${level}`)));
      if (done.complete) completed.add(lesson.id);
    }
    const recent = recentGrammarIds(completed);
    if (recent.length === 0) return;
    this.startHere = recent;
    this.startLabelKey = 'grammar.recent';
    this.cdr.markForCheck();
  }

  /** Sections that still have a match for the current search. */
  get visibleSections(): GrammarSection[] {
    const q = this.query.trim().toLowerCase();
    if (!q) return this.sections;
    return this.sections
      .map(s => ({ ...s, points: s.points.filter(p => p.haystack.includes(q)) }))
      .filter(s => s.points.length > 0);
  }

  get resultCount(): number {
    return this.visibleSections.reduce((n, s) => n + s.points.length, 0);
  }

  get totalCount(): number {
    return this.sections.reduce((n, s) => n + s.points.length, 0);
  }

  get searching(): boolean {
    return this.query.trim().length > 0;
  }

  /** Title of a "start here" shortcut. */
  chipTitle(id: string): string {
    for (const s of this.sections) for (const p of s.points) if (p.id === id) return p.title;
    return '';
  }

  hasPoint(id: string): boolean {
    return this.sections.some(s => s.points.some(p => p.id === id));
  }

  isOpen(id: string): boolean {
    return this.opened.has(id);
  }

  toggle(id: string): void {
    if (this.opened.has(id)) this.opened.delete(id);
    else this.opened.add(id);
    this.cdr.markForCheck();
  }

  onSearch(value: string): void {
    this.query = value;
    this.cdr.markForCheck();
  }

  clearSearch(): void {
    this.query = '';
    this.cdr.markForCheck();
  }

  /** Open a shortcut's card and scroll to it. */
  jumpTo(id: string): void {
    this.opened.add(id);
    this.query = '';
    this.cdr.markForCheck();
    setTimeout(() => this.scrollToPoint(id), 60);
  }

  jumpToBand(id: string): void {
    document.getElementById('band-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private scrollToPoint(id: string): void {
    document.getElementById('point-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
