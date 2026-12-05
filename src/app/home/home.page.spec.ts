import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { ModalController } from '@ionic/angular/lazy';

import { HomePageModule } from './home.module';
import { HomePage } from './home.page';

describe('HomePage', () => {
  let component: HomePage;
  let fixture: ComponentFixture<HomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomePageModule, RouterModule.forRoot([])],
      providers: [{ provide: ModalController, useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) } }]
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the Audio Builder level list', async () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.startAudioBuilder();

    expect(navigate).toHaveBeenCalledWith(['/practice'], { queryParams: { mode: 'audio-builder' } });
  });

  it('opens the Quiz Audio level list', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.startMode('quiz-audio');

    expect(navigate).toHaveBeenCalledWith(['/practice'], { queryParams: { mode: 'quiz-audio' } });
  });

  it('opens the Write+ level list', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.startBlanks('write');

    expect(navigate).toHaveBeenCalledWith(['/practice'], { queryParams: { mode: 'blanks', style: 'write' } });
  });
});
