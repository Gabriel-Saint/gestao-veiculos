import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Deixa passar quem está logado; os demais vão para o login e voltam depois. */
export const authGuard: CanActivateFn = (_rota, estado) => {
  if (inject(AuthService).logado()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: estado.url } });
};
