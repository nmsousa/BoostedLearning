/**
 * Where a map exercise returns to when it finishes / closes.
 *
 * Journey+ and Journey++ launch the SAME node exercises (explore-flip,
 * explore-quiz, …). The maps add `?from=<page>` to the node route so the
 * exercise returns to the page that started it.
 *
 * Explore lesson exercises do NOT use this: their route already names the
 * lesson, so they return to the lesson's level page (see lesson-route.ts).
 *
 * @module app/maps/journey
 */
import type { ParamMap } from '@angular/router';

/** `from` value passed by Journey+. */
export const JOURNEY_PLUS_FROM = 'journey-plus';
/** `from` value passed by Journey++. */
export const JOURNEY_PLUS_PLUS_FROM = 'journey-plus-plus';
/** `from` value passed by the Explore lesson list. */
export const EXPLORE_FROM = 'explore';

/** The Explore list page (the origin of a lesson's level page). */
export function exploreOriginUrl(): string {
  return '/practice/explore';
}

/** Return route for a node exercise launched by a map or the practice list. */
export function journeyBackUrl(query: ParamMap): string {
  switch (query.get('from')) {
    // Practice launcher (/practice/custom) starts every exercise with from=practice.
    case 'practice': return '/practice/custom';
    case JOURNEY_PLUS_FROM: return '/practice/journey-plus';
    case JOURNEY_PLUS_PLUS_FROM: return '/practice/journey-plus-plus';
    case EXPLORE_FROM: return exploreOriginUrl();
    // Mix orchestrator: it passes `mixReturn=/practice/mix/<deckId>` so each
    // sub-exercise returns to the Mix page, which then advances to the next.
    case 'mix': return query.get('mixReturn') ?? '/practice';
    // Stale/unknown `from` values go to the practice home instead of a dead route.
    default: return '/practice';
  }
}

// NOTE: the maps launch node exercises with NavController.navigateForward (NOT
// a plain router.navigate), so the map is pushed onto the ion-router-outlet
// stack and stays a poppable entry. Exercises RETURN with
// NavController.navigateBack(backUrl), which pops to the existing map page with
// no duplication. Each exercise also registers a BackInterceptor handler that
// calls navigateBack(backUrl) on hardware/gesture back, so back never falls
// through to the global /home fallback even if the outlet stack is uncertain.
