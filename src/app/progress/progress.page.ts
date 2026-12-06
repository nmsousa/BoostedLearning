/**
 * Progress Page
 * 
 * Displays learning progress analytics and statistics.
 * Shows overall progress, due items, recovering items, and recent activity.
 * 
 * @module app/progress
 */

import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, OnDestroy } from '@angular/core';
import { MemoryEngineService } from '../services/memory-engine.service';
import { ContentService } from '../services/content.service';
import { AnalyticsService } from '../services/analytics.service';
import { Subject, interval } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import type { ProgressAnalytics, SkillProgress } from '../../services/analytics';

interface ProgressStats {
  totalItems: number;
  learnedItems: number;
  dueItems: number;
  recoveringItems: number;
  newItems: number;
  masteredItems: number;
}

interface ModuleProgress {
  moduleId: string;
  moduleName: string;
  totalLessons: number;
  completedLessons: number;
  progress: number;
  /** `progress` as a 0–1 value, precomputed for the progress bar. */
  progressValue: number;
}

@Component({
  selector: 'app-progress',
  templateUrl: './progress.page.html',
  styleUrls: ['./progress.page.scss'],
  standalone: false,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressPage implements OnInit, OnDestroy {
  stats: ProgressStats = {
    totalItems: 0,
    learnedItems: 0,
    dueItems: 0,
    recoveringItems: 0,
    newItems: 0,
    masteredItems: 0,
  };

  moduleProgress: ModuleProgress[] = [];
  skillProgress: SkillProgress[] = [];
  currentStreak = 0;
  longestStreak = 0;
  totalReviews = 0;
  selectedLanguage = 'nl';
  recommendation = '';

  /** Overall progress as 0–100, and the ring's dash offset, precomputed on load. */
  overallProgress = 0;
  overallRingOffset = 251.2;

  private destroy$ = new Subject<void>();

  constructor(
    private memoryEngine: MemoryEngineService,
    private contentService: ContentService,
    private analyticsService: AnalyticsService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    await this.contentService.initialize().catch(() => undefined);
    await this.loadProgress();

    // Refresh stats every minute
    interval(60000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadProgress());
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  async loadProgress() {
    await this.loadStats();
    await this.loadModuleProgress();
    await this.loadAnalytics();
    // OnPush: refreshes come from a timer and the refresher, not from events
    // in this view, so mark it explicitly once the data is in.
    this.cdr.markForCheck();
  }

  private async loadAnalytics() {
    try {
      const analytics = await this.analyticsService.calculateProgress();
      this.skillProgress = analytics.skillProgress;
      this.recommendation = analytics.nextPracticeRecommendation;
    } catch (e) {
      // Fallback if analytics fail
      this.skillProgress = [];
      this.recommendation = 'Start practicing to see recommendations';
    }
  }

  private async loadStats() {
    const modules = this.contentService.getModulesForLanguage(this.selectedLanguage);
    const allItemIds = new Set<string>();
    let learnedCount = 0;
    let masteredCount = 0;
    // Recomputed from scratch on every refresh; it used to accumulate.
    this.totalReviews = 0;

    // Collect all items across modules
    for (const module of modules) {
      const lessons = this.contentService.getLessonsForModule(module.id);
      for (const lesson of lessons) {
        const items = this.contentService.getAvailableItemsForLesson(lesson.id);
        for (const item of items) {
          allItemIds.add(item.id);

          const history = this.memoryEngine.getAttemptHistory(item.id);
          if (history.length > 0) {
            learnedCount++;
            this.totalReviews += history.length;

            // Consider mastered if confidence > 0.9 and not recovering
            const state = this.memoryEngine.getReviewState(item.id);
            if (state && state.confidence > 0.9 && !this.memoryEngine.isRecovering(item.id)) {
              masteredCount++;
            }
          }
        }
      }
    }

    const dueItems = this.memoryEngine.getDueItems();
    const recoveringItems = this.memoryEngine.getRecoveringItems();

    this.stats = {
      totalItems: allItemIds.size,
      learnedItems: learnedCount,
      dueItems: dueItems.length,
      recoveringItems: recoveringItems.length,
      newItems: allItemIds.size - learnedCount,
      masteredItems: masteredCount,
    };

    this.overallProgress = this.getOverallProgress();
    this.overallRingOffset = 251.2 - this.overallProgress * 2.512;
  }

  private async loadModuleProgress() {
    const modules = this.contentService.getModulesForLanguage(this.selectedLanguage);
    this.moduleProgress = [];

    for (const module of modules) {
      const lessons = this.contentService.getLessonsForModule(module.id);
      let completedLessons = 0;

      for (const lesson of lessons) {
        const items = this.contentService.getAvailableItemsForLesson(lesson.id);
        if (items.length === 0) continue;

        // Lesson is complete if all items have been reviewed at least once
        const allReviewed = items.every(item => {
          const history = this.memoryEngine.getAttemptHistory(item.id);
          return history.length > 0;
        });

        if (allReviewed) {
          completedLessons++;
        }
      }

      const totalLessons = lessons.length;
      const progress = totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0;
      this.moduleProgress.push({
        moduleId: module.id,
        moduleName: module.title,
        totalLessons,
        completedLessons,
        progress,
        progressValue: progress / 100,
      });
    }
  }

  getOverallProgress(): number {
    if (this.stats.totalItems === 0) return 0;
    return (this.stats.learnedItems / this.stats.totalItems) * 100;
  }

  getMasteryProgress(): number {
    if (this.stats.totalItems === 0) return 0;
    return (this.stats.masteredItems / this.stats.totalItems) * 100;
  }

  async doRefresh(event: any) {
    await this.loadProgress();
    event.target.complete();
  }
}
