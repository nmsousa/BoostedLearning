/**
 * App dialog sheet: the body of every app dialog (confirmations, messages,
 * short prompts). It replaces Ionic alerts and toasts with ONE look — the
 * full-width bottom sheet of the End Study confirm: raised surface, rounded top,
 * drag-handle pill, title, message, optional fields, and stacked full-width
 * buttons (primary filled first, Cancel outlined last).
 *
 * Presented by AppDialogService; button logic (handlers, `return false` keeps
 * it open, roles) lives there so this component stays presentational.
 *
 * @module app/shared
 */
import { AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, Input, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';

export interface AppDialogInput {
  type?: 'text' | 'textarea' | 'checkbox' | 'number' | 'email' | 'password';
  name?: string;
  label?: string;
  placeholder?: string;
  value?: string;
  checked?: boolean;
  attributes?: Record<string, string>;
}

export interface AppDialogButton {
  text: string;
  /** 'cancel' = outlined secondary; 'destructive' = red primary. */
  role?: string;
  cssClass?: string | string[];
  /** Runs with the field values; return false to keep the sheet open. */
  handler?: (data: any) => boolean | void | Promise<boolean | void>;
}

/** One rendered field (a working copy of its input). */
interface FieldState { input: AppDialogInput; key: string; value: string; checked: boolean; }

@Component({
  selector: 'app-dialog-sheet',
  standalone: true,
  imports: [CommonModule, IonicModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ads-wrap" role="dialog" aria-modal="true" [attr.aria-labelledby]="header ? 'ads-title' : null">
      <span class="ads-handle" aria-hidden="true"></span>
      <h2 class="ads-title" id="ads-title" *ngIf="header">{{ header }}</h2>
      <p class="ads-sub" *ngIf="subHeader">{{ subHeader }}</p>
      <div class="ads-body">
        <p class="ads-message" *ngIf="message">{{ message }}</p>

        <div class="ads-fields" *ngIf="fields.length">
          <ng-container *ngFor="let f of fields">
            <label class="ads-check" *ngIf="f.input.type === 'checkbox'">
              <input type="checkbox" [checked]="f.checked" (change)="f.checked = $any($event.target).checked" />
              <span>{{ f.input.label }}</span>
            </label>
            <textarea *ngIf="f.input.type === 'textarea'" class="ads-input ads-textarea" rows="3"
              [attr.aria-label]="f.input.label || f.input.placeholder"
              [placeholder]="f.input.placeholder || ''" [value]="f.value"
              (input)="f.value = $any($event.target).value"></textarea>
            <input *ngIf="f.input.type !== 'checkbox' && f.input.type !== 'textarea'" class="ads-input"
              [type]="f.input.type || 'text'"
              [attr.aria-label]="f.input.label || f.input.placeholder"
              [attr.autocapitalize]="f.input.attributes?.['autocapitalize'] ?? null"
              autocomplete="off" [placeholder]="f.input.placeholder || ''" [value]="f.value"
              (input)="f.value = $any($event.target).value"
              (keydown.enter)="enter()" />
          </ng-container>
        </div>
      </div>

      <div class="ads-actions">
        <button type="button" *ngFor="let b of ordered" class="ads-btn"
          [class.is-cancel]="b.role === 'cancel'" [class.is-danger]="b.role === 'destructive'"
          [class.is-leave-outline]="b.role === 'leave-outline'"
          [disabled]="busy" (click)="press(b)">{{ b.text }}</button>
      </div>
    </div>
  `,
})
export class AppDialogSheetComponent implements AfterViewInit, OnDestroy {
  @Input() header = '';
  @Input() subHeader = '';
  @Input() message = '';
  @Input() set inputs(list: AppDialogInput[] | undefined) {
    this.fields = (list ?? []).map((input, i) => ({
      input, key: input.name ?? String(i), value: input.value ?? '', checked: !!input.checked,
    }));
  }
  @Input() buttons: AppDialogButton[] = [];
  /** Set by AppDialogService: runs a button (handler + dismiss). */
  @Input() run: (b: AppDialogButton, data: unknown) => Promise<void> = async () => {};

  fields: FieldState[] = [];
  busy = false;

  private host = inject(ElementRef<HTMLElement>);
  private cdr = inject(ChangeDetectorRef);

  /** Primary actions first, Cancel last (the End Study sheet's order). */
  get ordered(): AppDialogButton[] {
    return [...this.buttons.filter(b => b.role !== 'cancel'), ...this.buttons.filter(b => b.role === 'cancel')];
  }

  /** Same shape as Ionic alerts: checked values for checkboxes, else values by name. */
  get data(): unknown {
    if (this.fields.length && this.fields.every(f => f.input.type === 'checkbox')) {
      return this.fields.filter(f => f.checked).map(f => f.input.value ?? f.input.label ?? '');
    }
    const out: Record<string, string> = {};
    for (const f of this.fields) out[f.key] = f.value;
    return out;
  }

  ngAfterViewInit(): void {
    // A prompt opens ready to type (the sheet has finished rising by then).
    const first = this.host.nativeElement.querySelector('input.ads-input, textarea.ads-input') as HTMLElement | null;
    if (first) setTimeout(() => first.focus(), 320);
    this.guardPageScroll();
  }

  ngOnDestroy(): void {
    const el = this.host.nativeElement as HTMLElement;
    el.removeEventListener('touchmove', this.onTouchMove);
  }

  /**
   * A vertical drag on the sheet must never scroll the page BEHIND it. The
   * sheet is sized to its content, so a gesture that its own body can't use
   * was chaining to the page underneath (dragging the feedback sheet up or
   * down scrolled the home screen). Anything the sheet can't scroll itself is
   * swallowed here; its body still scrolls when it overflows, and drags that
   * start in a field are left alone so text selection keeps working.
   */
  private guardPageScroll(): void {
    const el = this.host.nativeElement as HTMLElement;
    el.addEventListener('touchmove', this.onTouchMove, { passive: false });
  }

  private onTouchMove = (ev: Event): void => {
    if (ev.defaultPrevented) return;
    const el = this.host.nativeElement as HTMLElement;
    if (blocksPageScroll(ev.target as Element | null, el.querySelector('.ads-body'))) {
      ev.preventDefault();
    }
  };

  /** Enter in a text field presses the primary button. */
  enter(): void {
    const primary = this.ordered.find(b => b.role !== 'cancel');
    if (primary) void this.press(primary);
  }

  async press(b: AppDialogButton): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.cdr.markForCheck();
    try {
      await this.run(b, this.data);
    } finally {
      this.busy = false;
      this.cdr.markForCheck();
    }
  }
}

/**
 * Whether a touch drag inside the dialog sheet must be swallowed so it cannot
 * scroll the page behind the sheet (see `guardPageScroll`).
 *
 * Allowed (returns false) in two cases: the drag started in a text field, where
 * the browser needs the gesture for text selection, and the drag started in the
 * sheet's own scrollable body while that body can actually scroll.
 */
export function blocksPageScroll(target: Element | null, body: Element | null | undefined): boolean {
  if (target?.closest?.('input, textarea, select, [contenteditable="true"]')) return false;
  const scroller = body as HTMLElement | null | undefined;
  if (!scroller) return true;
  const inBody = !!target && (scroller === target || scroller.contains(target));
  const scrollable = scroller.scrollHeight > scroller.clientHeight + 1;
  return !(inBody && scrollable);
}
