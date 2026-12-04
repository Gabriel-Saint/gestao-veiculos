import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  type ActivatedRouteSnapshot,
  provideRouter,
  type RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  const rodar = (url: string) =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
  });

  it('sem sessão redireciona para /login com returnUrl', () => {
    const resultado = rodar('/painel');
    expect(resultado).toBeInstanceOf(UrlTree);
    expect(String(resultado)).toBe('/login?returnUrl=%2Fpainel');
  });

  it('logado passa', async () => {
    const auth = TestBed.inject(AuthService);
    const login = auth.entrar('ana@exemplo.com', 'segredo123');
    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/login')
      .flush({
        accessToken: 't',
        expiresIn: 900,
        user: {
          id: 'u1',
          name: 'Ana',
          email: 'ana@exemplo.com',
          role: 'OWNER',
          fleet: { id: 'f1', name: 'Frota de Ana' },
        },
      });
    await login;

    expect(rodar('/painel')).toBe(true);
  });
});
