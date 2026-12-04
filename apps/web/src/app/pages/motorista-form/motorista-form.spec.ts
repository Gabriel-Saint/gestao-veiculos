import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import type { Motorista } from '../../models/motorista.model';
import { MotoristaForm } from './motorista-form';

const ID = '00000000-0000-4000-8000-0000000000d1';
const esperar = () => new Promise((r) => setTimeout(r));
const frota = [
  { id: 'v1', plate: 'ABC1D23', plateDisplay: 'ABC1D23', model: 'Strada' },
  { id: 'v2', plate: 'XYZ9876', plateDisplay: 'XYZ-9876', model: 'Gol' },
];
const carlos: Motorista = {
  id: ID,
  name: 'Carlos',
  email: 'carlos@exemplo.com',
  status: 'PENDING',
  cnh: { number: '12345678901', dueDate: '2028-05-10', status: 'OK', days: 523 },
  vehicles: [frota[0]],
};

describe('MotoristaForm', () => {
  let api: HttpTestingController;
  let navegar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    api = TestBed.inject(HttpTestingController);
    navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true) as never;
  });
  afterEach(() => api.verify());

  async function abrir(id?: string) {
    const fixture = TestBed.createComponent(MotoristaForm);
    if (id) fixture.componentRef.setInput('id', id);
    TestBed.tick();
    api.expectOne('/api/vehicles').flush(frota);
    if (id) api.expectOne(`/api/drivers/${id}`).flush(carlos);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function digitar(el: HTMLElement, nome: string, valor: string) {
    const input = el.querySelector<HTMLInputElement>(`[formcontrolname="${nome}"]`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  }

  it('convida com os veículos marcados e volta para a lista', async () => {
    const { fixture, el } = await abrir();
    digitar(el, 'nome', 'Carlos');
    digitar(el, 'email', 'Carlos@Exemplo.com');
    digitar(el, 'cnh', '123.456.789-01');
    digitar(el, 'validade', '2028-05-10');
    el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')[1].click();
    await fixture.whenStable();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = api.expectOne('/api/drivers');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Carlos',
      email: 'Carlos@Exemplo.com',
      cnhNumber: '123.456.789-01',
      cnhDue: '2028-05-10',
      vehicleIds: ['v2'],
    });
    req.flush(carlos, { status: 201, statusText: 'Created' });
    await esperar();
    expect(navegar).toHaveBeenCalledWith('/motoristas');
  });

  it('CNH com 10 dígitos é barrada no formulário', async () => {
    const { fixture, el } = await abrir();
    digitar(el, 'nome', 'Carlos');
    digitar(el, 'email', 'c@x.com');
    digitar(el, 'cnh', '1234567890');
    digitar(el, 'validade', '2028-05-10');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    api.expectNone('/api/drivers');
    expect(el.textContent).toContain('A CNH deve ter 11 dígitos');
  });

  it('e-mail em uso aparece no campo', async () => {
    const { fixture, el } = await abrir();
    digitar(el, 'nome', 'Carlos');
    digitar(el, 'email', 'ana@exemplo.com');
    digitar(el, 'cnh', '12345678901');
    digitar(el, 'validade', '2028-05-10');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    api
      .expectOne('/api/drivers')
      .flush({ code: 'EMAIL_TAKEN' }, { status: 409, statusText: 'Conflict' });
    await esperar();
    await fixture.whenStable();
    expect(el.textContent).toContain('Já existe uma conta com este e-mail');
  });

  it('edição: preenche, e-mail só leitura, salva o conjunto de veículos', async () => {
    const { fixture, el } = await abrir(ID);
    const email = el.querySelector<HTMLInputElement>('[formcontrolname="email"]')!;
    expect(email.value).toBe('carlos@exemplo.com');
    expect(email.disabled).toBe(true);
    const caixas = el.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(caixas[0].checked).toBe(true);
    caixas[0].click();
    caixas[1].click();
    await fixture.whenStable();
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = api.expectOne(`/api/drivers/${ID}`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({
      name: 'Carlos',
      cnhNumber: '12345678901',
      cnhDue: '2028-05-10',
      vehicleIds: ['v2'],
    });
    req.flush(carlos);
    await esperar();
    expect(navegar).toHaveBeenCalledWith('/motoristas');
  });

  it('pendente pode reenviar o convite', async () => {
    const { el } = await abrir(ID);
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Reenviar'))!.click();
    const req = api.expectOne(`/api/drivers/${ID}/invite`);
    expect(req.request.method).toBe('POST');
    req.flush({ message: 'Convite reenviado' }, { status: 202, statusText: 'Accepted' });
  });

  it('remover pede confirmação, apaga e volta para a lista', async () => {
    const { el } = await abrir(ID);
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
      afterClosed: () => of(true),
    } as ReturnType<MatDialog['open']>);
    [...el.querySelectorAll('button')].find((b) => b.textContent?.includes('Remover'))!.click();
    await esperar();
    const req = api.expectOne(`/api/drivers/${ID}`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    await esperar();
    expect(navegar).toHaveBeenCalledWith('/motoristas');
  });

  it('404 mostra "Motorista não encontrado"', async () => {
    const fixture = TestBed.createComponent(MotoristaForm);
    fixture.componentRef.setInput('id', ID);
    TestBed.tick();
    api.expectOne('/api/vehicles').flush(frota);
    api
      .expectOne(`/api/drivers/${ID}`)
      .flush({ code: 'DRIVER_NOT_FOUND' }, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Motorista não encontrado');
  });
});
