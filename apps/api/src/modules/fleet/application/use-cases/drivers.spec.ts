import {
  carlos,
  donoA,
  donoB,
  fleetTestKit,
  type FleetTestKit,
  strada,
} from '../../testing/fleet-test-kit.js';
import { CreateVehicle } from './create-vehicle.js';
import { DeleteVehicle } from './delete-vehicle.js';
import { GetDriver } from './get-driver.js';
import { InviteDriver } from './invite-driver.js';
import { ListDrivers } from './list-drivers.js';
import { RemoveDriver } from './remove-driver.js';
import { ResendInvite } from './resend-invite.js';
import { UpdateDriver } from './update-driver.js';

describe('motoristas', () => {
  let kit: FleetTestKit;
  let invite: InviteDriver;
  let stradaId: string;
  let golId: string;

  beforeEach(async () => {
    kit = fleetTestKit();
    invite = new InviteDriver(kit);
    const create = new CreateVehicle(kit);
    stradaId = (await create.execute(donoA, strada)).id;
    golId = (await create.execute(donoA, { ...strada, plate: 'XYZ9876', model: 'VW Gol' })).id;
  });

  describe('InviteDriver', () => {
    it('cria pendente com CNH normalizada e veículos, e envia o convite', async () => {
      const view = await invite.execute(donoA, { ...carlos, vehicleIds: [stradaId, stradaId] });

      expect(view).toMatchObject({
        name: 'Carlos',
        email: 'carlos@exemplo.com',
        status: 'PENDING',
        cnh: { number: '12345678901', dueDate: '2028-05-10', status: 'OK' },
        vehicles: [{ id: stradaId, plateDisplay: 'ABC1D23', model: 'Fiat Strada' }],
      });
      const stored = await kit.drivers.findById(donoA.fleetId, view.id);
      expect(kit.invitations.sent).toEqual([stored!.userId]);
    });

    it('falha no envio do e-mail não desfaz o convite', async () => {
      kit.invitations.failing = true;
      const view = await invite.execute(donoA, carlos);
      expect(await kit.drivers.findById(donoA.fleetId, view.id)).not.toBeNull();
    });

    it('e-mail já usado por qualquer conta → EMAIL_TAKEN', async () => {
      await expect(
        invite.execute(donoA, { ...carlos, email: 'ANA@exemplo.com' }),
      ).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
      await invite.execute(donoA, carlos);
      await expect(
        invite.execute(donoB, { ...carlos, cnhNumber: '99999999999' }),
      ).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
    });

    it('CNH repetida na frota → CNH_TAKEN; em outra frota é aceita', async () => {
      await invite.execute(donoA, carlos);
      await expect(
        invite.execute(donoA, { ...carlos, email: 'outro@exemplo.com' }),
      ).rejects.toMatchObject({ code: 'CNH_TAKEN' });
      await expect(
        invite.execute(donoB, { ...carlos, email: 'outro@exemplo.com' }),
      ).resolves.toBeDefined();
    });

    it('veículo de outra frota ou inexistente → VEHICLE_NOT_FOUND e nada é gravado', async () => {
      const deB = (await new CreateVehicle(kit).execute(donoB, strada)).id;
      for (const id of [deB, 'nao-existe']) {
        await expect(
          invite.execute(donoA, { ...carlos, vehicleIds: [stradaId, id] }),
        ).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
      }
      expect(await kit.drivers.list(donoA.fleetId)).toHaveLength(0);
      expect(kit.invitations.sent).toHaveLength(0);
    });
  });

  describe('ResendInvite', () => {
    it('pendente recebe novo convite; ativo → DRIVER_ALREADY_ACTIVE; outra frota → 404', async () => {
      const { id } = await invite.execute(donoA, carlos);
      const resend = new ResendInvite(kit);

      await resend.execute(donoA, id);
      expect(kit.invitations.sent).toHaveLength(2);

      await expect(resend.execute(donoB, id)).rejects.toMatchObject({ code: 'DRIVER_NOT_FOUND' });

      const d = await kit.drivers.findById(donoA.fleetId, id);
      kit.drivers.activate(d!.userId);
      await expect(resend.execute(donoA, id)).rejects.toMatchObject({
        code: 'DRIVER_ALREADY_ACTIVE',
      });
    });
  });

  describe('ListDrivers e GetDriver', () => {
    it('lista só a frota, por nome, com placas e estado da CNH', async () => {
      await invite.execute(donoA, { ...carlos, vehicleIds: [golId, stradaId] });
      await invite.execute(donoA, {
        ...carlos,
        name: 'Bia',
        email: 'bia@exemplo.com',
        cnhNumber: '11111111111',
        cnhDue: '2026-12-03',
      });
      await invite.execute(donoB, { ...carlos, email: 'dani@exemplo.com', name: 'Dani' });

      const list = await new ListDrivers(kit).execute(donoA);
      expect(list.map((d) => d.name)).toEqual(['Bia', 'Carlos']);
      expect(list[0].cnh).toMatchObject({ status: 'OVERDUE', days: -1 });
      expect(list[1].vehicles.map((v) => v.plate)).toEqual(['ABC1D23', 'XYZ9876']);

      await expect(new GetDriver(kit).execute(donoB, list[1].id)).rejects.toMatchObject({
        code: 'DRIVER_NOT_FOUND',
      });
      await expect(new GetDriver(kit).execute(donoA, list[1].id)).resolves.toEqual(list[1]);
    });
  });

  describe('UpdateDriver', () => {
    it('troca nome, CNH e o conjunto de veículos de uma vez', async () => {
      const { id } = await invite.execute(donoA, { ...carlos, vehicleIds: [stradaId] });
      const view = await new UpdateDriver(kit).execute(donoA, id, {
        name: 'Carlos Silva',
        cnhNumber: '98765432100',
        cnhDue: '2026-12-14',
        vehicleIds: [golId],
      });
      expect(view).toMatchObject({
        name: 'Carlos Silva',
        cnh: { number: '98765432100', status: 'DUE_SOON', days: 10 },
        vehicles: [{ id: golId }],
      });
    });

    it('inválido, veículo de fora ou CNH de outro motorista não muda nada', async () => {
      const { id } = await invite.execute(donoA, { ...carlos, vehicleIds: [stradaId] });
      await invite.execute(donoA, {
        ...carlos,
        name: 'Bia',
        email: 'bia@exemplo.com',
        cnhNumber: '11111111111',
      });
      const update = new UpdateDriver(kit);

      await expect(
        update.execute(donoA, id, { name: 'X', vehicleIds: ['nao-existe'] }),
      ).rejects.toMatchObject({ code: 'VEHICLE_NOT_FOUND' });
      await expect(update.execute(donoA, id, { cnhNumber: '11111111111' })).rejects.toMatchObject({
        code: 'CNH_TAKEN',
      });
      await expect(update.execute(donoB, id, { name: 'X' })).rejects.toMatchObject({
        code: 'DRIVER_NOT_FOUND',
      });
      const d = await new GetDriver(kit).execute(donoA, id);
      expect(d).toMatchObject({ name: 'Carlos', vehicles: [{ id: stradaId }] });
    });
  });

  describe('RemoveDriver', () => {
    it('remove da frota; segunda vez e outra frota → DRIVER_NOT_FOUND', async () => {
      const { id } = await invite.execute(donoA, carlos);
      const remove = new RemoveDriver(kit);

      await expect(remove.execute(donoB, id)).rejects.toMatchObject({ code: 'DRIVER_NOT_FOUND' });
      await remove.execute(donoA, id);
      expect(await kit.drivers.list(donoA.fleetId)).toHaveLength(0);
      await expect(remove.execute(donoA, id)).rejects.toMatchObject({ code: 'DRIVER_NOT_FOUND' });
    });

    it('excluir um veículo tira a atribuição e mantém o motorista', async () => {
      const { id } = await invite.execute(donoA, { ...carlos, vehicleIds: [stradaId, golId] });
      await new DeleteVehicle(kit).execute(donoA, stradaId);
      const d = await new GetDriver(kit).execute(donoA, id);
      expect(d.vehicles.map((v) => v.id)).toEqual([golId]);
    });
  });
});
