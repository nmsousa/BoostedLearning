/**
 * Small register badge, e.g. "Formal" / "Informal".
 * Mirrors the gender badge: the register is metadata on the word, never a
 * "(formal)" suffix stuck to the English gloss.
 */
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { I18nAngularService } from '../services/i18n.service';
import type { Register } from './register';

@Component({
  selector: 'app-register-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="register-badge" [class.informal]="register === 'informal'">{{ label }}</span>`,
  styles: [`
    :host { display: inline-flex; }
    .register-badge {
      display: inline-flex; align-items: center;
      padding: 3px 10px; border-radius: 999px;
      font-size: 0.78rem; font-weight: 600;
      color: #c3b6ff; background: rgba(150, 120, 255, 0.16);
      border: 1px solid rgba(150, 120, 255, 0.4);
    }
    .register-badge.informal { color: #ffd59e; background: rgba(255, 180, 90, 0.14); border-color: rgba(255, 180, 90, 0.4); }
  `],
})
export class RegisterBadgeComponent {
  private i18n = inject(I18nAngularService);
  @Input() register: Register | null = null;

  get label(): string {
    this.i18n.lang();
    return this.register === 'informal' ? this.i18n.t('register.informal') : this.i18n.t('register.formal');
  }
}
