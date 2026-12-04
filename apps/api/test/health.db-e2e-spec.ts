import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { MAIL_SENDER } from '../src/modules/mail/application/ports/mail-sender.js';
import { FakeMailSender } from '../src/modules/mail/infrastructure/fake-mail-sender.js';
import { configureApp } from '../src/shared/infrastructure/configure-app.js';

// Integração: Prisma real contra gestao_veiculos_test (ver vitest.config.e2e-db.ts).
describe('GET /api/health (banco real)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MAIL_SENDER)
      .useValue(new FakeMailSender())
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('responde 200 com o banco de testes no ar', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);

    expect(res.body).toEqual({ status: 'ok', database: 'up' });
  });
});
