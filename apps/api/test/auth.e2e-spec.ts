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

  describe('sessão (US2)', () => {
    const cookieOf = (res: request.Response) =>
      ([] as string[]).concat(res.headers['set-cookie'] ?? []).find((c) => c.startsWith('rt='));

    it('/auth/me sem token responde 401 UNAUTHENTICATED', async () => {
      const res = await http().get('/api/auth/me').expect(401);
      expect(res.body.code).toBe('UNAUTHENTICATED');
    });

    it('login falho responde 401 com a mesma mensagem para senha errada e e-mail inexistente', async () => {
      const a = await http()
        .post('/api/auth/login')
        .send({ email: ana.email, password: 'errada123' })
        .expect(401);
      const b = await http()
        .post('/api/auth/login')
        .send({ email: 'ninguem@exemplo.com', password: 'errada123' })
        .expect(401);
      expect(a.body).toEqual(b.body);
      expect(a.body.message).toBe('E-mail ou senha inválidos');
    });

    it('login, me, refresh e logout com cookie httpOnly', async () => {
      const agent = request.agent(t.app.getHttpServer());

      const login = await agent
        .post('/api/auth/login')
        .send({ email: ana.email, password: ana.password })
        .expect(200);
      const cookie = cookieOf(login)!;
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toContain('Path=/api/auth');
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(login.body.user).toMatchObject({ email: ana.email, fleet: { name: 'Frota de Ana' } });
      expect(login.body).not.toHaveProperty('refreshToken');

      const me = await agent
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(200);
      expect(me.body.name).toBe('Ana');

      const refreshed = await agent.post('/api/auth/refresh').expect(200);
      expect(cookieOf(refreshed)).not.toBe(cookie);

      await agent.post('/api/auth/logout').expect(204);
      const after = await agent.post('/api/auth/refresh').expect(401);
      expect(after.body.code).toBe('INVALID_SESSION');
    });

    it('refresh sem cookie responde 401 e limpa o cookie', async () => {
      const res = await http().post('/api/auth/refresh').expect(401);
      expect(cookieOf(res)).toMatch(/rt=;/);
    });

    it('conta pendente com senha certa recebe 403 EMAIL_NOT_CONFIRMED', async () => {
      await http()
        .post('/api/auth/register')
        .send({ name: 'Bia', email: 'bia@exemplo.com', password: 'segredo123' })
        .expect(202);
      const res = await http()
        .post('/api/auth/login')
        .send({ email: 'bia@exemplo.com', password: 'segredo123' })
        .expect(403);
      expect(res.body.code).toBe('EMAIL_NOT_CONFIRMED');
    });
  });
});
