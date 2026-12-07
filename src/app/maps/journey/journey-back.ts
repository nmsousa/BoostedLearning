/**
 * Where a Journey node exercise returns to when it finishes / closes.
 *
 * Journey+ and Journey++ launch the SAME node exercises (journey-flip,
 * journey-quiz, …). The maps add `?from=<page>` to the node route so the
 * exercise returns to the page that started it.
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
/** `from` value passed by the shared level page. */
export const JOURNEY_TIER_DETAIL_FROM = 'tier-detail';

/** Route of the shared level page for a lesson + tier. */
export function tierDetailUrl(lessonId: string, tier: number): string {
  return `/practice/tier/${encodeURIComponent(lessonId)}/${tier}`;
}

/** The list page a level page returns to (Explore). */
export function tierOriginUrl(): string {
  return '/practice/explore';
}

/** Return route for a Journey node exercise. */
export function journeyBackUrl(query: ParamMap): string {
  switch (query.get('from')) {
    // Launched from the shared level page: come back to that exact level page
    // (it carries which lesson/tier it was, as extra query params).
    case JOURNEY_TIER_DETAIL_FROM: {
      const node = query.get('tierNode');
      const tier = Number(query.get('tierTier'));
      return node && tier > 0 ? tierDetailUrl(node, tier) : tierOriginUrl();
    }
    // Practice launcher (/practice/custom) starts every exercise with from=practice.
    case 'practice': return '/practice/custom';
    case JOURNEY_PLUS_FROM: return '/practice/journey-plus';
    case JOURNEY_PLUS_PLUS_FROM: return '/practice/journey-plus-plus';
    case EXPLORE_FROM: return '/practice/explore';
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
