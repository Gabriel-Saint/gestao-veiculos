import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  Router,
  type RouterStateSnapshot,
  type UrlTree,
} from '@angular/router';
import { provideRouter } from '@angular/router';
import type { Papel } from '../models/usuario.model';
import { AuthService, rotaInicial } from '../services/auth.service';
import { papelGuard } from './papel.guard';
import { signal, computed } from '@angular/core';

function rodar(papelDoUsuario: Papel, pedido: Papel) {
  const papel = signal<Papel | undefined>(papelDoUsuario);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: { papel, inicio: computed(() => rotaInicial(papel())) },
      },
    ],
  });
  return TestBed.runInInjectionContext(() =>
    papelGuard(pedido)({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
  );
}

describe('papelGuard', () => {
  it('deixa passar o papel certo', () => {
    expect(rodar('OWNER', 'OWNER')).toBe(true);
  });

  it('motorista em rota do dono vai para /meus-veiculos', () => {
    const r = rodar('DRIVER', 'OWNER') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/meus-veiculos');
  });

  it('dono em rota do motorista vai para /painel', () => {
    const r = rodar('OWNER', 'DRIVER') as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(r)).toBe('/painel');
  });
});
