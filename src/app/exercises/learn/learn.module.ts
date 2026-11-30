import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { IonicModule } from '@ionic/angular/lazy';

import { SharedModule } from '../../shared/shared.module';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';
import { LearnPage } from './learn.page';

@NgModule({
  imports: [
    CommonModule,
    IonicModule,
    SharedModule,
    RouterModule.forChild([{ path: '', component: LearnPage, canDeactivate: [UnsavedExitGuard] }]),
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
declarations: [LearnPage],
})
export class LearnPageModule {}
