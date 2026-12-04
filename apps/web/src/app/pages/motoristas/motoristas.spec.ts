import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Motorista } from '../../models/motorista.model';
import { Motoristas } from './motoristas';

registerLocaleData(localePt);

const motorista = (over: Partial<Motorista>): Motorista => ({
  id: crypto.randomUUID(),
  name: 'Carlos',
  email: 'carlos@exemplo.com',
  status: 'ACTIVE',
  cnh: { number: '12345678901', dueDate: '2028-05-10', status: 'OK', days: 523 },
  vehicles: [],
  ...over,
});

describe('Motoristas', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
      ],
    });
    api = TestBed.inject(HttpTestingController);
  });
  afterEach(() => api.verify());

  async function abrir(lista: Motorista[]) {
    const fixture = TestBed.createComponent(Motoristas);
    TestBed.tick();
    api.expectOne('/api/drivers').flush(lista);
    await fixture.whenStable();
    return fixture;
  }

  it('mostra situação, placas e destaca a CNH vencida ou vencendo', async () => {
    const fixture = await abrir([
      motorista({
        name: 'Bia',
        email: 'bia@exemplo.com',
        status: 'PENDING',
        cnh: { number: '1', dueDate: '2026-12-03', status: 'OVERDUE', days: -1 },
      }),
      motorista({
        cnh: { number: '2', dueDate: '2026-12-14', status: 'DUE_SOON', days: 10 },
        vehicles: [{ id: 'v1', plate: 'ABC1D23', plateDisplay: 'ABC1D23', model: 'Strada' }],
      }),
      motorista({
        name: 'Dani',
        email: 'dani@exemplo.com',
        cnh: { number: '3', dueDate: '2026-12-04', status: 'DUE_SOON', days: 0 },
      }),
      motorista({ name: 'Edu', email: 'edu@exemplo.com' }),
    ]);
    const linhas = [...fixture.nativeElement.querySelectorAll('tr.linha')].map(
      (tr: Element) => tr.textContent ?? '',
    );

    expect(linhas[0]).toContain('Pendente');
    expect(linhas[0]).toContain('venceu há 1 dia');
    expect(linhas[1]).toContain('vence em 10 dias');
    expect(linhas[1]).toContain('ABC1D23');
    expect(linhas[2]).toContain('vence hoje');
    expect(linhas[3]).toContain('10/05/2028');
    expect(linhas[3]).not.toContain('CNH ·');
  });

  it('busca por nome ou e-mail sem acento', async () => {
    const fixture = await abrir([
      motorista({ name: 'João' }),
      motorista({ name: 'Bia', email: 'bia@exemplo.com' }),
    ]);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    input.value = 'joao';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('tr.linha')).toHaveLength(1);

    input.value = 'BIA@';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('tr.linha').textContent).toContain('Bia');
  });

  it('frota sem motoristas mostra o convite', async () => {
    const fixture = await abrir([]);
    expect(fixture.nativeElement.textContent).toContain('Sua frota ainda não tem motoristas.');
  });
});
