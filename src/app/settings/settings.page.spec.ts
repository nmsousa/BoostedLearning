import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { ModalController } from '@ionic/angular/lazy';

import { SettingsPageModule } from './settings.module';
import { SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  let component: SettingsPage;
  let fixture: ComponentFixture<SettingsPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      // The page navigates to /home, so provide a matching route.
      imports: [
        SettingsPageModule,
        RouterModule.forRoot([{ path: 'home', children: [] }])
      ],
      providers: [{ provide: ModalController, useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) } }]
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
