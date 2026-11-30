import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';

// Import IonicModule and IonicRouteStrategy from the legacy lazy bundle
import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';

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
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
