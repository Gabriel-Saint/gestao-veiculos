import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { MAIL_SENDER } from '../src/modules/mail/application/ports/mail-sender.js';
import { FakeMailSender } from '../src/modules/mail/infrastructure/fake-mail-sender.js';
import { configureApp } from '../src/shared/infrastructure/configure-app.js';

// Integração: Prisma real no banco _test. O e-mail fica em memória (só precisa do token de confirmação).
describe('Veículos no banco real', () => {
  let app: INestApplication;
  const mail = new FakeMailSender();
  const http = () => request(app.getHttpServer());
  const sufixo = Date.now();

  async function dono(nome: string): Promise<string> {
    const email = `${nome}-${sufixo}@exemplo.com`;
    await http()
      .post('/api/auth/register')
      .send({ name: nome, email, password: 'segredo123' })
      .expect(202);
    await http()
      .post('/api/auth/confirm-email')
      .send({ token: mail.tokenFor(email) })
      .expect(200);
    const res = await http()
      .post('/api/auth/login')
      .send({ email, password: 'segredo123' })
      .expect(200);
    return res.body.accessToken;
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAIL_SENDER)
      .useValue(mail)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('cadastros simultâneos com a mesma placa: um 201 e um 409', async () => {
    const token = await dono('ana');
    const corpo = { plate: 'CON1C23', model: 'Gol', year: 2020, currentKm: 1000 };

    const respostas = await Promise.all(
      [1, 2].map(() =>
        http().post('/api/vehicles').set('Authorization', `Bearer ${token}`).send(corpo),
      ),
    );

    expect(respostas.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
  });

  it('leituras simultâneas deixam o histórico estritamente crescente', async () => {
    const token = await dono('bia');
    const auth = { Authorization: `Bearer ${token}` };
    const criado = await http()
      .post('/api/vehicles')
      .set(auth)
      .send({ plate: 'LEI1A23', model: 'Hilux', year: 2021, currentKm: 10_000 })
      .expect(201);
    const id = criado.body.id;

    const kms = Array.from({ length: 10 }, (_, i) => 10_100 + i * 100);
    const respostas = await Promise.all(
      kms.map((km) => http().post(`/api/vehicles/${id}/odometer`).set(auth).send({ km })),
    );
    for (const r of respostas) expect([201, 422]).toContain(r.status);
    const aceitas = respostas.filter((r) => r.status === 201).map((r) => r.body.km as number);

    const detalhe = await http().get(`/api/vehicles/${id}`).set(auth).expect(200);
    const historico = (detalhe.body.readings.items as { km: number }[]).map((r) => r.km);
    expect(historico).toEqual([...historico].sort((a, b) => b - a));
    expect(new Set(historico).size).toBe(historico.length);
    expect(detalhe.body.currentKm).toBe(Math.max(...aceitas));
    expect(historico).toHaveLength(aceitas.length + 1);
  });

  it('um dono não enxerga o veículo do outro', async () => {
    const tokenA = await dono('caio');
    const tokenB = await dono('duda');
    const criado = await http()
      .post('/api/vehicles')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ plate: 'ISO2B34', model: 'Onix', year: 2023, currentKm: 0 })
      .expect(201);

    await http()
      .get(`/api/vehicles/${criado.body.id}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(404);
    const lista = await http()
      .get('/api/vehicles')
      .set('Authorization', `Bearer ${tokenB}`)
      .expect(200);
    expect(lista.body).toEqual([]);
  });
});
