import type { Actor } from '../../../../shared/application/actor.js';
import { Driver } from '../../domain/driver.js';
import { type DriverView, toDriverView } from '../driver-view.js';
import type { FleetDeps } from '../fleet-deps.js';
import { fleetVehiclesCovering, sendInvite } from './driver-support.js';

export interface InviteDriverInput {
  name: string;
  email: string;
  cnhNumber: string;
  cnhDue: string;
  vehicleIds?: string[];
}

/** Cria o motorista pendente na frota do dono e envia o convite. */
export class InviteDriver {
  constructor(private readonly deps: FleetDeps) {}

  async execute(actor: Actor, input: InviteDriverInput): Promise<DriverView> {
    const driver = Driver.invite({
      id: this.deps.ids.next(),
      userId: this.deps.ids.next(),
      fleetId: actor.fleetId,
      ...input,
    });
    const vehicles = await fleetVehiclesCovering(this.deps, actor.fleetId, driver.vehicleIds);
    await this.deps.drivers.create(driver);
    await sendInvite(this.deps, driver.userId);
    return toDriverView(driver, vehicles, this.deps.clock.now());
  }
}
