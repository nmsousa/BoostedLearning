/**
 * Small gender badge for a French noun, e.g. "Masculine · un" / "Feminine".
 *
 * The article is part of the badge only when the word on screen carries it:
 * "une maison" shows "Feminine · une", the elided "l’hôtel" shows "Masculine ·
 * un", but a bare form ("prénom") shows the gender alone. A badge must never
 * name an article the lesson has not shown, nor write "une" next to a word
 * shown without it.
 */
import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { I18nAngularService } from '../services/i18n.service';

@Component({
  selector: 'app-gender-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (label(); as l) {<span class="gender-badge" [class.f]="g() === 'f'">{{ l }}</span>}`,
  styles: [`
    :host { display: inline-flex; }
    .gender-badge {
      display: inline-flex; align-items: center;
      padding: 3px 10px; border-radius: 999px;
      font-size: 0.78rem; font-weight: 600; letter-spacing: 0.01em;
      color: #8fb8ff; background: rgba(96, 150, 255, 0.14);
      border: 1px solid rgba(96, 150, 255, 0.35);
    }
    .gender-badge.f { color: #ff9ec7; background: rgba(255, 120, 180, 0.14); border-color: rgba(255, 120, 180, 0.35); }
  `],
})
export class GenderBadgeComponent {
  private i18n = inject(I18nAngularService);
  protected g = signal<'m' | 'f' | null>(null);
  private showsArticle = signal(true);

  @Input() set gender(v: 'm' | 'f' | null | undefined) { this.g.set(v ?? null); }

  /** The French form on screen: it decides whether the badge names an article. */
  @Input() set fr(v: string | null | undefined) {
    this.showsArticle.set(!v || /^(?:un|une|le|la|les|l['’]|des|du|de la|de l['’])/i.test(v.trim()));
  }

  protected label = computed(() => {
    this.i18n.lang();
    const g = this.g();
    if (!g) return '';
    const gender = this.i18n.t(g === 'm' ? 'gender.masculine' : 'gender.feminine');
    if (!this.showsArticle()) return gender;
    return `${gender} · ${g === 'm' ? 'un' : 'une'}`;
  });
}
