import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { AceitarConvite } from './aceitar-convite';

const esperar = () => new Promise((r) => setTimeout(r));
const sessao = {
  accessToken: 'at',
  expiresIn: 900,
  user: {
    id: 'u1',
    name: 'Carlos',
    email: 'c@x.com',
    role: 'DRIVER',
    fleet: { id: 'f', name: 'Frota da Ana' },
  },
};

describe('AceitarConvite', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    api = TestBed.inject(HttpTestingController);
  });
  afterEach(() => api.verify());

  async function abrir(token?: string) {
    const fixture = TestBed.createComponent(AceitarConvite);
    if (token) fixture.componentRef.setInput('token', token);
    TestBed.tick();
    await esperar();
    return fixture;
  }

  it('mostra nome e frota, define a senha e entra em "Meus veículos"', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const fixture = await abrir('abc');
    const info = api.expectOne('/api/auth/invite-info');
    expect(info.request.body).toEqual({ token: 'abc' });
    info.flush({ name: 'Carlos', fleetName: 'Frota da Ana' });
    await esperar();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Carlos');
    expect(el.textContent).toContain('Frota da Ana');

    for (const input of el.querySelectorAll<HTMLInputElement>('input')) {
      input.value = 'segredo123';
      input.dispatchEvent(new Event('input'));
    }
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    const aceite = api.expectOne('/api/auth/accept-invite');
    expect(aceite.request.body).toEqual({ token: 'abc', password: 'segredo123' });
    aceite.flush(sessao);
    await esperar();

    expect(TestBed.inject(AuthService).papel()).toBe('DRIVER');
    expect(navegar).toHaveBeenCalledWith('/meus-veiculos');
  });

  it('link recusado mostra a mensagem do dono da frota', async () => {
    const fixture = await abrir('velho');
    api
      .expectOne('/api/auth/invite-info')
      .flush({ code: 'INVALID_TOKEN' }, { status: 400, statusText: 'Bad Request' });
    await esperar();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain(
      'Link inválido ou expirado. Peça um novo ao dono da frota.',
    );
  });

  it('sem token já mostra o link inválido, sem chamar a API', async () => {
    const fixture = await abrir();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Link inválido');
  });
});
