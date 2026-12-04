import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

const strada = { plate: 'abc1d23', model: 'Fiat Strada', year: 2022, currentKm: 45_000 };

describe('/api/vehicles', () => {
  let t: TestApp;
  let tokenA: string;
  let tokenB: string;
  const http = () => request(t.app.getHttpServer());
  const as = (token: string) => ({
    get: (url: string) => http().get(url).set('Authorization', `Bearer ${token}`),
    post: (url: string) => http().post(url).set('Authorization', `Bearer ${token}`),
    patch: (url: string) => http().patch(url).set('Authorization', `Bearer ${token}`),
    delete: (url: string) => http().delete(url).set('Authorization', `Bearer ${token}`),
  });

  /** Cadastra, confirma e entra pelo fluxo real da 002; devolve o access token. */
  async function dono(name: string, email: string): Promise<string> {
    await http().post('/api/auth/register').send({ name, email, password: 'segredo123' });
    await http()
      .post('/api/auth/confirm-email')
      .send({ token: t.mail.tokenFor(email) })
      .expect(200);
    const res = await http()
      .post('/api/auth/login')
      .send({ email, password: 'segredo123' })
      .expect(200);
    return res.body.accessToken;
  }

  beforeAll(async () => {
    t = await createTestApp('development');
    tokenA = await dono('Ana', 'ana@exemplo.com');
    tokenB = await dono('Bruno', 'bruno@exemplo.com');
  });
  afterAll(() => t.app.close());

  describe('cadastro e lista (US1)', () => {
    it('sem token responde 401', async () => {
      await http().get('/api/vehicles').expect(401);
    });

    it('cadastra (201) com a leitura inicial e lista na frota', async () => {
      const res = await as(tokenA).post('/api/vehicles').send(strada).expect(201);

      expect(res.body).toMatchObject({
        plate: 'ABC1D23',
        plateDisplay: 'ABC1D23',
        currentKm: 45_000,
        readings: { items: [{ km: 45_000, author: { name: 'Ana' } }], nextBeforeKm: null },
      });
      const lista = await as(tokenA).get('/api/vehicles').expect(200);
      expect(lista.body.map((v: { plate: string }) => v.plate)).toEqual(['ABC1D23']);
    });

    it('placa repetida na frota responde 409 PLATE_TAKEN', async () => {
      const res = await as(tokenA)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'ABC-1D23' })
        .expect(409);
      expect(res.body).toMatchObject({
        code: 'PLATE_TAKEN',
        message: 'Já existe um veículo com esta placa na sua frota',
      });
    });

    it('corpo inválido responde 400', async () => {
      await as(tokenA).post('/api/vehicles').send({ plate: 'ABC1D23' }).expect(400);
      const placa = await as(tokenA)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'AB12345' })
        .expect(400);
      expect(placa.body.code).toBe('INVALID_PLATE');
    });
  });

  describe('hodômetro (US2)', () => {
    let id: string;

    beforeAll(async () => {
      const res = await as(tokenA)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'HOD1A23' })
        .expect(201);
      id = res.body.id;
    });

    it('registra leitura maior (201) e o detalhe mostra o histórico', async () => {
      const leitura = await as(tokenA)
        .post(`/api/vehicles/${id}/odometer`)
        .send({ km: 45_350 })
        .expect(201);
      expect(leitura.body).toMatchObject({ km: 45_350, author: { name: 'Ana' } });

      const detalhe = await as(tokenA).get(`/api/vehicles/${id}`).expect(200);
      expect(detalhe.body.currentKm).toBe(45_350);
      expect(detalhe.body.readings.items.map((r: { km: number }) => r.km)).toEqual([
        45_350, 45_000,
      ]);
    });

    it('leitura menor ou igual responde 422 KM_NOT_INCREASING com o km atual', async () => {
      const res = await as(tokenA)
        .post(`/api/vehicles/${id}/odometer`)
        .send({ km: 45_000 })
        .expect(422);
      expect(res.body.message).toBe('A quilometragem deve ser maior que a atual (45.350 km)');
    });

    it('lista as leituras paginando por beforeKm', async () => {
      const res = await as(tokenA).get(`/api/vehicles/${id}/odometer?limit=1`).expect(200);
      expect(res.body).toMatchObject({ items: [{ km: 45_350 }], nextBeforeKm: 45_350 });

      const prox = await as(tokenA)
        .get(`/api/vehicles/${id}/odometer?limit=1&beforeKm=45350`)
        .expect(200);
      expect(prox.body).toMatchObject({ items: [{ km: 45_000 }], nextBeforeKm: null });
    });

    it('id malformado responde 404 VEHICLE_NOT_FOUND', async () => {
      const res = await as(tokenA).get('/api/vehicles/123').expect(404);
      expect(res.body.code).toBe('VEHICLE_NOT_FOUND');
    });
  });

  describe('isolamento entre frotas (US5)', () => {
    let id: string;
    let naoExiste: { body: unknown };

    beforeAll(async () => {
      const res = await as(tokenA)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'ISO1A23' })
        .expect(201);
      id = res.body.id;
      naoExiste = await as(tokenB).get('/api/vehicles/00000000-0000-4000-8000-0000000000ff');
    });

    it('o dono B não vê o veículo de A na lista', async () => {
      const res = await as(tokenB).get('/api/vehicles').expect(200);
      expect(res.body).toEqual([]);
    });

    it('todas as rotas do veículo de A respondem a B igual a um veículo inexistente', async () => {
      const respostas = await Promise.all([
        as(tokenB).get(`/api/vehicles/${id}`),
        as(tokenB).patch(`/api/vehicles/${id}`).send({ model: 'Invasão' }),
        as(tokenB).delete(`/api/vehicles/${id}`),
        as(tokenB).post(`/api/vehicles/${id}/odometer`).send({ km: 99_999 }),
        as(tokenB).get(`/api/vehicles/${id}/odometer`),
      ]);
      for (const r of respostas) {
        expect(r.status).toBe(404);
        expect(r.body).toEqual(naoExiste.body);
      }
      const intacto = await as(tokenA).get(`/api/vehicles/${id}`).expect(200);
      expect(intacto.body).toMatchObject({ model: 'Fiat Strada', currentKm: 45_000 });
    });

    it('motorista não cadastra (403) e, sem perfil na frota, tem a sessão encerrada (401)', async () => {
      const motorista = t.tokenFor({
        userId: '00000000-0000-4000-8000-00000000d001',
        role: 'DRIVER',
        fleetId: '00000000-0000-4000-8000-00000000f001',
        sessionId: 's-motorista',
      });
      const res = await as(motorista).post('/api/vehicles').send(strada).expect(403);
      expect(res.body.code).toBe('FORBIDDEN_ROLE');
      const lista = await as(motorista).get('/api/vehicles').expect(401);
      expect(lista.body.code).toBe('SESSION_ENDED');
    });
  });

  describe('editar e excluir (US4)', () => {
    let id: string;

    beforeAll(async () => {
      const res = await as(tokenA)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'EDT1A23', insuranceDue: '2027-03-01' })
        .expect(201);
      id = res.body.id;
    });

    it('PATCH altera os dados e limpa a data com null', async () => {
      const res = await as(tokenA)
        .patch(`/api/vehicles/${id}`)
        .send({ model: 'Strada CD', insuranceDue: null })
        .expect(200);
      expect(res.body).toMatchObject({ model: 'Strada CD', currentKm: 45_000 });
      expect(res.body.documents[2]).toMatchObject({ type: 'INSURANCE', status: 'NOT_SET' });
    });

    it('PATCH com currentKm responde 400', async () => {
      await as(tokenA).patch(`/api/vehicles/${id}`).send({ currentKm: 1 }).expect(400);
    });

    it('PATCH para placa de outro veículo da frota responde 409', async () => {
      await as(tokenA).patch(`/api/vehicles/${id}`).send({ plate: 'ABC1D23' }).expect(409);
    });

    it('DELETE responde 204 e depois 404', async () => {
      await as(tokenA).delete(`/api/vehicles/${id}`).expect(204);
      await as(tokenA).get(`/api/vehicles/${id}`).expect(404);
      await as(tokenA).delete(`/api/vehicles/${id}`).expect(404);
    });
  });
});
