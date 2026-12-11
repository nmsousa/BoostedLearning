/**
 * Gate for the Explore lesson routes.
 *
 * The level is derived from the lesson id, so a learner could otherwise edit
 * `/practice/fr/lessons/a1-01/quiz` to a later lesson (or to a game its Learn
 * step has not opened yet) and play content that is still locked. The guard
 * loads the same LessonEngine state the Explore list uses and sends
 * unknown/locked lessons and activities back to the list.
 *
 * @module app/guards
 */
import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { NavController } from '@ionic/angular';
import { LessonEngine } from '../maps/explore-plus/lesson-engine';
import { SettingsService } from '../services/settings.service';
import { VocabularyService } from '../services/vocabulary.service';

export const exploreLessonGuard: CanActivateFn = async (route) => {
  const router = inject(Router);
  const lang = route.paramMap.get('lang') ?? '';
  const lessonId = route.paramMap.get('lessonId') ?? '';

  if (!LessonEngine.LANGS.includes(lang) || !lessonId) {
    return router.parseUrl('/practice/explore');
  }

  // Every inject() must run before the first await: past an await there is no
  // injection context and inject() throws NG0203 (the route then dies blank).
  const vocabulary = inject(VocabularyService);
  const settings = inject(SettingsService);
  const nav = inject(NavController);
  await vocabulary.initialize();

  const engine = new LessonEngine({
    vocabulary,
    settings,
    nav,
    t: (key: string) => key,
  });
  await engine.load();

  const node = engine.nodeById(lessonId);
  if (!node || node.state === 'locked') return router.parseUrl('/practice/explore');

  // The activity itself can also be locked (the games wait for Learn). Without
  // this, typing /a1-01/quiz would open a game the level page still disables.
  const lessonMode = route.data['lessonMode'] as string | undefined;
  if (lessonMode) {
    const mode = engine.tiersFor(node, 1)[0]?.modes.find(m => m.mode === lessonMode);
    if (mode?.state === 'locked') return router.parseUrl('/practice/explore');
  }
  return true;
};
