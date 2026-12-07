import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SharedModule } from '../shared/shared.module';
import { GamesRoutingModule } from './games-routing.module';
import { InkRushPage } from './ink-rush/ink-rush.page';
import { FourCornersPage } from './four-corners/four-corners.page';
import { ConstellationPage } from './constellation/constellation.page';

/**
 * The Playroom: three purpose-built games that share the existing decks,
 * levels and progress namespaces (Write, Quiz and Match respectively).
 */
@NgModule({
  declarations: [InkRushPage, FourCornersPage, ConstellationPage],
  imports: [SharedModule, FormsModule, GamesRoutingModule],
})
export class GamesModule {}
