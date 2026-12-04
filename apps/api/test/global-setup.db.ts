import { execSync } from 'node:child_process';
import pg from 'pg';

/**
 * Prepara o banco de testes antes da suíte de integração: aplica as migrations e começa
 * com as tabelas vazias. O `DATABASE_URL` vem do `.env.test` (ver vitest.config.e2e-db.ts).
 */
export default async function setup() {
  const url = process.env.DATABASE_URL;
  if (!url?.includes('_test')) throw new Error('DATABASE_URL precisa apontar para um banco *_test');

  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env } });

  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(
      'TRUNCATE TABLE alert_logs, maintenance_plans, vehicle_drivers, drivers, odometer_readings, vehicles, refresh_tokens, auth_tokens, users, fleets RESTART IDENTITY CASCADE',
    );
  } finally {
    await client.end();
  }
}
