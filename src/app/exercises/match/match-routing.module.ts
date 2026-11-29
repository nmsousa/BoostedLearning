import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { MatchPage } from './match.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [
  {
    path: '',
    component: MatchPage,
    canDeactivate: [UnsavedExitGuard],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class MatchPageRoutingModule {}
