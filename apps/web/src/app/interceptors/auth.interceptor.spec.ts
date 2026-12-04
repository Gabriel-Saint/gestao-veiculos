import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import type { Sessao } from '../models/usuario.model';
import { AuthService } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

const sessao = (accessToken: string): Sessao => ({
  accessToken,
  expiresIn: 900,
  user: {
    id: 'u1',
    name: 'Ana',
    email: 'ana@exemplo.com',
    role: 'OWNER',
    fleet: { id: 'f1', name: 'Frota de Ana' },
  },
});

const esperar = () => new Promise((resolve) => setTimeout(resolve));

describe('authInterceptor', () => {
  let http: HttpClient;
  let api: HttpTestingController;
  let auth: AuthService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    http = TestBed.inject(HttpClient);
    api = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);

    const login = auth.entrar('ana@exemplo.com', 'segredo123');
    api.expectOne('/api/auth/login').flush(sessao('token-1'));
    await login;
  });

  afterEach(() => api.verify());

  it('anexa o Bearer nas rotas protegidas', async () => {
    const resposta = firstValueFrom(http.get('/api/vehicles'));
    const req = api.expectOne('/api/vehicles');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-1');
    req.flush([]);
    await resposta;

    const me = firstValueFrom(http.get('/api/auth/me'));
    const reqMe = api.expectOne('/api/auth/me');
    expect(reqMe.request.headers.get('Authorization')).toBe('Bearer token-1');
    reqMe.flush({});
    await me;
  });

  it('não anexa o Bearer nas rotas públicas de auth', async () => {
    const resposta = firstValueFrom(http.post('/api/auth/register', {}));
    const req = api.expectOne('/api/auth/register');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ message: 'ok' });
    await resposta;
  });

  it('num 401 renova uma única vez para chamadas simultâneas e repete as duas', async () => {
    const a = firstValueFrom(http.get('/api/a'));
    const b = firstValueFrom(http.get('/api/b'));
    api.expectOne('/api/a').flush({}, { status: 401, statusText: 'Unauthorized' });
    api.expectOne('/api/b').flush({}, { status: 401, statusText: 'Unauthorized' });
    await esperar();

    api.expectOne('/api/auth/refresh').flush(sessao('token-2'));
    await esperar();

    const repetidaA = api.expectOne('/api/a');
    const repetidaB = api.expectOne('/api/b');
    expect(repetidaA.request.headers.get('Authorization')).toBe('Bearer token-2');
    expect(repetidaB.request.headers.get('Authorization')).toBe('Bearer token-2');
    repetidaA.flush('A');
    repetidaB.flush('B');
    expect(await a).toBe('A');
    expect(await b).toBe('B');
  });

  it('se a renovação falhar, limpa a sessão e vai para o login com returnUrl', async () => {
    const router = TestBed.inject(Router);
    const navegar = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const resposta = firstValueFrom(http.get('/api/a'));
    api.expectOne('/api/a').flush({}, { status: 401, statusText: 'Unauthorized' });
    await esperar();
    api
      .expectOne('/api/auth/refresh')
      .flush({ code: 'INVALID_SESSION' }, { status: 401, statusText: 'Unauthorized' });

    await expect(resposta).rejects.toMatchObject({ status: 401 });
    expect(auth.logado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/' } });
  });
});
