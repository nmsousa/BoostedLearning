import { inject, Injectable } from '@angular/core';
import { CanDeactivate } from '@angular/router';
import { StudyPage } from '../exercises/study/study.page';
import { ExitConfirmService } from '../services/exit-confirm.service';

/** Minimal contract the guard needs from an exercise page. Write (StudyPage)
 *  uses its own `endStudy()` contract; every other mode (Quiz, Match, Mix,
 *  Builder, Builder+, Blanks) uses the shared ExitConfirmService instead. */
interface GuardablePage {
  // Write (StudyPage) contract.
  endStudy?: () => void;
  hasNothingToLose?: boolean;
  endStudyAlertOpen?: boolean;
  // Shared contract (all modes): committed to leaving.
  leaving?: boolean;
  // Non-Write contract: mid-session progress worth confirming.
  hasProgress?: boolean;
  /** Non-Write contract: show the shared "lose progress?" confirm on the page. */
  confirmExit?: () => void;
}

@Injectable({ providedIn: 'root' })
export class UnsavedExitGuard implements CanDeactivate<StudyPage> {
  private exitConfirm = inject(ExitConfirmService);

  canDeactivate(component: StudyPage): boolean {
    const page = component as unknown as GuardablePage | null;

    // ── Write (StudyPage) branch — unchanged contract ────────────────────────
    if (typeof page?.endStudy === 'function') {
      // Only Write (StudyPage) implements this contract. Every other game mode
      // (Quiz, Match, Mix, Builder, Builder+, Blanks) has NO endStudy().
      const study = component as StudyPage;

      // If the study has no progress to lose, allow navigation.
      if (study['hasNothingToLose']) {
        return true;
      }

      // If navigation is already in progress, allow it.
      if (study['leaving']) {
        return true;
      }

      // Prevent multiple confirmations by checking an open flag.
      if (study['endStudyAlertOpen']) {
        return false;
      }

      // Trigger the existing endStudy logic which shows the modal and blocks.
      study.endStudy();
      return false;
    }

    // ── Non-Write modes (Quiz, Match, Mix, Builder, Builder+, Blanks) ───────
    if (!page) {
      // No component (nothing to protect) — allow.
      return true;
    }

    // Navigation already committed (page set leaving=true before navigating).
    if (page.leaving) {
      return true;
    }

    // Nothing to lose — allow the leave.
    if (!page.hasProgress) {
      return true;
    }

    // The shared confirm is already on screen — never navigate under it. The
    // confirm's own handlers (cancel/End, or the back-interceptor) drive the
    // leave from here.
    if (this.exitConfirm.isOpen) {
      return false;
    }

    // Show the shared "lose progress?" confirm on the page and block the
    // navigation — same rule as Write. If the page doesn't expose the contract
    // we don't model, fall back to allowing the leave.
    if (typeof page.confirmExit === 'function') {
      page.confirmExit();
      return false;
    }

    return true;
  }
}
