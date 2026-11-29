// Re-export IonicModule from the lazy path to satisfy Angular compiler
// when the package exports it only under the lazy entry.
// This file simply forwards the import to avoid changing many modules.
import { IonicModule } from '@ionic/angular/lazy';
export { IonicModule };