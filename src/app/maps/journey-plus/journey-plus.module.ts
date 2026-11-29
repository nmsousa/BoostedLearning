import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { IonicModule } from '@ionic/angular/lazy';

import { SharedModule } from '../../shared/shared.module';
import { JourneyPlusPage } from './journey-plus.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    SharedModule,
    RouterModule.forChild([{ path: '', component: JourneyPlusPage }]),
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
declarations: [JourneyPlusPage],
})
export class JourneyPlusPageModule {}
