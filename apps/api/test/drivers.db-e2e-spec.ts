import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/shared/infrastructure/configure-app.js';

// Critério de pronto da 004 de ponta a ponta: banco gestao_veiculos_test + e-mails reais no Mailpit.
const MAILPIT = process.env.MAILPIT_URL ?? 'http://localhost:8025';

interface MailpitResumo {
  ID: string;
  Subject: string;
}

/** Espera chegar no Mailpit um e-mail para `to` com o assunto dado e devolve o texto. */
async function esperarEmail(to: string, assunto: string): Promise<string> {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const busca = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const { messages } = (await busca.json()) as { messages: MailpitResumo[] };
    const resumo = messages.find((m) => m.Subject === assunto);
    if (resumo) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${resumo.ID}`)).json()) as {
        Text: string;
      };
      return msg.Text;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`E-mail "${assunto}" para ${to} não chegou ao Mailpit`);
}

const tokenDoLink = (texto: string) => texto.match(/token=([A-Za-z0-9_-]+)/)![1];

describe('Motoristas no banco real', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const sufixo = Date.now();
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function dono(nome: string): Promise<string> {
    const email = `${nome}-${sufixo}@exemplo.com`;
    await http()
      .post('/api/auth/register')
      .send({ name: nome, email, password: 'segredo123' })
      .expect(202);
    const token = tokenDoLink(await esperarEmail(email, 'Confirme seu e-mail'));
    await http().post('/api/auth/confirm-email').send({ token }).expect(200);
    const res = await http()
      .post('/api/auth/login')
      .send({ email, password: 'segredo123' })
      .expect(200);
    return res.body.accessToken;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('convite → aceite → leitura com o nome do motorista; remoção preserva a leitura', async () => {
    const tokenDono = await dono('ana');
    const veiculo = (cor: string, plate: string) =>
      http()
        .post('/api/vehicles')
        .set(auth(tokenDono))
        .send({ plate, model: cor, year: 2022, currentKm: 45_000 })
        .expect(201);
    const stradaId = (await veiculo('Strada', 'MOT1A23')).body.id;
    const golId = (await veiculo('Gol', 'MOT2B34')).body.id;

    const email = `carlos-${sufixo}@exemplo.com`;
    const convite = await http()
      .post('/api/drivers')
      .set(auth(tokenDono))
      .send({
        name: 'Carlos',
        email,
        cnhNumber: '12345678901',
        cnhDue: '2028-05-10',
        vehicleIds: [stradaId, golId],
      })
      .expect(201);
    const driverId = convite.body.id;

    // excluir um veículo apaga a atribuição e mantém o motorista (FR-013)
    await http().delete(`/api/vehicles/${golId}`).set(auth(tokenDono)).expect(204);
    const depois = await http().get(`/api/drivers/${driverId}`).set(auth(tokenDono)).expect(200);
    expect(depois.body.vehicles.map((v: { id: string }) => v.id)).toEqual([stradaId]);

    const token = tokenDoLink(await esperarEmail(email, 'Convite de motorista'));
    const aceite = await http()
      .post('/api/auth/accept-invite')
      .send({ token, password: 'segredo123' })
      .expect(200);
    const tokenMotorista = aceite.body.accessToken;
    const cookie = aceite.headers['set-cookie'];

    const lista = await http().get('/api/vehicles').set(auth(tokenMotorista)).expect(200);
    expect(lista.body.map((v: { id: string }) => v.id)).toEqual([stradaId]);
    await http()
      .post(`/api/vehicles/${stradaId}/odometer`)
      .set(auth(tokenMotorista))
      .send({ km: 46_000 })
      .expect(201);

    const historico = await http()
      .get(`/api/vehicles/${stradaId}`)
      .set(auth(tokenDono))
      .expect(200);
    expect(historico.body.readings.items[0]).toMatchObject({
      km: 46_000,
      author: { name: 'Carlos' },
    });
    expect(historico.body.drivers).toEqual([{ id: driverId, name: 'Carlos' }]);

    await http().delete(`/api/drivers/${driverId}`).set(auth(tokenDono)).expect(204);
    const semAutor = await http()
      .get(`/api/vehicles/${stradaId}/odometer`)
      .set(auth(tokenDono))
      .expect(200);
    expect(semAutor.body.items[0]).toMatchObject({ km: 46_000, author: null });
    await http().get('/api/vehicles').set(auth(tokenMotorista)).expect(401);
    await http().post('/api/auth/refresh').set('Cookie', cookie).expect(401);
  });

  it('convites simultâneos com o mesmo e-mail: um 201 e um 409', async () => {
    const tokenDono = await dono('bia');
    const email = `dupla-${sufixo}@exemplo.com`;
    const respostas = await Promise.all(
      ['11111111111', '22222222222'].map((cnhNumber) =>
        http()
          .post('/api/drivers')
          .set(auth(tokenDono))
          .send({ name: 'Dupla', email, cnhNumber, cnhDue: '2028-05-10' }),
      ),
    );
    expect(respostas.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
    expect(respostas.find((r) => r.status === 409)!.body.code).toBe('EMAIL_TAKEN');
  });
});
