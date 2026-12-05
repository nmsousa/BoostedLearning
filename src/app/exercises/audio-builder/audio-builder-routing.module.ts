import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { AudioBuilderPage } from './audio-builder.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [{ path: '', component: AudioBuilderPage, canDeactivate: [UnsavedExitGuard] }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AudioBuilderPageRoutingModule {}
