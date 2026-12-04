import { FleetErrors } from '../../domain/errors.js';
import type { Vehicle } from '../../domain/vehicle.js';
import type { FleetDeps } from '../fleet-deps.js';

/**
 * Veículos da frota, conferindo que todos os `vehicleIds` pedidos são dela: algum inexistente ou de outra
 * frota recusa a operação inteira com `VEHICLE_NOT_FOUND`.
 */
export async function fleetVehiclesCovering(
  deps: Pick<FleetDeps, 'vehicles'>,
  fleetId: string,
  vehicleIds: readonly string[] = [],
): Promise<Vehicle[]> {
  const vehicles = await deps.vehicles.list(fleetId);
  const known = new Set(vehicles.map((v) => v.id));
  if (vehicleIds.some((id) => !known.has(id))) throw FleetErrors.vehicleNotFound();
  return vehicles;
}

/** Pede o e-mail de convite; falha de envio não desfaz nada (o adaptador registra o erro). */
export async function sendInvite(deps: Pick<FleetDeps, 'invitations'>, userId: string) {
  try {
    await deps.invitations.send({ userId });
  } catch {
    // o dono pode reenviar o convite depois (FR-003)
  }
}
