import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AppDialogService } from '../services/app-dialog.service';
import { SessionService } from '../services/session.service';

/**
 * Guards /session: it only renders when a session is active. A direct load,
 * refresh or restore has no session, so redirect Home with a short toast instead
 * of rendering an empty "1 / 0" shell.
 */
export const sessionActiveGuard: CanActivateFn = async () => {
  const session = inject(SessionService);
  if (session.isActive()) return true;

  const router = inject(Router);
  const toast = inject(AppDialogService);
  const t = await toast.toast({
    message: 'No active session. Start one from Home.',
    duration: 2500,
    position: 'bottom',
  });
  void t.present();
  return router.createUrlTree(['/home']);
};
