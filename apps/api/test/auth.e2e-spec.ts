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

    it('register com nome da empresa vazio responde 400 INVALID_FLEET_NAME', async () => {
      const res = await http()
        .post('/api/auth/register')
        .send({ ...ana, email: 'c@exemplo.com', fleetName: '   ' })
        .expect(400);
      expect(res.body.code).toBe('INVALID_FLEET_NAME');
    });

    it('register com nome da empresa cria a frota com ele', async () => {
      await http()
        .post('/api/auth/register')
        .send({ ...ana, email: 'd@exemplo.com', fleetName: 'Transportes Silva' })
        .expect(202);
      const user = await t.users.findByEmail('d@exemplo.com');
      expect(await t.users.findFleetName(user!.fleetId!)).toBe('Transportes Silva');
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

  describe('esqueci a senha (US3)', () => {
    it('forgot-password responde 202 igual para e-mail existente e inexistente', async () => {
      const existe = await http()
        .post('/api/auth/forgot-password')
        .send({ email: ana.email })
        .expect(202);
      const naoExiste = await http()
        .post('/api/auth/forgot-password')
        .send({ email: 'ninguem@exemplo.com' })
        .expect(202);

      expect(existe.body).toEqual({ message: 'Se o e-mail existir, enviamos um link' });
      expect(naoExiste.body).toEqual(existe.body);
      expect(t.mail.sent.some((m) => m.to === 'ninguem@exemplo.com')).toBe(false);
    });

    it('reset-password troca a senha com o token do e-mail e recusa o reuso', async () => {
      await http().post('/api/auth/forgot-password').send({ email: ana.email }).expect(202);
      const token = t.mail.tokenFor(ana.email)!;

      await http()
        .post('/api/auth/reset-password')
        .send({ token, password: 'novaSenha1' })
        .expect(200);
      const reuso = await http()
        .post('/api/auth/reset-password')
        .send({ token, password: 'outraSenha2' })
        .expect(400);
      expect(reuso.body.code).toBe('INVALID_TOKEN');
      expect(t.mail.last()!.subject).toBe('Sua senha foi alterada');

      await http()
        .post('/api/auth/login')
        .send({ email: ana.email, password: ana.password })
        .expect(401);
      await http()
        .post('/api/auth/login')
        .send({ email: ana.email, password: 'novaSenha1' })
        .expect(200);
      ana.password = 'novaSenha1';
    });

    it('reset-password com senha fraca responde 400 WEAK_PASSWORD', async () => {
      await http().post('/api/auth/forgot-password').send({ email: ana.email }).expect(202);
      const res = await http()
        .post('/api/auth/reset-password')
        .send({ token: t.mail.tokenFor(ana.email), password: 'curta' })
        .expect(400);
      expect(res.body.code).toBe('WEAK_PASSWORD');
    });
  });

  describe('alterar senha (US4)', () => {
    const entrar = async (agent: ReturnType<typeof request.agent>, password: string) =>
      (await agent.post('/api/auth/login').send({ email: ana.email, password }).expect(200)).body
        .accessToken as string;

    it('change-password sem token responde 401', async () => {
      await http()
        .post('/api/auth/change-password')
        .send({ currentPassword: 'a', newPassword: 'b' })
        .expect(401);
    });

    it('senha atual errada responde 400 WRONG_CURRENT_PASSWORD', async () => {
      const token = await entrar(request.agent(t.app.getHttpServer()), ana.password);
      const res = await http()
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: 'errada123', newPassword: 'outraSenha2' })
        .expect(400);
      expect(res.body.code).toBe('WRONG_CURRENT_PASSWORD');
    });

    it('troca a senha (204), mantém esta sessão e derruba as outras', async () => {
      const atual = request.agent(t.app.getHttpServer());
      const outra = request.agent(t.app.getHttpServer());
      const token = await entrar(atual, ana.password);
      await entrar(outra, ana.password);

      await atual
        .post('/api/auth/change-password')
        .set('Authorization', `Bearer ${token}`)
        .send({ currentPassword: ana.password, newPassword: 'outraSenha2' })
        .expect(204);

      expect(t.mail.last()!.subject).toBe('Sua senha foi alterada');
      await atual.post('/api/auth/refresh').expect(200);
      await outra.post('/api/auth/refresh').expect(401);
      ana.password = 'outraSenha2';
    });
  });
});
