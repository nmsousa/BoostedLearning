import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular/lazy';
import { AudioBuilderPageRoutingModule } from './audio-builder-routing.module';
import { SharedModule } from '../../shared/shared.module';
import { AudioBuilderPage } from './audio-builder.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    AudioBuilderPageRoutingModule,
    SharedModule,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  declarations: [AudioBuilderPage],
})
export class AudioBuilderPageModule {}
