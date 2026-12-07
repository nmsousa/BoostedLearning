/**
 * Placement result — the full-screen summary shown when the CEFR placement
 * test ends: the estimated level on the band scale, then where each skill
 * (grammar, vocabulary, reading, listening) sits, with a one-line "can do"
 * description of that level.
 *
 * Presented from Explore+ through ModalController. It is a page-style modal
 * (one Continue button, no side effects): the learner reads it once and lands
 * back on the lessons at their new start point.
 */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ModalController } from '@ionic/angular/lazy';
import { I18nAngularService } from '../../services/i18n.service';

/** One row of the "By skill" summary. */
export interface PlacementSkillRow {
  /** PlacementSkill id; its label is `xp.skill.<id>`. */
  skill: string;
  /** CEFR label of the skill's level; null = below A1. */
  cefr: string | null;
  /** False when the test drew no question for this skill. */
  tested: boolean;
}

@Component({
  selector: 'app-placement-result',
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: './placement-result.component.html',
  styleUrls: ['./placement-result.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The band hue tints the badge, scale and bars through CSS variables.
  host: { '[style.--hue]': 'hue' },
})
export class PlacementResultComponent {
  /** Estimated level on the course scale ("A2"), or null for a total beginner. */
  @Input() overall: string | null = null;
  /** The course bands, easiest first (A1 … B2). */
  @Input() levels: string[] = [];
  @Input() skills: PlacementSkillRow[] = [];
  /** Hero accent, from the band the learner starts in. */
  @Input() hue = 262;
  @Input() startLesson = '';

  private i18n = inject(I18nAngularService);
  private modalCtrl = inject(ModalController);

  t(key: string, params?: Record<string, string | number>): string { return this.i18n.t(key, params); }

  skillLabel(skill: string): string { return this.t(`xp.skill.${skill}`); }

  skillIcon(skill: string): string {
    return {
      languageUse: 'language-outline',
      vocabulary: 'book-outline',
      reading: 'reader-outline',
      listening: 'headset-outline',
    }[skill] ?? 'ellipse-outline';
  }

  canKey(cefr: string | null): string { return cefr ? `cefr.can.${cefr.toLowerCase()}` : 'cefr.can.below'; }

  /** True when `level` is at or below `cefr` (fills the skill's scale). */
  reached(cefr: string | null, level: string): boolean {
    const at = cefr ? this.levels.indexOf(cefr) : -1;
    return at >= 0 && this.levels.indexOf(level) <= at;
  }

  dismiss(): void { void this.modalCtrl.dismiss(); }
}
