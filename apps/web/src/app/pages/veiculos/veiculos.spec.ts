import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { VeiculoResumo } from '../../models/veiculo.model';
import { Veiculos } from './veiculos';

registerLocaleData(localePt);

const veiculo = (over: Partial<VeiculoResumo>): VeiculoResumo => ({
  id: 'v1',
  plate: 'ABC1D23',
  plateDisplay: 'ABC1D23',
  model: 'Fiat Strada',
  year: 2022,
  currentKm: 45_000,
  documents: [],
  attention: null,
  ...over,
});

describe('Veiculos', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Veiculos],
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

  async function abrir(lista: VeiculoResumo[]) {
    const fixture = TestBed.createComponent(Veiculos);
    TestBed.tick();
    api.expectOne('/api/vehicles').flush(lista);
    await fixture.whenStable();
    return fixture;
  }

  it('lista vazia convida a cadastrar o primeiro veículo', async () => {
    const fixture = await abrir([]);
    expect(fixture.nativeElement.textContent).toContain('Cadastrar o primeiro veículo');
  });

  it('mostra placa formatada, km em pt-BR e o destaque de vencimento', async () => {
    const fixture = await abrir([
      veiculo({
        plate: 'ABC1234',
        plateDisplay: 'ABC-1234',
        model: 'Gol',
        currentKm: 120_500,
        attention: { type: 'IPVA', dueDate: '2026-12-03', status: 'OVERDUE', days: -1 },
      }),
    ]);
    const texto = fixture.nativeElement.textContent;

    expect(texto).toContain('ABC-1234');
    expect(texto).toContain('120.500');
    expect(texto).toContain('IPVA');
    expect(texto).toContain('venceu há 1 dia');
  });

  it('busca por placa (com ou sem hífen) ou modelo, sem acento', async () => {
    const fixture = await abrir([
      veiculo({ id: '1', plate: 'ABC1234', plateDisplay: 'ABC-1234', model: 'Gol' }),
      veiculo({ id: '2', plate: 'XYZ9A87', plateDisplay: 'XYZ9A87', model: 'Caminhão Baú' }),
    ]);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const linhas = () => fixture.nativeElement.querySelectorAll('tr.linha').length;

    input.value = 'abc-12';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(linhas()).toBe(1);

    input.value = 'caminhao';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(linhas()).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('XYZ9A87');
  });
});
