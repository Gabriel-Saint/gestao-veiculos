import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { FakeMailSender } from '../src/modules/mail/infrastructure/fake-mail-sender.js';
import type { InMemorySessionRepository } from '../src/modules/identity/testing/in-memory-session.repository.js';
import type { InMemoryUserRepository } from '../src/modules/identity/testing/in-memory-user.repository.js';
import type { InMemoryVehicleRepository } from '../src/modules/fleet/testing/in-memory-vehicle.repository.js';
import type { Actor } from '../src/shared/application/actor.js';

export interface TestApp {
  app: INestApplication;
  mail: FakeMailSender;
  prisma: { $queryRaw: ReturnType<typeof vi.fn>; $disconnect: ReturnType<typeof vi.fn> };
  users: InMemoryUserRepository;
  sessions: InMemorySessionRepository;
  vehicles: InMemoryVehicleRepository;
  /** Access token válido para qualquer ator (ex.: um motorista, que ainda não tem cadastro). */
  tokenFor(actor: Actor): string;
}

/**
 * Sobe a API com dublês (e-mail, Prisma e repositórios em memória), sem banco nem Mailpit.
 * Recarrega os módulos para que o ConfigModule leia o NODE_ENV pedido; os dublês são importados
 * depois do reset para usarem as mesmas classes (ex.: DomainError) que o filtro de erros.
 */
export async function createTestApp(nodeEnv = 'development'): Promise<TestApp> {
  Object.assign(process.env, {
    NODE_ENV: nodeEnv,
    DATABASE_URL: 'postgresql://gestao:gestao@localhost:5432/gestao_veiculos_test',
    JWT_SECRET: 'segredo-de-teste-com-16+',
    APP_URL: 'http://localhost:4200',
  });
  vi.resetModules();
  const { AppModule } = await import('../src/app.module.js');
  const { PrismaService } = await import('../src/shared/infrastructure/prisma.service.js');
  const { MAIL_SENDER } = await import('../src/modules/mail/application/ports/mail-sender.js');
  const { configureApp } = await import('../src/shared/infrastructure/configure-app.js');
  const { USER_REPOSITORY } =
    await import('../src/modules/identity/application/ports/user-repository.js');
  const { AUTH_TOKEN_REPOSITORY } =
    await import('../src/modules/identity/application/ports/auth-token-repository.js');
  const { SESSION_REPOSITORY } =
    await import('../src/modules/identity/application/ports/session-repository.js');
  const { PASSWORD_HASHER } =
    await import('../src/modules/identity/application/ports/password-hasher.js');

  const { VEHICLE_REPOSITORY } =
    await import('../src/modules/fleet/application/ports/vehicle-repository.js');
  const { InMemoryVehicleRepository } =
    await import('../src/modules/fleet/testing/in-memory-vehicle.repository.js');
  const { JwtService } = await import('@nestjs/jwt');

  const { FakeMailSender } = await import('../src/modules/mail/infrastructure/fake-mail-sender.js');
  const { FakeHasher } = await import('../src/modules/identity/testing/fake-hasher.js');
  const { InMemoryAuthTokenRepository } =
    await import('../src/modules/identity/testing/in-memory-auth-token.repository.js');
  const { InMemorySessionRepository } =
    await import('../src/modules/identity/testing/in-memory-session.repository.js');
  const { InMemoryUserRepository } =
    await import('../src/modules/identity/testing/in-memory-user.repository.js');

  const mail = new FakeMailSender();
  const users = new InMemoryUserRepository();
  const sessions = new InMemorySessionRepository();
  const vehicles = new InMemoryVehicleRepository((id) => users.users.get(id)?.name);
  const prisma = {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    $disconnect: vi.fn(),
  };
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .overrideProvider(MAIL_SENDER)
    .useValue(mail)
    .overrideProvider(USER_REPOSITORY)
    .useValue(users)
    .overrideProvider(AUTH_TOKEN_REPOSITORY)
    .useValue(new InMemoryAuthTokenRepository())
    .overrideProvider(SESSION_REPOSITORY)
    .useValue(sessions)
    .overrideProvider(PASSWORD_HASHER)
    .useValue(new FakeHasher())
    .overrideProvider(VEHICLE_REPOSITORY)
    .useValue(vehicles)
    .compile();

  const app = moduleRef.createNestApplication({ logger: false });
  configureApp(app);
  await app.init();
  const jwt = app.get(JwtService);
  const tokenFor = (a: Actor) =>
    jwt.sign({ sub: a.userId, role: a.role, fleetId: a.fleetId, sid: a.sessionId });
  return { app, mail, prisma, users, sessions, vehicles, tokenFor };
}
