import { beforeEach, describe, expect, it } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';

import { PracticeLevelsPageModule } from './practice-levels.module';
import { PracticeLevelsPage } from './practice-levels.page';

describe('PracticeLevelsPage', () => {
  let component: PracticeLevelsPage;
  let fixture: ComponentFixture<PracticeLevelsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PracticeLevelsPageModule, RouterModule.forRoot([])]
    }).compileComponents();

    fixture = TestBed.createComponent(PracticeLevelsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Blanks header variant in sync with the chosen style', () => {
    component.mode = 'blanks';
    component.blanksStyle = 'plus';
    expect(component.modeLabel).toBe('Blanks+');
    component.blanksStyle = 'write';
    expect(component.modeLabel).toBe('Write+');
    component.blanksStyle = 'typed';
    expect(component.modeLabel).toBe('Write++');
    component.blanksStyle = null;
    expect(component.modeLabel).toBe('Blanks');
  });

  it('labels the standalone audio modes instead of falling back to Blanks', () => {
    component.mode = 'quiz-audio';
    expect(component.modeLabel).toBe('Quiz Audio');
    component.mode = 'audio-builder';
    expect(component.modeLabel).toBe('Audio Builder');
  });
});
