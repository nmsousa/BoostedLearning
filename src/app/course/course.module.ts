import { NgModule } from '@angular/core';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Import IonicModule from the legacy lazy bundle for consistency
import { IonicModule } from '@ionic/angular/lazy';

import { CoursePageRoutingModule } from './course-routing.module';

import { CoursePage } from './course.page';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    CoursePageRoutingModule
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
declarations: [CoursePage]
})
export class CoursePageModule {}
