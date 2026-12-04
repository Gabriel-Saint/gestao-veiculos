import type { FleetSnapshot } from '../../domain/open-alerts.js';
import type { AlertsDeps } from '../alerts-deps.js';

/** Veículos, motoristas e planos da frota, uma consulta por repositório. */
export async function loadFleet(
  deps: Pick<AlertsDeps, 'vehicles' | 'drivers' | 'plans'>,
  fleetId: string,
): Promise<FleetSnapshot> {
  const [vehicles, drivers, plans] = await Promise.all([
    deps.vehicles.list(fleetId),
    deps.drivers.list(fleetId),
    deps.plans.listByFleet(fleetId),
  ]);
  return { vehicles, drivers, plans };
}
