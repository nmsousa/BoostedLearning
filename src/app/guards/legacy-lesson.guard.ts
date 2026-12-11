/**
 * Old lesson exercise links.
 *
 * Before the lesson routes, Explore opened exercises at
 * `/practice/<mode>/lesson-<lang>?level=N`. That URL did not check the lesson,
 * so editing `level` could open a locked lesson. The app now uses
 * `/practice/<lang>/lessons/<lessonId>/<mode>`; this guard catches old links.
 * Free practice without a level (quick study, unknowns) stays open.
 *
 * @module app/guards
 */
import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';

/** True for a lesson-deck exercise URL that names a level. */
export function isLegacyLessonLevelUrl(
  deckId: string | null | undefined,
  level: number,
): boolean {
  return !!deckId && deckId.startsWith('lesson-') && level > 0;
}

export const legacyLessonGuard: CanActivateFn = (route) => {
  const level = Number(route.queryParamMap.get('level') ?? 0);
  if (!isLegacyLessonLevelUrl(route.paramMap.get('id'), level)) return true;
  return inject(Router).parseUrl('/practice/explore');
};
