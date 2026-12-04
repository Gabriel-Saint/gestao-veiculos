import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { FakeMailSender } from '../src/modules/mail/infrastructure/fake-mail-sender.js';

export interface TestApp {
  app: INestApplication;
  mail: FakeMailSender;
  prisma: { $queryRaw: ReturnType<typeof vi.fn>; $disconnect: ReturnType<typeof vi.fn> };
}

/**
 * Sobe a API com dublês (FakeMailSender e Prisma simulado), sem banco nem Mailpit.
 * Recarrega os módulos para que o ConfigModule leia o NODE_ENV pedido.
 */
export async function createTestApp(nodeEnv = 'development'): Promise<TestApp> {
  Object.assign(process.env, {
    NODE_ENV: nodeEnv,
    DATABASE_URL: 'postgresql://gestao:gestao@localhost:5432/gestao_veiculos_test',
    JWT_SECRET: 'segredo-de-teste-com-16+',
  });
  vi.resetModules();
  const { AppModule } = await import('../src/app.module.js');
  const { PrismaService } = await import('../src/shared/infrastructure/prisma.service.js');
  const { MAIL_SENDER } = await import('../src/modules/mail/application/ports/mail-sender.js');
  const { configureApp } = await import('../src/shared/infrastructure/configure-app.js');

  const mail = new FakeMailSender();
  const prisma = {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: vi.fn(),
  };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .overrideProvider(MAIL_SENDER)
    .useValue(mail)
    .compile();

  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();
  return { app, mail, prisma };
}
