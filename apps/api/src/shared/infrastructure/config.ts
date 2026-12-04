import { z } from 'zod';

const noSpaces = /^\S+$/;

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(16, 'precisa de pelo menos 16 caracteres'),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_DAYS: z.coerce.number().int().positive().default(7),
  APP_URL: z.url().default('http://localhost:4200'),
  // smtp = Mailpit (padrão, nada sai da máquina); ses = Amazon SES
  MAIL_DRIVER: z.enum(['smtp', 'ses']).default('smtp'),
  MAIL_FROM: z.email().default('frota@gwcdigital.com.br'),
  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
  AWS_REGION: z.string().regex(noSpaces, 'sem espaços').default('us-east-2'),
  AWS_ACCESS_KEY_ID: z.string().regex(noSpaces, 'sem espaços').optional(),
  AWS_SECRET_ACCESS_KEY: z.string().regex(noSpaces, 'sem espaços').optional(),
});

export type Env = z.infer<typeof envSchema>;

const SES_KEYS = ['AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY'] as const;

/** Usado pelo ConfigModule: recusa subir e lista cada variável inválida. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  const lines = parsed.success
    ? []
    : parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
  // fora do schema para somar aos outros erros numa mensagem só
  if (raw.MAIL_DRIVER === 'ses') {
    for (const name of SES_KEYS) {
      if (!raw[name]) lines.push(`  - ${name}: obrigatória com MAIL_DRIVER=ses`);
    }
  }
  if (!parsed.success || lines.length) {
    throw new Error(`Variáveis de ambiente inválidas:\n${lines.join('\n')}`);
  }
  return parsed.data;
}
