import { Injectable } from '@angular/core';
import { CanDeactivate } from '@angular/router';
import { StudyPage } from '../exercises/study/study.page';

@Injectable({ providedIn: 'root' })
export class UnsavedExitGuard implements CanDeactivate<StudyPage> {
  canDeactivate(component: StudyPage): boolean | Promise<boolean> {
    // Only Write (StudyPage) implements this contract. Every other game mode
    // (Quiz, Match, Mix, Builder, Builder+, Blanks…) has NO endStudy() — those
    // pages run their own "lose progress?" confirmation (ExitConfirmService)
    // from their header X / hardware back BEFORE navigating, so by the time
    // this guard runs their navigation is already user-approved. Let it through:
    // calling endStudy() on them would throw (the method doesn't exist), the
    // router would cancel the navigation, and the symptom was "the confirm
    // popup closes but the page never leaves" in every non-Write mode.
    if (typeof component?.endStudy !== 'function') {
      return true;
    }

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
