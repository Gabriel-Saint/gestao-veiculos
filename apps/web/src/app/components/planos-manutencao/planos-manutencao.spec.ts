import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import localePt from '@angular/common/locales/pt';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import type { PlanoManutencao } from '../../models/manutencao.model';
import { textoDoPlano } from '../../models/manutencao.model';
import { type DadosPlano, hojeEmBrasilia, PlanoDialogo } from './plano-dialogo';
import { PlanosManutencao } from './planos-manutencao';

registerLocaleData(localePt);

const VEICULO = '00000000-0000-4000-8000-000000000001';
const URL = `/api/vehicles/${VEICULO}/maintenance-plans`;
const oleo: PlanoManutencao = {
  id: 'p1',
  vehicleId: VEICULO,
  type: 'OIL_CHANGE',
  intervalKm: 10_000,
  lastDoneKm: 40_000,
  lastDoneAt: '2026-06-01',
  nextKm: 50_000,
  remainingKm: 400,
  status: 'DUE_SOON',
};
const pneus: PlanoManutencao = {
  ...oleo,
  id: 'p2',
  type: 'TIRES',
  intervalKm: 5_000,
  lastDoneKm: 44_000,
  nextKm: 49_000,
  remainingKm: -600,
  status: 'OVERDUE',
};

const esperar = () => new Promise((r) => setTimeout(r));
const providers = () => [
  provideHttpClient(),
  provideHttpClientTesting(),
  { provide: LOCALE_ID, useValue: 'pt-BR' },
];

describe('textoDoPlano', () => {
  it.each([
    [400, 'faltam 400 km'],
    [10_000, 'faltam 10.000 km'],
    [0, 'é agora'],
    [-100, 'atrasada há 100 km'],
  ])('%i → %s', (remainingKm, texto) => {
    expect(textoDoPlano({ remainingKm })).toBe(texto);
  });
});

describe('PlanosManutencao', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [PlanosManutencao], providers: providers() });
    api = TestBed.inject(HttpTestingController);
  });
  afterEach(() => api.verify());

  async function abrir(planos: PlanoManutencao[] = [pneus, oleo]) {
    const fixture = TestBed.createComponent(PlanosManutencao);
    fixture.componentRef.setInput('veiculoId', VEICULO);
    fixture.componentRef.setInput('kmAtual', 49_600);
    TestBed.tick();
    await esperar();
    api.expectOne(URL).flush(planos);
    await esperar();
    fixture.detectChanges();
    return fixture;
  }

  it('lista os planos com intervalo, última, próxima e situação', async () => {
    const fixture = await abrir();
    const itens = [...fixture.nativeElement.querySelectorAll('li')].map((li: HTMLElement) =>
      li.textContent!.replace(/\s+/g, ' '),
    );
    expect(itens[0]).toContain('Pneus');
    expect(itens[0]).toContain('atrasada há 600 km');
    expect(itens[1]).toContain('Troca de óleo');
    expect(itens[1]).toContain('faltam 400 km');
    expect(itens[1]).toContain('a cada 10.000 km · última em 40.000 km (01/06/2026)');
    expect(itens[1]).toContain('próxima aos 50.000 km');
    expect(fixture.nativeElement.querySelector('.chip.OVERDUE')).toBeTruthy();
  });

  it('sem planos mostra o vazio e o botão Novo plano', async () => {
    const fixture = await abrir([]);
    expect(fixture.nativeElement.textContent).toContain('Nenhum plano de manutenção');
    expect(fixture.nativeElement.textContent).toContain('Novo plano');
  });

  it('recarrega quando o km do veículo muda', async () => {
    const fixture = await abrir();
    fixture.componentRef.setInput('kmAtual', 49_700);
    TestBed.tick();
    await esperar();
    api.expectOne(URL).flush([oleo]);
  });

  it('Novo plano abre o diálogo sem os tipos já usados e recarrega ao salvar', async () => {
    const fixture = await abrir([oleo]);
    const open = vi
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({ afterClosed: () => of(true) } as ReturnType<MatDialog['open']>);
    await fixture.componentInstance.novo();
    expect(open).toHaveBeenCalledWith(PlanoDialogo, {
      data: { modo: 'novo', veiculoId: VEICULO, kmAtual: 49_600, tiposUsados: ['OIL_CHANGE'] },
    });
    await esperar();
    api.expectOne(URL).flush([oleo]);
  });

  it('Registrar execução passa o plano e o km atual', async () => {
    const fixture = await abrir([oleo]);
    const open = vi
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({ afterClosed: () => of(false) } as ReturnType<MatDialog['open']>);
    await fixture.componentInstance.registrar(oleo);
    expect(open).toHaveBeenCalledWith(PlanoDialogo, {
      data: { modo: 'execucao', plano: oleo, kmAtual: 49_600 },
    });
  });

  it('Excluir confirma, apaga e recarrega', async () => {
    const fixture = await abrir([oleo]);
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as ReturnType<MatDialog['open']>);
    const pronto = fixture.componentInstance.excluir(oleo);
    await esperar();
    const req = api.expectOne('/api/maintenance-plans/p1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
    await pronto;
    await esperar();
    api.expectOne(URL).flush([]);
  });
});

