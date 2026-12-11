/**
 * Enter shortcut for an exercise's primary action.
 *
 * Put `(appEnterAction)="check()"` on the Check / Continue / Done button and
 * pressing Enter anywhere on the page runs the same thing as tapping it. Keys
 * that belong to a field or a focused control are left alone (see keyboard.ts),
 * so typing an answer and pressing Enter still submits it exactly once.
 *
 * @module app/shared
 */
import { Directive, ElementRef, EventEmitter, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { hasOpenOverlay, hasShortcutModifier, isEnabledControl, isPageVisible, isTypingTarget } from './keyboard';

@Directive({
  selector: '[appEnterAction]',
  standalone: false,
})
export class EnterActionDirective implements OnInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Emitted when Enter should run the host's action. */
  @Output() readonly appEnterAction = new EventEmitter<void>();

  private readonly onKeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing) return;
    if (hasShortcutModifier(event) || hasOpenOverlay()) return;
    if (!isPageVisible(this.host.nativeElement)) return;
    if (this.host.nativeElement.classList.contains('button-disabled')) return;
    if (isTypingTarget(event.target) || isEnabledControl(event.target)) return;
    event.preventDefault();
    this.appEnterAction.emit();
  };

  ngOnInit(): void { document.addEventListener('keydown', this.onKeydown); }
  ngOnDestroy(): void { document.removeEventListener('keydown', this.onKeydown); }
}
