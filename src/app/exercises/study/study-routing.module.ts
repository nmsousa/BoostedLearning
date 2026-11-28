import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [
  {
    path: '',
    component: StudyPage,
    canDeactivate: [UnsavedExitGuard]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class StudyPageRoutingModule {}
