import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BuilderPlusPage } from './builder-plus.page';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

const routes: Routes = [{ path: '', component: BuilderPlusPage, canDeactivate: [UnsavedExitGuard] }];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class BuilderPlusPageRoutingModule {}
