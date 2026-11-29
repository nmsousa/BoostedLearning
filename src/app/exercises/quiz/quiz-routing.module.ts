import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';

import { QuizPage } from './quiz.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [
  {
    path: '',
    component: QuizPage,
    canDeactivate: [UnsavedExitGuard],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class QuizPageRoutingModule {}
