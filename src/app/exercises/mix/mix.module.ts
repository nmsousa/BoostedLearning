import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';
import { IonicModule } from '@ionic/angular/lazy';

import { SharedModule } from '../../shared/shared.module';
import { MixPage } from './mix.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    SharedModule,
    RouterModule.forChild([{ path: '', component: MixPage, canDeactivate: [UnsavedExitGuard] }]),
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
declarations: [MixPage],
})
export class MixPageModule {}
