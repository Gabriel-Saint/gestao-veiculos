import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import type { Papel } from '../models/usuario.model';
import { AuthService } from '../services/auth.service';

/** Só deixa passar o papel pedido; os demais vão para a tela inicial do próprio papel. */
export function papelGuard(papel: Papel): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    return auth.papel() === papel ? true : inject(Router).parseUrl(auth.inicio());
  };
}
