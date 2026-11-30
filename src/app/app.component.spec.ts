import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';
import { AppModule } from './app.module';

describe('AppComponent', () => {

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppModule],
    }).compileComponents();
  });

  it('should create the app', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
    // AppComponent kicks off a lazy `import('./icons')`. Await that same module
    // here so it settles before jsdom is torn down — otherwise Vitest reports
    // an unhandled rejection from the import resolving after teardown.
    await import('./icons');
  });

});
