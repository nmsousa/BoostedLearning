import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ArcadeService } from '../services/arcade.service';
import { I18nAngularService } from '../services/i18n.service';

/**
 * Compact in-toolbar scoreboard for the Arcade modes.
 *
 * It lives in the header, so it never covers the exercise, and switches its
 * whole visual language with the active skin: a clipped neon rail, a glass
 * flow pill, or an engraved gold badge.
 */
@Component({
  selector: 'app-arcade-hud',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (arcade.active()) {
      <div class="hud" [class]="arcade.variant()" role="status" aria-live="polite"
        [attr.aria-label]="label()">
        <span class="glyph" aria-hidden="true">
          @switch (arcade.variant()) {
            @case ('neon') {
              <svg viewBox="0 0 24 24" fill="none"><path d="M13.2 2 5 13.1h5.2L9.4 22l8.6-11.6h-5.4L13.2 2Z" fill="currentColor"/></svg>
            }
            @case ('aurora') {
              <svg viewBox="0 0 24 24" fill="none"><path d="M12 2.5c.7 4.9 3.4 7.6 8.5 8.6-5.1 1-7.8 3.7-8.5 8.6-.7-4.9-3.4-7.6-8.5-8.6 5.1-1 7.8-3.7 8.5-8.6Z" fill="currentColor"/></svg>
            }
            @default {
              <svg viewBox="0 0 24 24" fill="none"><path d="m3.2 8.1 4.1 3.2L12 4l4.7 7.3 4.1-3.2-1.7 10.6H4.9L3.2 8.1Z" fill="currentColor"/><path d="M5.5 20.4h13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            }
          }
        </span>
        <span class="streak" aria-hidden="true">{{ arcade.streak() }}</span>
        <span class="mult" aria-hidden="true">{{ arcade.multiplierLabel() }}</span>
        <span class="divider" aria-hidden="true"></span>
        <span class="score" aria-hidden="true">{{ arcade.score() }}</span>
      </div>
    }
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; }

    .hud {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      height: 30px;
      padding: 0 10px;
      font-variant-numeric: tabular-nums;
      font-family: var(--font-mono, ui-monospace, 'Cascadia Mono', 'SF Mono', Menlo, monospace);
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.02em;
      user-select: none;
      pointer-events: none;
      white-space: nowrap;
    }

    .glyph { display: inline-flex; width: 14px; height: 14px; }
    .glyph svg { width: 100%; height: 100%; }
    .streak { font-size: 13px; }
    .mult { opacity: 0.72; font-size: 10px; letter-spacing: 0.04em; }
    .divider { width: 1px; height: 14px; opacity: 0.36; margin: 0 1px; background: currentColor; }
    .score { font-size: 12px; letter-spacing: 0.04em; }

    /* NEON — clipped, acid-lime, faint tube glow. */
    .hud.neon {
      color: #eaffb0;
      background: linear-gradient(135deg, rgba(8, 16, 12, 0.94), rgba(17, 29, 19, 0.94));
      border: 1px solid rgba(198, 255, 61, 0.55);
      clip-path: polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px);
      box-shadow: 0 0 14px rgba(198, 255, 61, 0.22), inset 0 0 12px rgba(198, 255, 61, 0.08);
    }
    .hud.neon .glyph { color: #c6ff3d; filter: drop-shadow(0 0 4px rgba(198, 255, 61, 0.6)); }
    .hud.neon .streak { color: #f4ffd6; }

    /* AURORA — frosted glass, mint aurora, round. */
    .hud.aurora {
      color: #d8fff4;
      background: linear-gradient(135deg, rgba(8, 30, 34, 0.72), rgba(23, 20, 48, 0.72));
      border: 1px solid rgba(154, 255, 229, 0.34);
      border-radius: 999px;
      backdrop-filter: blur(12px);
      box-shadow: 0 0 16px rgba(94, 234, 212, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.16);
    }
    .hud.aurora .glyph { color: #9affdf; filter: drop-shadow(0 0 4px rgba(154, 255, 223, 0.5)); }
    .hud.aurora .mult { color: #f0b8ff; opacity: 0.85; }

    /* LEGEND — engraved obsidian and gold. */
    .hud.legend {
      color: #ffe9ad;
      background:
        linear-gradient(135deg, rgba(35, 27, 10, 0.96), rgba(15, 12, 6, 0.96));
      border: 1px solid rgba(255, 206, 84, 0.7);
      border-radius: 5px;
      box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.16), 0 0 16px rgba(255, 190, 40, 0.18);
    }
    .hud.legend::before {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: inherit;
      background: linear-gradient(110deg, transparent 30%, rgba(255, 238, 183, 0.18) 50%, transparent 70%);
      pointer-events: none;
    }
    .hud.legend { position: relative; overflow: hidden; }
    .hud.legend .glyph { color: #ffd86a; filter: drop-shadow(0 0 5px rgba(255, 205, 80, 0.55)); }
    .hud.legend .score { color: #fff4d1; }
  `],
})
export class ArcadeHudComponent {
  protected readonly arcade = inject(ArcadeService);
  private readonly i18n = inject(I18nAngularService);

  protected readonly label = computed(() => {
    const score = this.arcade.score();
    const streak = this.arcade.streak();
    return this.i18n.t('arcade.hudAria', { score, streak });
  });
}
