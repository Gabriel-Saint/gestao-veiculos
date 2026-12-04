import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';
import { assignedScope } from '../vehicle-access.js';
import { toOdometerPage, type OdometerReadingOut } from '../vehicle-view.js';

/** Registra uma leitura estritamente maior que a atual. */
export class RecordOdometerReading {
  constructor(private readonly deps: FleetDeps) {}

  async execute(
    actor: Actor,
    vehicleId: string,
    input: { km: number },
  ): Promise<OdometerReadingOut> {
    const vehicle = await this.deps.vehicles.findById(
      actor.fleetId,
      vehicleId,
      await assignedScope(this.deps, actor),
    );
    if (!vehicle) throw FleetErrors.vehicleNotFound();

    // regra no domínio; o repositório repete a condição de forma atômica para leituras simultâneas
    const reading = vehicle.recordReading(
      input.km,
      actor.userId,
      this.deps.clock.now(),
      this.deps.ids.next(),
    );
    await this.deps.vehicles.recordReading(actor.fleetId, reading);

    const [saved] = await this.deps.vehicles.listReadings(actor.fleetId, vehicleId, {
      beforeKm: reading.km + 1,
      limit: 1,
    });
    return toOdometerPage([saved], 1).items[0];
  }
}
