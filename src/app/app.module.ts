import { NgModule, inject, provideAppInitializer } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';
import { ErrorHandler } from '@angular/core';

// Import IonicModule and IonicRouteStrategy from the legacy lazy bundle
import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { ReportingErrorHandler } from './services/error-reporter.service';
import { ContentService } from './services/content.service';
import { SettingsService } from './services/settings.service';
import { loadCatalog } from '../services/i18n';

@NgModule({
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
declarations: [AppComponent],
  // `hardwareBackButton: false` is deliberate: AppComponent owns the Android
  // back press (see registerHardwareBackButton). If Ionic's own hardware-back
  // handling stays enabled, its NavController ALSO pops the route on every
  // press — in parallel with our handler — so a mid-exercise back popped the
  // page while our confirm opened on top of it. Disabling Ionic's handler
  // leaves exactly one owner and removes that race everywhere.
  imports: [BrowserModule, IonicModule.forRoot({ hardwareBackButton: false }), AppRoutingModule],
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: ErrorHandler, useClass: ReportingErrorHandler },
    // The active language catalog and the curriculum data live in their own
    // chunks now. Load both before the first render so every synchronous
    // `t()` / content getter already has its data and no key or lesson
    // flashes as missing on a cold start.
    provideAppInitializer(() => {
      const settings = inject(SettingsService);
      const content = inject(ContentService);
      return Promise.all([
        loadCatalog(settings.appLanguage()).catch(() => undefined),
        content.initialize().catch(() => undefined),
      ]);
    }),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
