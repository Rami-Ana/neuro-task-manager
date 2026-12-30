import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';
import { from, switchMap } from 'rxjs';

import { Auth } from '../services/auth';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  if (!req.url.startsWith(`${environment.apiUrl}/`)) {
    return next(req);
  }

  const auth = inject(Auth);

  return from(auth.getIdToken()).pipe(
    switchMap(token => {

      if (!token) {
        return next(req);
      }

      const authRequest = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      });

      return next(authRequest);
    })
  );
};