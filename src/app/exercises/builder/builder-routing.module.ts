import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BuilderPage } from './builder.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [{ path: '', component: BuilderPage, canDeactivate: [UnsavedExitGuard] }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BuilderPageRoutingModule {}
