import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { IonicModule } from '@ionic/angular/lazy';

import { FlipPageRoutingModule } from './flip-routing.module';
import { SharedModule } from '../../shared/shared.module';

import { FlipPage } from './flip.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    FlipPageRoutingModule,
    SharedModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
declarations: [FlipPage],
})
export class FlipPageModule {}
