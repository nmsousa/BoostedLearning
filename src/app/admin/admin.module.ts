import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
// Import IonicModule from the legacy lazy bundle to maintain compatibility
import { IonicModule } from '@ionic/angular/lazy';

// Duplicate import removed: only one IonicModule import is needed

import { AdminPageRoutingModule } from './admin-routing.module';
import { SharedModule } from '../shared/shared.module';

import { AdminPage } from './admin.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    AdminPageRoutingModule,
    SharedModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
    declarations: [AdminPage],
})
export class AdminPageModule {}
