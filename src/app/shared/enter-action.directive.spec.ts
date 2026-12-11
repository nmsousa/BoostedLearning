import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EnterActionDirective } from './enter-action.directive';

@Component({
  standalone: false,
  template: `
    <div class="ion-page">
      <input type="text" class="answer" />
      <button type="button" class="action" (appEnterAction)="hits = hits + 1">Check</button>
    </div>
  `,
})
class HostComponent {
  hits = 0;
}

describe('EnterActionDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  const press = (target: EventTarget) => target.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
  );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [HostComponent, EnterActionDirective],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('runs the action when Enter is pressed on the page', () => {
    press(document.body);
    expect(fixture.componentInstance.hits).toBe(1);
  });

  it('leaves Enter typed into a field to the field', () => {
    press(fixture.nativeElement.querySelector('.answer'));
    expect(fixture.componentInstance.hits).toBe(0);
  });

  it('leaves Enter on a focused control to that control', () => {
    press(fixture.nativeElement.querySelector('.action'));
    expect(fixture.componentInstance.hits).toBe(0);
  });

  it('ignores shortcuts from a page Ionic has hidden', () => {
    // Ionic hides a cached outlet page by adding this class (and aria-hidden).
    fixture.nativeElement.querySelector('.ion-page').classList.add('ion-page-hidden');
    press(document.body);
    expect(fixture.componentInstance.hits).toBe(0);
  });
});
