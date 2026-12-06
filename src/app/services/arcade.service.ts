import { Injectable, computed, signal } from '@angular/core';

/** The three Arcade skins. Each new game mode maps to one of them. */
export type ArcadeVariant = 'neon' | 'aurora' | 'legend';

/** Reads ?variant= from a route without trusting arbitrary strings. */
export function parseArcadeVariant(value: string | null | undefined): ArcadeVariant | null {
  return value === 'neon' || value === 'aurora' || value === 'legend' ? value : null;
}

/**
 * Session state for the Arcade game modes.
 *
 * The exercise pages keep owning the questions, answers and progression — this
 * service only layers the shared score/streak layer on top, so every mode gets
 * the same readable feedback without duplicating game logic.
 */
@Injectable({ providedIn: 'root' })
export class ArcadeService {
  /** Active skin, or null in the classic modes. */
  readonly variant = signal<ArcadeVariant | null>(null);
  readonly streak = signal(0);
  readonly bestStreak = signal(0);
  readonly score = signal(0);
  readonly hits = signal(0);
  readonly misses = signal(0);
  /** Points earned by the last good answer (drives the floating +N). */
  readonly lastGain = signal(0);

  readonly active = computed(() => this.variant() !== null);

  /** Streak multiplier shown in the HUD. */
  readonly multiplier = computed(() => {
    const streak = this.streak();
    switch (this.variant()) {
      case 'legend': return 1 + Math.min(streak, 8) * 0.5;
      case 'aurora': return 1 + Math.min(streak, 6) * 0.25;
      case 'neon': return 1 + Math.min(streak, 5) * 0.2;
      default: return 1;
    }
  });

  /** Human multiplier, e.g. "×2.0". */
  readonly multiplierLabel = computed(() => `×${this.multiplier().toFixed(1)}`);

  begin(variant: ArcadeVariant | null): void {
    this.variant.set(variant);
    this.streak.set(0);
    this.bestStreak.set(0);
    this.score.set(0);
    this.hits.set(0);
    this.misses.set(0);
    this.lastGain.set(0);
  }

  correct(base = 100): void {
    if (!this.variant()) return;
    const gained = Math.round(base * this.multiplier());
    this.score.update((s) => s + gained);
    this.hits.update((n) => n + 1);
    this.streak.update((n) => n + 1);
    this.lastGain.set(gained);
    if (this.streak() > this.bestStreak()) this.bestStreak.set(this.streak());
  }

  wrong(): void {
    if (!this.variant()) return;
    this.streak.set(0);
    this.misses.update((n) => n + 1);
  }
}
