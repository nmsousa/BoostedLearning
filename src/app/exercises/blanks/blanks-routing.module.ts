import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { BlanksPage } from './blanks.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [
  {
    path: '',
    component: BlanksPage, canDeactivate: [UnsavedExitGuard],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BlanksPageRoutingModule {}
