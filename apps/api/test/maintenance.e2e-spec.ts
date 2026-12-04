import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

const strada = { plate: 'ABC1D23', model: 'Fiat Strada', year: 2022, currentKm: 49_600 };
const oleo = { type: 'OIL_CHANGE', intervalKm: 10_000, lastDoneKm: 40_000 };
const NAO_EXISTE = '00000000-0000-4000-8000-000000000999';

describe('/api planos de manutenção', () => {
  let t: TestApp;
  let tokenA: string;
  let tokenB: string;
  let stradaId: string;
  let planId: string;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (url: string) => http().get(url).set('Authorization', `Bearer ${token}`),
    post: (url: string) => http().post(url).set('Authorization', `Bearer ${token}`),
    patch: (url: string) => http().patch(url).set('Authorization', `Bearer ${token}`),
    delete: (url: string) => http().delete(url).set('Authorization', `Bearer ${token}`),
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
    stradaId = (await as(tokenA).post('/api/vehicles').send(strada)).body.id;
  });
  afterAll(() => t.app.close());

  const plans = () => `/api/vehicles/${stradaId}/maintenance-plans`;

  it('cria (201) com próxima e situação', async () => {
    const res = await as(tokenA).post(plans()).send(oleo).expect(201);
    planId = res.body.id;
    expect(res.body).toMatchObject({ nextKm: 50_000, remainingKm: 400, status: 'DUE_SOON' });
  });

  it('tipo repetido 409; intervalo e km inválidos 400; campo extra 400', async () => {
    const dup = await as(tokenA).post(plans()).send(oleo).expect(409);
    expect(dup.body.code).toBe('PLAN_TYPE_TAKEN');
    const intervalo = await as(tokenA)
      .post(plans())
      .send({ ...oleo, type: 'TIRES', intervalKm: 100 })
      .expect(400);
    expect(intervalo.body.code).toBe('INVALID_INTERVAL');
    const km = await as(tokenA)
      .post(plans())
      .send({ ...oleo, type: 'TIRES', lastDoneKm: 60_000 })
      .expect(400);
    expect(km.body.code).toBe('INVALID_DONE_KM');
    await as(tokenA)
      .post(plans())
      .send({ ...oleo, type: 'TIRES', extra: 1 })
      .expect(400);
  });

  it('lista (200)', async () => {
    const res = await as(tokenA).get(plans()).expect(200);
    expect(res.body).toHaveLength(1);
  });

  it('outra frota e id malformado → 404', async () => {
    await as(tokenB).get(plans()).expect(404);
    await as(tokenB).post(plans()).send(oleo).expect(404);
    await as(tokenB)
      .patch(`/api/maintenance-plans/${planId}`)
      .send({ intervalKm: 5_000 })
      .expect(404);
    await as(tokenB).post(`/api/maintenance-plans/${planId}/done`).send({ km: 49_000 }).expect(404);
    await as(tokenA).get('/api/vehicles/abc/maintenance-plans').expect(404);
    const res = await as(tokenA).delete(`/api/maintenance-plans/${NAO_EXISTE}`).expect(404);
    expect(res.body.code).toBe('PLAN_NOT_FOUND');
  });

  it('motorista → 403', async () => {
    const token = t.tokenFor({
      userId: 'user-x',
      role: 'DRIVER',
      fleetId: 'fleet-x',
      sessionId: 's-x',
    });
    await as(token).get(plans()).expect(403);
  });

  it('altera o intervalo (200)', async () => {
    const res = await as(tokenA)
      .patch(`/api/maintenance-plans/${planId}`)
      .send({ intervalKm: 9_000 })
      .expect(200);
    expect(res.body).toMatchObject({ nextKm: 49_000, status: 'OVERDUE', remainingKm: -600 });
  });

  it('registra execução (200) e recalcula; km fora da faixa 400', async () => {
    const bad = await as(tokenA)
      .post(`/api/maintenance-plans/${planId}/done`)
      .send({ km: 49_601 })
      .expect(400);
    expect(bad.body.code).toBe('INVALID_DONE_KM');
    const res = await as(tokenA)
      .post(`/api/maintenance-plans/${planId}/done`)
      .send({ km: 49_600 })
      .expect(200);
    expect(res.body).toMatchObject({ lastDoneKm: 49_600, nextKm: 58_600, status: 'OK' });
  });

  it('exclui (204)', async () => {
    await as(tokenA).delete(`/api/maintenance-plans/${planId}`).expect(204);
    expect((await as(tokenA).get(plans()).expect(200)).body).toEqual([]);
  });
});
