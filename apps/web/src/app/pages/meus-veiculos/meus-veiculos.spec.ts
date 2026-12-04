import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MeusVeiculos } from './meus-veiculos';

registerLocaleData(localePt);

describe('MeusVeiculos', () => {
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

  async function abrir(lista: unknown[]) {
    const fixture = TestBed.createComponent(MeusVeiculos);
    TestBed.tick();
    api.expectOne('/api/vehicles').flush(lista);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('mostra os veículos atribuídos com km e link para o detalhe', async () => {
    const el = await abrir([
      {
        id: 'v1',
        plate: 'ABC1D23',
        plateDisplay: 'ABC1D23',
        model: 'Fiat Strada',
        year: 2022,
        currentKm: 45_350,
        documents: [],
        attention: null,
      },
    ]);
    expect(el.textContent).toContain('ABC1D23');
    expect(el.textContent).toContain('45.350 km');
    expect(el.querySelector('a.cartao')!.getAttribute('href')).toBe('/meus-veiculos/v1');
  });

  it('sem veículos mostra o aviso', async () => {
    const el = await abrir([]);
    expect(el.textContent).toContain('Nenhum veículo atribuído a você. Fale com o dono da frota.');
  });
});
