import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [Inicio],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  it('mostra API ok e banco up quando a API responde 200', async () => {
    const fixture = TestBed.createComponent(Inicio);
    TestBed.tick();
    http.expectOne('/api/health').flush({ status: 'ok', database: 'up' });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('API: ok · banco: up');
  });

  it('mostra banco down quando a API responde 503', async () => {
    const fixture = TestBed.createComponent(Inicio);
    TestBed.tick();
    http
      .expectOne('/api/health')
      .flush(
        { status: 'degraded', database: 'down' },
        { status: 503, statusText: 'Service Unavailable' },
      );
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('API: ok · banco: down');
  });

  it('avisa que a API está indisponível quando não há resposta', async () => {
    const fixture = TestBed.createComponent(Inicio);
    TestBed.tick();
    http.expectOne('/api/health').error(new ProgressEvent('error'), { status: 0 });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('API indisponível');
  });

  afterEach(() => http.verify());
});
