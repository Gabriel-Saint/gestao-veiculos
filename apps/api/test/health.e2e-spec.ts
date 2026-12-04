import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

describe('GET /api/health', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp('development');
  });
  afterAll(() => t.app.close());

  it('responde 200 com o banco acessível', async () => {
    const res = await request(t.app.getHttpServer()).get('/api/health').expect(200);

    expect(res.body).toEqual({ status: 'ok', database: 'up' });
  });

  it('responde 503 com o banco inacessível', async () => {
    t.prisma.$queryRaw.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const res = await request(t.app.getHttpServer()).get('/api/health').expect(503);

    expect(res.body).toEqual({ status: 'degraded', database: 'down' });
  });
});
