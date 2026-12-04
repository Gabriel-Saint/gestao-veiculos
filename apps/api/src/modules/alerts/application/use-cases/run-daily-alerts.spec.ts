import { CreateMaintenancePlan } from '../../../fleet/application/use-cases/create-maintenance-plan.js';
import { CreateVehicle } from '../../../fleet/application/use-cases/create-vehicle.js';
import { DeleteMaintenancePlan } from '../../../fleet/application/use-cases/delete-maintenance-plan.js';
import { InviteDriver } from '../../../fleet/application/use-cases/invite-driver.js';
import { RecordOdometerReading } from '../../../fleet/application/use-cases/record-odometer-reading.js';
import { RemoveDriver } from '../../../fleet/application/use-cases/remove-driver.js';
import { UpdateVehicle } from '../../../fleet/application/use-cases/update-vehicle.js';
import { carlos, donoA, donoB, strada } from '../../../fleet/testing/fleet-test-kit.js';
import { User } from '../../../identity/domain/user.js';
import { alertsTestKit, type AlertsTestKit } from '../../testing/alerts-test-kit.js';
import { RunDailyAlerts } from './run-daily-alerts.js';

describe('RunDailyAlerts', () => {
  let kit: AlertsTestKit;
  let run: RunDailyAlerts;
  let stradaId: string;
  let planId: string;

  /** Strada da Ana: seguro em 10 dias e óleo atrasado 100 km. */
  beforeEach(async () => {
    kit = alertsTestKit();
    run = new RunDailyAlerts(kit);
    stradaId = (
      await new CreateVehicle(kit).execute(donoA, {
        ...strada,
        currentKm: 50_100,
        insuranceDue: '2026-12-14',
      })
    ).id;
    planId = (
      await new CreateMaintenancePlan(kit).execute(donoA, stradaId, {
        type: 'OIL_CHANGE',
        intervalKm: 10_000,
        lastDoneKm: 40_000,
      })
    ).id;
  });

  it('um resumo para a dona com os dois itens; segunda rodada no mesmo dia não envia nada', async () => {
    expect(await run.execute()).toEqual({ fleets: 2, emails: 1, alerts: 2 });
    expect(kit.mail.sent).toHaveLength(1);
    const msg = kit.mail.sent[0];
    expect(msg).toMatchObject({ to: 'ana@exemplo.com', subject: 'Resumo de alertas' });
    expect(msg.text).toContain('Seguro · ABC1D23 — vence em 10 dias (14/12/2026)');
    expect(msg.text).toContain('Troca de óleo · ABC1D23 — atrasada há 100 km');
    expect(msg.text).toContain('http://localhost:4200/painel');

    expect(await run.execute()).toEqual({ fleets: 2, emails: 0, alerts: 0 });
    expect(kit.mail.sent).toHaveLength(1);
  });

  it('marco novo (15 → 7 dias) reenvia só o item novo', async () => {
    await run.execute();
    kit.clock.set('2026-12-08T15:00:00Z');
    expect(await run.execute()).toMatchObject({ emails: 1, alerts: 1 });
    const msg = kit.mail.last()!;
    expect(msg.text).toContain('Seguro · ABC1D23 — vence em 6 dias');
    expect(msg.text).not.toContain('Troca de óleo');
  });

  it('próxima → atrasada gera aviso novo da manutenção', async () => {
    const stradaB = (await new CreateVehicle(kit).execute(donoB, { ...strada, currentKm: 49_600 }))
      .id;
    await new CreateMaintenancePlan(kit).execute(donoB, stradaB, {
      type: 'TIRES',
      intervalKm: 10_000,
      lastDoneKm: 40_000,
    });
    await run.execute();
    expect(kit.mail.sent.find((m) => m.to === 'bruno@exemplo.com')?.text).toContain(
      'faltam 400 km',
    );

    await new RecordOdometerReading(kit).execute(donoB, stradaB, { km: 50_001 });
    expect(await run.execute()).toMatchObject({ emails: 1, alerts: 1 });
    expect(kit.mail.last()).toMatchObject({ to: 'bruno@exemplo.com' });
    expect(kit.mail.last()!.text).toContain('Pneus · ABC1D23 — atrasada há 1 km');
  });

  it('documento renovado e vencendo de novo gera aviso do novo ciclo', async () => {
    await run.execute();
    await new UpdateVehicle(kit).execute(donoA, stradaId, { insuranceDue: '2026-12-20' });
    expect(await run.execute()).toMatchObject({ emails: 1, alerts: 1 });
    expect(kit.mail.last()!.text).toContain('Seguro · ABC1D23 — vence em 16 dias (20/12/2026)');
  });

  it('frota sem novidade não recebe; dono pendente não é verificado', async () => {
    const bruno = kit.owners.users.get(donoB.userId)!;
    kit.owners.users.set(donoB.userId, User.restore({ ...props(bruno), status: 'PENDING' }));
    await new CreateVehicle(kit).execute(donoB, { ...strada, insuranceDue: '2026-12-05' });
    expect(await run.execute()).toEqual({ fleets: 1, emails: 1, alerts: 2 });
    expect(kit.mail.sent.map((m) => m.to)).toEqual(['ana@exemplo.com']);
  });

  it('motorista removido e plano excluído não geram alerta', async () => {
    const { id: driverId } = await new InviteDriver(kit).execute(donoA, {
      ...carlos,
      cnhDue: '2026-12-10',
    });
    await new RemoveDriver(kit).execute(donoA, driverId);
    await new DeleteMaintenancePlan(kit).execute(donoA, planId);
    expect(await run.execute()).toMatchObject({ emails: 1, alerts: 1 });
    expect(kit.mail.last()!.text).not.toContain('CNH');
    expect(kit.mail.last()!.text).not.toContain('Troca de óleo');
  });

  it('duas frotas sem mistura', async () => {
    await new CreateVehicle(kit).execute(donoB, {
      ...strada,
      plate: 'XYZ9876',
      ipvaDue: '2026-12-01',
    });
    expect(await run.execute()).toEqual({ fleets: 2, emails: 2, alerts: 3 });
    const ana = kit.mail.sent.find((m) => m.to === 'ana@exemplo.com')!;
    const bruno = kit.mail.sent.find((m) => m.to === 'bruno@exemplo.com')!;
    expect(ana.text).not.toContain('XYZ');
    expect(bruno.text).toContain('IPVA · XYZ-9876 — venceu há 3 dias');
    expect(bruno.text).not.toContain('ABC');
  });

  it('envio recusado (false) não registra e tenta de novo na próxima', async () => {
    kit.mail.refuse = true;
    expect(await run.execute()).toEqual({ fleets: 2, emails: 0, alerts: 0 });
    expect(kit.alertLogs.logs).toEqual([]);
    expect(kit.warnings[0]).toContain('não enviado');

    kit.mail.refuse = false;
    expect(await run.execute()).toMatchObject({ emails: 1, alerts: 2 });
  });

  it('exceção numa frota não impede a próxima', async () => {
    await new CreateVehicle(kit).execute(donoB, { ...strada, ipvaDue: '2026-12-01' });
    const list = kit.vehicles.list.bind(kit.vehicles);
    kit.vehicles.list = (fleetId, assignedTo) =>
      fleetId === donoA.fleetId
        ? Promise.reject(new Error('banco fora'))
        : list(fleetId, assignedTo);
    expect(await run.execute()).toEqual({ fleets: 2, emails: 1, alerts: 1 });
    expect(kit.mail.last()).toMatchObject({ to: 'bruno@exemplo.com' });
    expect(kit.warnings[0]).toContain('banco fora');
  });
});

function props(u: User) {
  const { id, name, email, passwordHash, role, status, fleetId } = u;
  return { id, name, email, passwordHash, role, status, fleetId };
}
