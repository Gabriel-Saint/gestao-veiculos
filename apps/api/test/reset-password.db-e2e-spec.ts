import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/shared/infrastructure/configure-app.js';

// Integração de ponta a ponta: banco gestao_veiculos_test + e-mails reais no Mailpit.
const MAILPIT = process.env.MAILPIT_URL ?? 'http://localhost:8025';

interface MailpitResumo {
  ID: string;
  Subject: string;
}

/** Espera chegar no Mailpit um e-mail para `to` com o assunto dado e devolve o texto. */
async function esperarEmail(to: string, assunto: string): Promise<string> {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const busca = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const { messages } = (await busca.json()) as { messages: MailpitResumo[] };
    const resumo = messages.find((m) => m.Subject === assunto);
    if (resumo) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${resumo.ID}`)).json()) as {
        Text: string;
      };
      return msg.Text;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`E-mail "${assunto}" para ${to} não chegou ao Mailpit`);
}

const tokenDoLink = (texto: string) => texto.match(/token=([A-Za-z0-9_-]+)/)![1];

describe('Redefinição de senha lendo o link no Mailpit (banco real)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const email = `reset-${Date.now()}@exemplo.com`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(() => app.close());

  it('cadastra, confirma, pede o reset, redefine e entra só com a senha nova', async () => {
    await http()
      .post('/api/auth/register')
      .send({ name: 'Ana', email, password: 'segredo123' })
      .expect(202);
    const confirmacao = tokenDoLink(await esperarEmail(email, 'Confirme seu e-mail'));
    await http().post('/api/auth/confirm-email').send({ token: confirmacao }).expect(200);

    await http().post('/api/auth/forgot-password').send({ email }).expect(202);
    const texto = await esperarEmail(email, 'Redefinir senha');
    expect(texto).toContain('/redefinir-senha?token=');

    await http()
      .post('/api/auth/reset-password')
      .send({ token: tokenDoLink(texto), password: 'novaSenha1' })
      .expect(200);

    await http().post('/api/auth/login').send({ email, password: 'segredo123' }).expect(401);
    await http().post('/api/auth/login').send({ email, password: 'novaSenha1' }).expect(200);
    await esperarEmail(email, 'Sua senha foi alterada');
  });
});
