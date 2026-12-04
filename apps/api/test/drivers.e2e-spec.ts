import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

const carlos = {
  name: 'Carlos',
  email: 'carlos@exemplo.com',
  cnhNumber: '123.456.789-01',
  cnhDue: '2028-05-10',
};
const strada = { plate: 'ABC1D23', model: 'Fiat Strada', year: 2022, currentKm: 45_000 };
const NAO_EXISTE = '00000000-0000-4000-8000-000000000999';

describe('/api/drivers e convite', () => {
  let t: TestApp;
  let tokenA: string;
  let tokenB: string;
  let stradaId: string;
  let golId: string;
  let carlosId: string;
  let motorista: string;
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
    golId = (
      await as(tokenA)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'XYZ9876' })
    ).body.id;
  });
  afterAll(() => t.app.close());

  describe('convite (US1)', () => {
    it('sem token 401', async () => {
      await http().get('/api/drivers').expect(401);
    });

    it('convida (201) pendente e envia o e-mail', async () => {
      const res = await as(tokenA)
        .post('/api/drivers')
        .send({ ...carlos, vehicleIds: [stradaId] })
        .expect(201);
      carlosId = res.body.id;
      expect(res.body).toMatchObject({
        status: 'PENDING',
        cnh: { number: '12345678901' },
        vehicles: [{ id: stradaId }],
      });
      expect(t.mail.last()).toMatchObject({ to: carlos.email, subject: 'Convite de motorista' });
    });

    it('e-mail já usado 409, CNH repetida 409, CNH curta 400', async () => {
      const email = await as(tokenA)
        .post('/api/drivers')
        .send({ ...carlos, cnhNumber: '99999999999', email: 'ana@exemplo.com' })
        .expect(409);
      expect(email.body.code).toBe('EMAIL_TAKEN');
      const cnh = await as(tokenA)
        .post('/api/drivers')
        .send({ ...carlos, email: 'outro@exemplo.com' })
        .expect(409);
      expect(cnh.body).toMatchObject({
        code: 'CNH_TAKEN',
        message: 'Já existe um motorista com esta CNH na sua frota',
      });
      const curta = await as(tokenA)
        .post('/api/drivers')
        .send({ ...carlos, email: 'outro@exemplo.com', cnhNumber: '1234567890' })
        .expect(400);
      expect(curta.body.code).toBe('INVALID_CNH');
    });

    it('reenvio (202) troca o link; o antigo deixa de valer', async () => {
      const antigo = t.mail.tokenFor(carlos.email)!;
      await as(tokenA).post(`/api/drivers/${carlosId}/invite`).expect(202);
      const novo = t.mail.tokenFor(carlos.email)!;
      expect(novo).not.toBe(antigo);
      await http().post('/api/auth/invite-info').send({ token: antigo }).expect(400);
    });
  });

  describe('aceite (US2)', () => {
    it('pendente não entra: INVALID_CREDENTIALS', async () => {
      const res = await http()
        .post('/api/auth/login')
        .send({ email: carlos.email, password: 'segredo123' })
        .expect(401);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('info mostra nome e frota; aceite abre a sessão com cookie', async () => {
      const token = t.mail.tokenFor(carlos.email)!;
      const info = await http().post('/api/auth/invite-info').send({ token }).expect(200);
      expect(info.body).toMatchObject({ name: 'Carlos' });

      const res = await http()
        .post('/api/auth/accept-invite')
        .send({ token, password: 'segredo123' })
        .expect(200);
      expect(res.body.user).toMatchObject({ role: 'DRIVER' });
      expect(res.headers['set-cookie']?.[0]).toContain('rt=');
      motorista = res.body.accessToken;

      const reuso = await http()
        .post('/api/auth/accept-invite')
        .send({ token, password: 'segredo123' })
        .expect(400);
      expect(reuso.body).toMatchObject({
        code: 'INVALID_TOKEN',
        message: 'Link inválido ou expirado. Peça um novo ao dono da frota.',
      });
      await http()
        .post('/api/auth/login')
        .send({ email: carlos.email, password: 'segredo123' })
        .expect(200);
    });

    it('ativo não recebe reenvio: 409', async () => {
      const res = await as(tokenA).post(`/api/drivers/${carlosId}/invite`).expect(409);
      expect(res.body.code).toBe('DRIVER_ALREADY_ACTIVE');
    });
  });

  describe('gestão (US3)', () => {
    it('lista, vê, edita e mostra os motoristas no veículo', async () => {
      const lista = await as(tokenA).get('/api/drivers').expect(200);
      expect(lista.body).toMatchObject([{ id: carlosId, status: 'ACTIVE' }]);

      const editado = await as(tokenA)
        .patch(`/api/drivers/${carlosId}`)
        .send({ name: 'Carlos Silva', vehicleIds: [stradaId] })
        .expect(200);
      expect(editado.body.name).toBe('Carlos Silva');

      const veiculo = await as(tokenA).get(`/api/vehicles/${stradaId}`).expect(200);
      expect(veiculo.body.drivers).toEqual([{ id: carlosId, name: 'Carlos Silva' }]);
    });

    it('PATCH com e-mail 400; id malformado 404', async () => {
      await as(tokenA).patch(`/api/drivers/${carlosId}`).send({ email: 'x@y.com' }).expect(400);
      const res = await as(tokenA).get('/api/drivers/123').expect(404);
      expect(res.body.code).toBe('DRIVER_NOT_FOUND');
    });
  });

  describe('motorista nos veículos (US4)', () => {
    it('vê só os atribuídos e registra leitura com o próprio nome', async () => {
      const lista = await as(motorista).get('/api/vehicles').expect(200);
      expect(lista.body.map((v: { id: string }) => v.id)).toEqual([stradaId]);

      const detalhe = await as(motorista).get(`/api/vehicles/${stradaId}`).expect(200);
      expect(detalhe.body.drivers).toBeUndefined();

      const leitura = await as(motorista)
        .post(`/api/vehicles/${stradaId}/odometer`)
        .send({ km: 46_000 })
        .expect(201);
      expect(leitura.body.author.name).toBe('Carlos Silva');
    });

    it('não atribuído 404; ações do dono 403', async () => {
      await as(motorista).get(`/api/vehicles/${golId}`).expect(404);
      await as(motorista).post(`/api/vehicles/${golId}/odometer`).send({ km: 50_000 }).expect(404);
      await as(motorista)
        .post('/api/vehicles')
        .send({ ...strada, plate: 'NOV1A23' })
        .expect(403);
      await as(motorista).patch(`/api/vehicles/${stradaId}`).send({ model: 'X' }).expect(403);
      await as(motorista).delete(`/api/vehicles/${stradaId}`).expect(403);
      await as(motorista).get('/api/drivers').expect(403);
    });
  });

  describe('isolamento (US6)', () => {
    it('dono B não vê nem mexe no motorista de A', async () => {
      expect((await as(tokenB).get('/api/drivers').expect(200)).body).toEqual([]);
      await as(tokenB).get(`/api/drivers/${carlosId}`).expect(404);
      await as(tokenB).patch(`/api/drivers/${carlosId}`).send({ name: 'X' }).expect(404);
      await as(tokenB).post(`/api/drivers/${carlosId}/invite`).expect(404);
      await as(tokenB).delete(`/api/drivers/${carlosId}`).expect(404);
    });

    it('B não atribui veículo de A ao próprio motorista; motorista de A não abre veículo de B', async () => {
      const res = await as(tokenB)
        .post('/api/drivers')
        .send({ ...carlos, email: 'dani@exemplo.com', vehicleIds: [stradaId] })
        .expect(404);
      expect(res.body.code).toBe('VEHICLE_NOT_FOUND');

      const deB = (await as(tokenB).post('/api/vehicles').send(strada).expect(201)).body.id;
      await as(motorista).get(`/api/vehicles/${deB}`).expect(404);
    });
  });

  describe('remoção (US3)', () => {
    it('remove (204), mantém a leitura sem autor e encerra o acesso do motorista', async () => {
      await as(tokenA).delete(`/api/drivers/${NAO_EXISTE}`).expect(404);
      await as(tokenA).delete(`/api/drivers/${carlosId}`).expect(204);

      const leituras = await as(tokenA).get(`/api/vehicles/${stradaId}/odometer`).expect(200);
      expect(leituras.body.items[0]).toMatchObject({ km: 46_000 });

      const res = await as(motorista).get('/api/vehicles').expect(401);
      expect(res.body.code).toBe('SESSION_ENDED');
    });
  });
});
