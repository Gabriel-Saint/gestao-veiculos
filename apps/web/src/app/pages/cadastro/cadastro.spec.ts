import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Cadastro } from './cadastro';

const esperar = () => new Promise((resolve) => setTimeout(resolve));

describe('Cadastro', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Cadastro],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    api = TestBed.inject(HttpTestingController);
  });
  afterEach(() => api.verify());

  function preencher(el: HTMLElement, valores: Record<string, string>) {
    for (const [nome, valor] of Object.entries(valores)) {
      const input = el.querySelector<HTMLInputElement>(`input[formcontrolname="${nome}"]`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
    }
  }

  it('tem um único h1, 4 campos, sem confirmação de senha e link "Entrar" abaixo do botão', async () => {
    const fixture = TestBed.createComponent(Cadastro);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect([...el.querySelectorAll('h1')].map((h) => h.textContent?.trim())).toEqual([
      'Criar conta',
    ]);
    expect(el.querySelector('.auth-sub')?.textContent).toContain('Comece a gerenciar sua frota');
    expect(el.querySelectorAll('input')).toHaveLength(4);
    expect(el.textContent).not.toContain('Confirme a senha');
    expect(el.textContent).toContain('Nome completo');
    expect(el.textContent).toContain('Nome da empresa');
    expect(el.querySelector('.auth-rodape')?.textContent).toContain('Já tem uma conta? Entrar');
  });

  it('envia nome, empresa (sem espaços nas pontas), e-mail e senha; mostra o carregamento', async () => {
    const fixture = TestBed.createComponent(Cadastro);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    preencher(el, {
      name: 'Ana Souza',
      fleetName: '  Transportes Silva ',
      email: 'ana@exemplo.com',
    });
    const senha = el.querySelector<HTMLInputElement>('app-campo-senha input')!;
    senha.value = 'segredo123';
    senha.dispatchEvent(new Event('input'));

    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await esperar();
    fixture.detectChanges();

    const botao = el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(botao.disabled).toBe(true);
    expect(botao.textContent).toContain('Criando conta…');
    expect(botao.querySelector('mat-spinner')).toBeTruthy();

    const req = api.expectOne('/api/auth/register');
    expect(req.request.body).toEqual({
      name: 'Ana Souza',
      fleetName: 'Transportes Silva',
      email: 'ana@exemplo.com',
      password: 'segredo123',
    });
    req.flush({ message: 'ok' }, { status: 202, statusText: 'Accepted' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Enviamos um link de confirmação para ana@exemplo.com');
  });

  it('empresa só com espaços não envia', async () => {
    const fixture = TestBed.createComponent(Cadastro);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    preencher(el, { name: 'Ana', fleetName: '   ', email: 'ana@exemplo.com' });
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(el.textContent).toContain('Informe o nome da empresa');
  });
});
