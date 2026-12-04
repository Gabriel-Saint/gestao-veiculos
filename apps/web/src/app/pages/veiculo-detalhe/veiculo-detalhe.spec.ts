import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { Component, input, LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import type { Papel } from '../../models/usuario.model';
import type { VeiculoDetalhe as Detalhe } from '../../models/veiculo.model';
import { AuthService } from '../../services/auth.service';
import { PlanosManutencao } from '../../components/planos-manutencao/planos-manutencao';
import { VeiculoDetalhe } from './veiculo-detalhe';

/** O cartão de manutenção tem os próprios testes. */
@Component({ selector: 'app-planos-manutencao', template: '' })
class PlanosFalsos {
  readonly veiculoId = input<string>();
  readonly kmAtual = input<number>();
}

registerLocaleData(localePt);

const ID = '00000000-0000-4000-8000-000000000001';
const ana = { id: 'u1', name: 'Ana' };
const detalhe = (over: Partial<Detalhe> = {}): Detalhe => ({
  id: ID,
  plate: 'ABC1D23',
  plateDisplay: 'ABC1D23',
  model: 'Fiat Strada',
  year: 2022,
  currentKm: 45_350,
  documents: [
    { type: 'LICENSING', dueDate: null, status: 'NOT_SET', days: null },
    { type: 'IPVA', dueDate: '2026-12-03', status: 'OVERDUE', days: -1 },
    { type: 'INSURANCE', dueDate: '2026-12-14', status: 'DUE_SOON', days: 10 },
  ],
  attention: { type: 'IPVA', dueDate: '2026-12-03', status: 'OVERDUE', days: -1 },
  createdAt: '2026-12-04T15:00:00.000Z',
  updatedAt: '2026-12-04T15:00:00.000Z',
  readings: {
    items: [
      { km: 45_350, readAt: '2026-12-04T16:00:00.000Z', author: ana },
      { km: 45_000, readAt: '2026-12-04T15:00:00.000Z', author: ana },
    ],
    nextBeforeKm: 45_000,
  },
  drivers: [{ id: 'd1', name: 'Carlos' }],
  ...over,
});

const esperar = () => new Promise((r) => setTimeout(r));

describe('VeiculoDetalhe', () => {
  let api: HttpTestingController;
  const papel = signal<Papel | undefined>('OWNER');

  beforeEach(() => {
    papel.set('OWNER');
    TestBed.configureTestingModule({
      imports: [VeiculoDetalhe],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
        { provide: AuthService, useValue: { papel } },
      ],
    });
    TestBed.overrideComponent(VeiculoDetalhe, {
      remove: { imports: [PlanosManutencao] },
      add: { imports: [PlanosFalsos] },
    });
    api = TestBed.inject(HttpTestingController);
  });

  afterEach(() => api.verify());

  async function abrir(resposta: Detalhe | 'nao-existe' = detalhe()) {
    const fixture = TestBed.createComponent(VeiculoDetalhe);
    fixture.componentRef.setInput('id', ID);
    TestBed.tick();
    const req = api.expectOne(`/api/vehicles/${ID}`);
    if (resposta === 'nao-existe') {
      req.flush({ code: 'VEHICLE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    } else {
      req.flush(resposta);
    }
    await fixture.whenStable();
    return fixture;
  }

  it('mostra dados, vencimentos com estado e histórico com autor', async () => {
    const texto = (await abrir()).nativeElement.textContent;

    expect(texto).toContain('ABC1D23');
    expect(texto).toContain('Atual: 45.350 km');
    expect(texto).toContain('venceu há 1 dia');
    expect(texto).toContain('vence em 10 dias');
    expect(texto).toContain('Ana');
    expect(texto).toContain('Mínimo 45.351 km');
  });

  it('registra leitura e recarrega o detalhe', async () => {
    const fixture = await abrir();
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector<HTMLInputElement>('form.leitura input')!;
    input.value = '46000';
    input.dispatchEvent(new Event('input'));
    el.querySelector('form.leitura')!.dispatchEvent(new Event('submit'));

    const req = api.expectOne(`/api/vehicles/${ID}/odometer`);
    expect(req.request.body).toEqual({ km: 46_000 });
    req.flush({ km: 46_000, readAt: '2026-12-04T17:00:00.000Z', author: ana });
    await esperar();
    TestBed.tick();
    api.expectOne(`/api/vehicles/${ID}`).flush(detalhe({ currentKm: 46_000 }));
    await fixture.whenStable();
    expect(el.textContent).toContain('Atual: 46.000 km');
  });

  it('leitura menor que a atual é barrada no formulário, sem chamar a API', async () => {
    const fixture = await abrir();
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector<HTMLInputElement>('form.leitura input')!;
    input.value = '45000';
    input.dispatchEvent(new Event('input'));
    el.querySelector('form.leitura')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    api.expectNone(`/api/vehicles/${ID}/odometer`);
    expect(el.textContent).toContain('Deve ser maior que a atual (45.350 km)');
  });

  it('mostra o erro 422 quando outra leitura chegou antes', async () => {
    const fixture = await abrir();
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector<HTMLInputElement>('form.leitura input')!;
    input.value = '45400';
    input.dispatchEvent(new Event('input'));
    el.querySelector('form.leitura')!.dispatchEvent(new Event('submit'));

    api.expectOne(`/api/vehicles/${ID}/odometer`).flush(
      {
        code: 'KM_NOT_INCREASING',
        message: 'A quilometragem deve ser maior que a atual (45.500 km)',
      },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    await esperar();
    await fixture.whenStable();
    expect(el.textContent).toContain('A quilometragem deve ser maior que a atual (45.500 km)');
  });

  it('"Ver mais" busca a próxima página pelo cursor', async () => {
    const fixture = await abrir();
    const el: HTMLElement = fixture.nativeElement;
    const botao = [...el.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ver mais'),
    )!;
    botao.click();

    api
      .expectOne(
        (r) => r.url === `/api/vehicles/${ID}/odometer` && r.params.get('beforeKm') === '45000',
      )
      .flush({
        items: [{ km: 44_000, readAt: '2026-12-01T10:00:00.000Z', author: ana }],
        nextBeforeKm: null,
      });
    await esperar();
    await fixture.whenStable();
    expect(el.textContent).toContain('44.000 km');
    expect(el.textContent).not.toContain('Ver mais');
  });

  it('excluir pede confirmação, apaga e volta para a lista', async () => {
    const fixture = await abrir();
    const dialog = TestBed.inject(MatDialog);
    const abrirDialogo = vi
      .spyOn(dialog, 'open')
      .mockReturnValue({ afterClosed: () => of(true) } as ReturnType<MatDialog['open']>);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const el: HTMLElement = fixture.nativeElement;
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Excluir'))!.click();
    await esperar();

    expect(abrirDialogo).toHaveBeenCalledWith(expect.anything(), { data: { placa: 'ABC1D23' } });
    const req = api.expectOne(`/api/vehicles/${ID}`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    await esperar();
    expect(navegar).toHaveBeenCalledWith('/veiculos');
  });

  it('404 mostra "Veículo não encontrado" com link para a lista', async () => {
    const fixture = await abrir('nao-existe');
    expect(fixture.nativeElement.textContent).toContain('Veículo não encontrado');
    expect(fixture.nativeElement.querySelector('a[href="/veiculos"]')).not.toBeNull();
  });

  it('dono vê os motoristas atribuídos', async () => {
    const el: HTMLElement = (await abrir()).nativeElement;
    expect(el.textContent).toContain('Motoristas');
    expect(el.textContent).toContain('Carlos');
    expect(el.querySelector('app-planos-manutencao')).toBeTruthy();
  });

  it('motorista não vê editar, excluir, vencimentos nem motoristas e volta para "Meus veículos"', async () => {
    papel.set('DRIVER');
    const { drivers: _, ...semMotoristas } = detalhe();
    const el: HTMLElement = (await abrir(semMotoristas as Detalhe)).nativeElement;
    expect(el.textContent).toContain('Atual: 45.350 km');
    expect(el.textContent).toContain('Registrar leitura');
    expect(el.textContent).not.toContain('Editar');
    expect(el.textContent).not.toContain('Excluir');
    expect(el.textContent).not.toContain('Vencimentos');
    expect(el.textContent).not.toContain('Motoristas');
    expect(el.querySelector('app-planos-manutencao')).toBeNull();
    expect(el.querySelector('a.voltar')!.getAttribute('href')).toBe('/meus-veiculos');
  });
});
