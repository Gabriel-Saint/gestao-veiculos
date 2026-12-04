import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

/** Hoje real: as datas são relativas para o teste não envelhecer. */
function emDias(n: number): string {
  const d = new Date(Date.now() + n * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
}

describe('/api/alerts e /api/dev/run-alerts', () => {
  let t: TestApp;
  let tokenA: string;
  let tokenB: string;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (url: string) => http().get(url).set('Authorization', `Bearer ${token}`),
    post: (url: string) => http().post(url).set('Authorization', `Bearer ${token}`),
  });

  async function dono(name: string, email: string): Promise<string> {
    await http().post('/api/auth/register').send({ name, email, password: 'segredo123' });
    await http()
      .post('/api/auth/confirm-email')
      .send({ token: t.mail.tokenFor(email) });
    const res = await http().post('/api/auth/login').send({ email, password: 'segredo123' });
    return res.body.accessToken;
  }

  beforeAll(async () => {
    t = await createTestApp('development');
    tokenA = await dono('Ana', 'ana@exemplo.com');
    tokenB = await dono('Bruno', 'bruno@exemplo.com');
    const strada = await as(tokenA)
      .post('/api/vehicles')
      .send({
        plate: 'ABC1D23',
        model: 'Fiat Strada',
        year: 2022,
        currentKm: 50_100,
        insuranceDue: emDias(10),
      });
    await as(tokenA)
      .post(`/api/vehicles/${strada.body.id}/maintenance-plans`)
      .send({ type: 'OIL_CHANGE', intervalKm: 10_000, lastDoneKm: 40_000 });
  });
  afterAll(() => t.app.close());

  it('GET /alerts devolve os alertas da frota, atrasado primeiro', async () => {
    const res = await as(tokenA).get('/api/alerts').expect(200);
    expect(res.body).toEqual([
      expect.objectContaining({
        kind: 'MAINTENANCE',
        severity: 'OVERDUE',
        title: 'Troca de óleo · ABC1D23',
      }),
      expect.objectContaining({
        kind: 'DOCUMENT',
        severity: 'DUE_SOON',
        title: 'Seguro · ABC1D23',
      }),
    ]);
  });

  it('isolamento entre frotas; motorista 403; sem token 401', async () => {
    expect((await as(tokenB).get('/api/alerts').expect(200)).body).toEqual([]);
    const motorista = t.tokenFor({
      userId: 'user-x',
      role: 'DRIVER',
      fleetId: 'fleet-x',
      sessionId: 's-x',
    });
    await as(motorista).get('/api/alerts').expect(403);
    await http().get('/api/alerts').expect(401);
  });

  it('dev/run-alerts envia um resumo e, na segunda vez, nada', async () => {
    const antes = t.mail.sent.length;
    const res = await http().post('/api/dev/run-alerts').expect(200);
    expect(res.body).toEqual({ fleets: 2, emails: 1, alerts: 2 });
    expect(t.mail.sent.slice(antes)).toEqual([
      expect.objectContaining({ to: 'ana@exemplo.com', subject: 'Resumo de alertas' }),
    ]);

    const again = await http().post('/api/dev/run-alerts').expect(200);
    expect(again.body).toEqual({ fleets: 2, emails: 0, alerts: 0 });
    expect(t.alertLogs.logs).toHaveLength(2);
  });
});

describe('/api/dev/run-alerts fora de desenvolvimento', () => {
  it('404 em produção', async () => {
    const t = await createTestApp('production');
    await request(t.app.getHttpServer()).post('/api/dev/run-alerts').expect(404);
    await t.app.close();
  });
});
