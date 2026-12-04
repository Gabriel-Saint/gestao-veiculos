import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { VeiculoDetalhe } from '../../models/veiculo.model';
import { VeiculoForm } from './veiculo-form';

registerLocaleData(localePt);

const ID = '00000000-0000-4000-8000-000000000001';
const detalhe: VeiculoDetalhe = {
  id: ID,
  plate: 'ABC1234',
  plateDisplay: 'ABC-1234',
  model: 'Gol',
  year: 2015,
  currentKm: 120_000,
  documents: [
    { type: 'LICENSING', dueDate: null, status: 'NOT_SET', days: null },
    { type: 'IPVA', dueDate: '2027-01-10', status: 'OK', days: 37 },
    { type: 'INSURANCE', dueDate: null, status: 'NOT_SET', days: null },
  ],
  attention: null,
  createdAt: '2026-12-04T15:00:00.000Z',
  updatedAt: '2026-12-04T15:00:00.000Z',
  readings: { items: [], nextBeforeKm: null },
};

const esperar = () => new Promise((r) => setTimeout(r));

describe('VeiculoForm', () => {
  let api: HttpTestingController;
  let navegar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VeiculoForm],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: 'pt-BR' },
      ],
    });
    api = TestBed.inject(HttpTestingController);
    navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => api.verify());

  function preencher(el: HTMLElement, campo: string, valor: string) {
    const input = el.querySelector<HTMLInputElement>(`input[formcontrolname="${campo}"]`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  }

  it('cadastra e vai para o detalhe do veículo criado', async () => {
    const fixture = TestBed.createComponent(VeiculoForm);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    const placa = el.querySelector<HTMLInputElement>('app-campo-placa input')!;
    placa.value = 'abc1d23';
    placa.dispatchEvent(new Event('input'));
    preencher(el, 'modelo', 'Fiat Strada');
    preencher(el, 'ano', '2022');
    preencher(el, 'km', '45000');
    preencher(el, 'seguro', '2026-12-14');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = api.expectOne('/api/vehicles');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      plate: 'ABC1D23',
      model: 'Fiat Strada',
      year: 2022,
      currentKm: 45_000,
      licensingDue: null,
      ipvaDue: null,
      insuranceDue: '2026-12-14',
    });
    req.flush({ ...detalhe, id: 'novo' });
    await esperar();
    expect(navegar).toHaveBeenCalledWith(['/veiculos', 'novo']);
  });

  it('409 marca a placa como já usada na frota', async () => {
    const fixture = TestBed.createComponent(VeiculoForm);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const placa = el.querySelector<HTMLInputElement>('app-campo-placa input')!;
    placa.value = 'abc1d23';
    placa.dispatchEvent(new Event('input'));
    preencher(el, 'modelo', 'Strada');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    api
      .expectOne('/api/vehicles')
      .flush({ code: 'PLATE_TAKEN', message: 'x' }, { status: 409, statusText: 'Conflict' });
    await esperar();
    await fixture.whenStable();
    expect(el.textContent).toContain('Já existe um veículo com esta placa na sua frota');
  });

  it('edição carrega o veículo, mostra o km só para leitura e envia PATCH sem km', async () => {
    const fixture = TestBed.createComponent(VeiculoForm);
    fixture.componentRef.setInput('id', ID);
    TestBed.tick();
    api.expectOne(`/api/vehicles/${ID}`).flush(detalhe);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('input[formcontrolname="km"]')).toBeNull();
    expect(el.textContent).toContain('120.000 km');
    expect(el.querySelector<HTMLInputElement>('app-campo-placa input')!.value).toBe('ABC-1234');

    preencher(el, 'modelo', 'Gol G5');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    const req = api.expectOne(`/api/vehicles/${ID}`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      plate: 'ABC-1234',
      model: 'Gol G5',
      year: 2015,
      licensingDue: null,
      ipvaDue: '2027-01-10',
      insuranceDue: null,
    });
    req.flush(detalhe);
    await esperar();
    expect(navegar).toHaveBeenCalledWith(['/veiculos', ID]);
  });

  it('veículo inexistente mostra "Veículo não encontrado"', async () => {
    const fixture = TestBed.createComponent(VeiculoForm);
    fixture.componentRef.setInput('id', ID);
    TestBed.tick();
    api
      .expectOne(`/api/vehicles/${ID}`)
      .flush({ code: 'VEHICLE_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Veículo não encontrado');
  });
});
