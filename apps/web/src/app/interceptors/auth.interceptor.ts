import { HttpErrorResponse, type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Rotas de `/api/auth` que exigem o access token; as demais são públicas ou usam o cookie. */
const AUTH_PROTEGIDAS = ['/api/auth/me', '/api/auth/change-password'];

function precisaDeToken(url: string): boolean {
  if (!url.startsWith('/api/')) return false;
  if (!url.startsWith('/api/auth/')) return true;
  return AUTH_PROTEGIDAS.some((rota) => url.startsWith(rota));
}

function comToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/**
 * Anexa o Bearer nas chamadas da API. Num 401, renova a sessão uma vez (compartilhada entre
 * chamadas simultâneas) e repete; se a renovação falhar, manda para o login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!precisaDeToken(req.url)) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);

  return next(comToken(req, auth.token)).pipe(
    catchError((erro: unknown) => {
      if (!(erro instanceof HttpErrorResponse) || erro.status !== 401) {
        return throwError(() => erro);
      }
      return from(
        auth.renovar().then(
          () => true,
          () => false,
        ),
      ).pipe(
        switchMap((renovou) => {
          if (!renovou) {
            void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
            return throwError(() => erro);
          }
          return next(comToken(req, auth.token));
        }),
      );
    }),
  );
};
