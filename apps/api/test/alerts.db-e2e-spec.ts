import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/shared/infrastructure/configure-app.js';
import { PrismaService } from '../src/shared/infrastructure/prisma.service.js';

// Critério de pronto da 005: banco gestao_veiculos_test + Mailpit; duas verificações → um e-mail.
const MAILPIT = process.env.MAILPIT_URL ?? 'http://localhost:8025';

interface MailpitResumo {
  ID: string;
  Subject: string;
}

async function buscar(to: string): Promise<MailpitResumo[]> {
  const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
  return ((await res.json()) as { messages: MailpitResumo[] }).messages;
}

/** Espera chegar no Mailpit um e-mail para `to` com o assunto dado e devolve o texto. */
async function esperarEmail(to: string, assunto: string): Promise<string> {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const resumo = (await buscar(to)).find((m) => m.Subject === assunto);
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

function emDias(n: number): string {
  const d = new Date(Date.now() + n * 86_400_000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d);
}

describe('Alertas no banco real', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const email = `ana-alertas-${Date.now()}@exemplo.com`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });
  afterAll(() => app.close());

  it('seguro em 10 dias + óleo atrasado: duas verificações, um único resumo e 2 avisos', async () => {
    await http()
      .post('/api/auth/register')
      .send({ name: 'Ana', email, password: 'segredo123' })
      .expect(202);
    const confirm = tokenDoLink(await esperarEmail(email, 'Confirme seu e-mail'));
    await http().post('/api/auth/confirm-email').send({ token: confirm }).expect(200);
    const login = await http()
      .post('/api/auth/login')
      .send({ email, password: 'segredo123' })
      .expect(200);
    const auth = { Authorization: `Bearer ${login.body.accessToken}` };

    const strada = await http()
      .post('/api/vehicles')
      .set(auth)
      .send({
        plate: 'ABC1D23',
        model: 'Fiat Strada',
        year: 2022,
        currentKm: 50_100,
        insuranceDue: emDias(10),
      })
      .expect(201);
    await http()
      .post(`/api/vehicles/${strada.body.id}/maintenance-plans`)
      .set(auth)
      .send({ type: 'OIL_CHANGE', intervalKm: 10_000, lastDoneKm: 40_000 })
      .expect(201);

    await http().post('/api/dev/run-alerts').expect(200);
    await http().post('/api/dev/run-alerts').expect(200);

    const texto = await esperarEmail(email, 'Resumo de alertas');
    expect(texto).toContain('Seguro · ABC1D23 — vence em 10 dias');
    expect(texto).toContain('Troca de óleo · ABC1D23 — atrasada há 100 km');
    await new Promise((r) => setTimeout(r, 1000));
    expect((await buscar(email)).filter((m) => m.Subject === 'Resumo de alertas')).toHaveLength(1);

    const prisma = app.get(PrismaService);
    const fleetId = (await prisma.user.findUniqueOrThrow({ where: { email } })).fleetId!;
    expect(await prisma.alertLog.count({ where: { fleetId } })).toBe(2);
  });
});
