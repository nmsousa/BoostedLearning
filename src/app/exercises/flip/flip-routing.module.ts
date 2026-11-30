import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { FlipPage } from './flip.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [
  {
    path: '',
    component: FlipPage,
    canDeactivate: [UnsavedExitGuard],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class FlipPageRoutingModule {}
