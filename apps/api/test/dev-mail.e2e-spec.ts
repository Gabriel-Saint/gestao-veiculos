import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

describe('POST /api/dev/test-mail', () => {
  describe('em desenvolvimento', () => {
    let t: TestApp;
    beforeAll(async () => {
      t = await createTestApp('development');
    });
    afterAll(() => t.app.close());

    it('envia para o destinatário informado e responde 202', async () => {
      const res = await request(t.app.getHttpServer())
        .post('/api/dev/test-mail')
        .send({ to: 'eu@exemplo.com' })
        .expect(202);

      expect(res.body).toEqual({ sent: true, to: 'eu@exemplo.com' });
      expect(t.mail.last()).toMatchObject({ to: 'eu@exemplo.com', subject: 'E-mail de teste' });
    });

    it('sem corpo envia para dev@localhost', async () => {
      const res = await request(t.app.getHttpServer()).post('/api/dev/test-mail').expect(202);

      expect(res.body.to).toBe('dev@localhost');
      expect(t.mail.last()?.to).toBe('dev@localhost');
    });

    it('recusa destinatário inválido com 400 e não envia', async () => {
      const before = t.mail.sent.length;

      await request(t.app.getHttpServer())
        .post('/api/dev/test-mail')
        .send({ to: 'invalido' })
        .expect(400);

      expect(t.mail.sent).toHaveLength(before);
    });
  });

  describe('fora de desenvolvimento', () => {
    let t: TestApp;
    beforeAll(async () => {
      t = await createTestApp('production');
    });
    afterAll(() => t.app.close());

    it('responde 404 e não envia', async () => {
      await request(t.app.getHttpServer())
        .post('/api/dev/test-mail')
        .send({ to: 'eu@exemplo.com' })
        .expect(404);

      expect(t.mail.sent).toHaveLength(0);
    });
  });
});
