import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Login } from './login';

const sessao = {
  accessToken: 't',
  expiresIn: 900,
  user: {
    id: 'u1',
    name: 'Ana',
    email: 'ana@exemplo.com',
    role: 'OWNER',
    fleet: { id: 'f1', name: 'Frota de Ana' },
  },
};

const esperar = () => new Promise((resolve) => setTimeout(resolve));

describe('Login', () => {
  let api: HttpTestingController;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    api = TestBed.inject(HttpTestingController);
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => api.verify());

  async function enviar(returnUrl?: string) {
    const fixture = TestBed.createComponent(Login);
    if (returnUrl) fixture.componentRef.setInput('returnUrl', returnUrl);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const [email, senha] = Array.from(el.querySelectorAll('input'));
    email.value = 'ana@exemplo.com';
    email.dispatchEvent(new Event('input'));
    senha.value = 'segredo123';
    senha.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    return fixture;
  }

  it('entra e volta para o returnUrl', async () => {
    await enviar('/alterar-senha');
    const req = api.expectOne('/api/auth/login');
    expect(req.request.body).toEqual({ email: 'ana@exemplo.com', password: 'segredo123' });
    req.flush(sessao);
    await esperar();
    expect(navegar).toHaveBeenCalledWith('/alterar-senha');
  });

  it('ignora returnUrl externo e vai para o painel', async () => {
    await enviar('//malicioso.com');
    api.expectOne('/api/auth/login').flush(sessao);
    await esperar();
    expect(navegar).toHaveBeenCalledWith('/painel');
  });

  it('mostra a mensagem fixa no 401', async () => {
    const fixture = await enviar();
    api
      .expectOne('/api/auth/login')
      .flush(
        { statusCode: 401, code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos' },
        { status: 401, statusText: 'Unauthorized' },
      );
    await esperar();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('E-mail ou senha inválidos');
    expect(fixture.nativeElement.textContent).not.toContain('Reenviar e-mail de confirmação');
  });

  it('no 403 oferece reenviar a confirmação', async () => {
    const fixture = await enviar();
    api.expectOne('/api/auth/login').flush(
      {
        statusCode: 403,
        code: 'EMAIL_NOT_CONFIRMED',
        message: 'Confirme seu e-mail antes de entrar',
      },
      { status: 403, statusText: 'Forbidden' },
    );
    await esperar();
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Confirme seu e-mail antes de entrar');

    const botao = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Reenviar e-mail de confirmação'),
    )!;
    botao.click();
    const req = api.expectOne('/api/auth/resend-confirmation');
    expect(req.request.body).toEqual({ email: 'ana@exemplo.com' });
    req.flush({ message: 'Se houver uma conta pendente, enviamos um novo link.' });
    await esperar();
    await fixture.whenStable();
    expect(el.textContent).toContain('Se houver uma conta pendente, enviamos um novo link.');
  });
});
