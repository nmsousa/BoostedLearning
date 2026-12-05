/**
 * Explore+ vertical list — which lesson card owns the pinned header.
 *
 * The header names the LAST card whose top has scrolled above `line` (the
 * bottom edge of the pinned bar): that is the lesson the learner is reading.
 * Using the top edge instead of the centre keeps the header stable while a
 * card is still crossing the line, so the band and lesson count do not
 * flicker between neighbours.
 */
export function headerCardIndex(cardTops: readonly number[], line: number): number {
  if (!cardTops.length) return -1;
  let index = 0;
  for (let i = 0; i < cardTops.length; i++) {
    if (cardTops[i] <= line) index = i;
    else break;
  }
  return index;
}
