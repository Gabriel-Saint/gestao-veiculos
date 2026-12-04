import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(16, 'precisa de pelo menos 16 caracteres'),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_DAYS: z.coerce.number().int().positive().default(7),
  APP_URL: z.url().default('http://localhost:4200'),
  // `ses` entra na feature 006-email-ses
  MAIL_DRIVER: z.enum(['smtp']).default('smtp'),
  MAIL_FROM: z.email().default('frota@gwcdigital.com.br'),
  SMTP_HOST: z.string().min(1).default('localhost'),
  SMTP_PORT: z.coerce.number().int().positive().default(1025),
});

export type Env = z.infer<typeof envSchema>;

/** Usado pelo ConfigModule: recusa subir e lista cada variável inválida. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Variáveis de ambiente inválidas:\n${lines.join('\n')}`);
  }
  return parsed.data;
}
