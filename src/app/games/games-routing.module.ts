import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InkRushPage } from './ink-rush/ink-rush.page';
import { FourCornersPage } from './four-corners/four-corners.page';
import { ConstellationPage } from './constellation/constellation.page';

const routes: Routes = [
  { path: 'ink-rush/:id', component: InkRushPage },
  { path: 'four-corners/:id', component: FourCornersPage },
  { path: 'constellation/:id', component: ConstellationPage },
  { path: '', redirectTo: 'ink-rush', pathMatch: 'full' },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class GamesRoutingModule {}
