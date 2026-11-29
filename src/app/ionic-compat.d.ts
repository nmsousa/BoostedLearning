// Compatibility shim for Ionic Angular imports.
// The @ionic/angular package used in this project does not expose
// the IonicModule and IonicRouteStrategy types directly. The legacy
// lazy bundle (`@ionic/angular/lazy`) still re‑exports these
// symbols. Importing from the lazy bundle works at runtime, but the
// TypeScript compiler does not recognize the symbols when the
// application imports from '@ionic/angular'. This file tells the
// compiler that when code imports from '@ionic/angular', it should
// treat those imports as coming from the lazy bundle.

declare module '@ionic/angular' {
  export * from '@ionic/angular/lazy';
}