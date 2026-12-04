import request from 'supertest';
import { createTestApp, type TestApp } from './create-test-app.js';

const ana = { name: 'Ana', email: 'ana@exemplo.com', password: 'segredo123' };
const CONFIRMATION_SENT = 'Enviamos um link de confirmação para o seu e-mail';

describe('/api/auth', () => {
  let t: TestApp;
  const http = () => request(t.app.getHttpServer());

  beforeAll(async () => {
    t = await createTestApp('development');
  });
  afterAll(() => t.app.close());

  describe('cadastro e confirmação (US1)', () => {
    it('register responde 202 com a mesma mensagem para e-mail novo e existente', async () => {
      const novo = await http().post('/api/auth/register').send(ana).expect(202);
      const repetido = await http().post('/api/auth/register').send(ana).expect(202);

      expect(novo.body).toEqual({ message: CONFIRMATION_SENT });
      expect(repetido.body).toEqual(novo.body);
    });

    it('register recusa senha fraca com 400 WEAK_PASSWORD', async () => {
      const res = await http()
        .post('/api/auth/register')
        .send({ ...ana, email: 'b@exemplo.com', password: 'curto' })
        .expect(400);
      expect(res.body.code).toBe('WEAK_PASSWORD');
    });

    it('register recusa corpo sem campos com 400', async () => {
      await http().post('/api/auth/register').send({}).expect(400);
    });

    it('confirm-email ativa com o token do e-mail e recusa o reuso', async () => {
      const token = t.mail.tokenFor(ana.email)!;

      await http().post('/api/auth/confirm-email').send({ token }).expect(200);
      const reuso = await http().post('/api/auth/confirm-email').send({ token }).expect(400);

      expect(reuso.body.code).toBe('INVALID_TOKEN');
      expect((await t.users.findByEmail(ana.email))!.status).toBe('ACTIVE');
    });

    it('resend-confirmation responde 202 igual para qualquer e-mail', async () => {
      const a = await http()
        .post('/api/auth/resend-confirmation')
        .send({ email: ana.email })
        .expect(202);
      const b = await http()
        .post('/api/auth/resend-confirmation')
        .send({ email: 'ninguem@exemplo.com' })
        .expect(202);
      expect(a.body).toEqual(b.body);
    });
  });
});
