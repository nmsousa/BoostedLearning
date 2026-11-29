import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { UnsavedExitGuard } from '../../guards/unsaved-exit.guard';

import { SharedModule } from '../../shared/shared.module';
import { MixPage } from './mix.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    SharedModule,
    RouterModule.forChild([{ path: '', component: MixPage, canDeactivate: [UnsavedExitGuard] }]),
  ],
  declarations: [MixPage],
})
export class MixPageModule {}
