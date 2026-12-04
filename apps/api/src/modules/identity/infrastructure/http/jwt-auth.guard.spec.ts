import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { Actor } from '../../../../shared/application/actor.js';
import { CurrentActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import { Public } from '../../../../shared/infrastructure/http/public.decorator.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const SECRET = 'segredo-de-teste-com-16+';

@Controller()
class ProbeController {
  @Public()
  @Get('aberta')
  aberta() {
    return { ok: true };
  }

  @Get('fechada')
  fechada(@CurrentActor() actor: Actor) {
    return actor;
  }
}

describe('JwtAuthGuard', () => {
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [JwtModule.register({ secret: SECRET })],
      controllers: [ProbeController],
      providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
    jwt = moduleRef.get(JwtService);
  });
  afterAll(() => app.close());

  const payload = { sub: 'u1', role: 'OWNER', fleetId: 'f1', sid: 's1' };

  it('rota @Public() passa sem token', async () => {
    await request(app.getHttpServer()).get('/aberta').expect(200);
  });

  it('sem token responde 401 UNAUTHENTICATED', async () => {
    const res = await request(app.getHttpServer()).get('/fechada').expect(401);
    expect(res.body).toMatchObject({ statusCode: 401, code: 'UNAUTHENTICATED' });
  });

  it('token expirado ou com assinatura errada responde 401', async () => {
    const expirado = jwt.sign(payload, { expiresIn: -10 });
    const falso = new JwtService({ secret: 'outro-segredo-qualquer' }).sign(payload);
    for (const token of [expirado, falso, 'lixo']) {
      await request(app.getHttpServer())
        .get('/fechada')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
    }
  });

  it('token válido põe o Actor na requisição', async () => {
    const res = await request(app.getHttpServer())
      .get('/fechada')
      .set('Authorization', `Bearer ${jwt.sign(payload)}`)
      .expect(200);
    expect(res.body).toEqual({ userId: 'u1', role: 'OWNER', fleetId: 'f1', sessionId: 's1' });
  });
});
