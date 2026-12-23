import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { Session } from '../services/session';

export const guestGuard: CanActivateFn = async () => {
  const auth = inject(Auth);
  const session = inject(Session);
  const router = inject(Router);

  const user = await auth.getAuthenticatedUser();

  if (user && session.isSynchronized(user.uid)) {
    return router.createUrlTree(['/home']);
  }

  return true;
};
