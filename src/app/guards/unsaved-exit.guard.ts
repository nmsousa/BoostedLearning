import { Injectable } from '@angular/core';
import { CanDeactivate } from '@angular/router';
import { StudyPage } from '../exercises/study/study.page';

@Injectable({ providedIn: 'root' })
export class UnsavedExitGuard implements CanDeactivate<StudyPage> {
  canDeactivate(component: StudyPage): boolean | Promise<boolean> {
    // If the study has no progress to lose, allow navigation.
    if (component['hasNothingToLose']) {
      return true;
    }

    // If navigation is already in progress, allow it.
    if (component['leaving']) {
      return true;
    }

    // Prevent multiple confirmations by checking an open flag.
    if (component['endStudyAlertOpen']) {
      return false;
    }

    // Trigger the existing endStudy logic which shows the modal and navigates.
    component.endStudy();
    return false;
  }
}