describe('PlanoDialogo', () => {
  let api: HttpTestingController;
  const close = vi.fn();

  function abrir(data: DadosPlano) {
    close.mockReset();
    TestBed.configureTestingModule({
      imports: [PlanoDialogo],
      providers: [
        ...providers(),
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    api = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(PlanoDialogo);
    fixture.detectChanges();
    return fixture;
  }
  afterEach(() => api.verify());

  it('novo plano envia tipo, intervalo, última km e data de hoje', async () => {
    const fixture = abrir({ modo: 'novo', veiculoId: VEICULO, kmAtual: 49_600, tiposUsados: [] });
    const c = (fixture.componentInstance as unknown as { form: PlanoDialogo['form'] }).form
      .controls;
    c.tipo.setValue('OIL_CHANGE');
    c.intervalo.setValue(10_000);
    c.km.setValue(40_000);
    const pronto = fixture.componentInstance.salvar();
    const req = api.expectOne(URL);
    expect(req.request.body).toEqual({
      type: 'OIL_CHANGE',
      intervalKm: 10_000,
      lastDoneKm: 40_000,
      lastDoneAt: hojeEmBrasilia(),
    });
    req.flush(oleo);
    await pronto;
    expect(close).toHaveBeenCalledWith(true);
  });

  it('registrar execução: km entre a última e a atual; padrão é o km atual', async () => {
    const fixture = abrir({ modo: 'execucao', plano: oleo, kmAtual: 50_100 });
    const c = (fixture.componentInstance as unknown as { form: PlanoDialogo['form'] }).form
      .controls;
    expect(c.km.value).toBe(50_100);
    c.km.setValue(39_999);
    await fixture.componentInstance.salvar();
    expect(close).not.toHaveBeenCalled();
    c.km.setValue(50_100);
    const pronto = fixture.componentInstance.salvar();
    const req = api.expectOne('/api/maintenance-plans/p1/done');
    expect(req.request.body).toEqual({ km: 50_100, date: hojeEmBrasilia() });
    req.flush(oleo);
    await pronto;
    expect(close).toHaveBeenCalledWith(true);
  });

  it('erro da API aparece no diálogo e ele não fecha', async () => {
    const fixture = abrir({ modo: 'intervalo', plano: oleo });
    const pronto = fixture.componentInstance.salvar();
    api
      .expectOne('/api/maintenance-plans/p1')
      .flush(
        { code: 'PLAN_NOT_FOUND', message: 'Plano de manutenção não encontrado' },
        { status: 404, statusText: 'Not Found' },
      );
    await pronto;
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Plano de manutenção não encontrado');
    expect(close).not.toHaveBeenCalled();
  });
});
