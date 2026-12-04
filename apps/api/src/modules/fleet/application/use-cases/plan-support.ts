import type { Actor } from '../../../../shared/application/actor.js';
import { FleetErrors } from '../../domain/errors.js';
import type { FleetDeps } from '../fleet-deps.js';

/** Plano e veículo dele, ambos da frota do ator; senão `PLAN_NOT_FOUND`. */
export async function findPlanWithVehicle(
  deps: Pick<FleetDeps, 'vehicles' | 'plans'>,
  actor: Actor,
  id: string,
) {
  const plan = await deps.plans.findById(actor.fleetId, id);
  const vehicle = plan && (await deps.vehicles.findById(actor.fleetId, plan.vehicleId));
  if (!plan || !vehicle) throw FleetErrors.planNotFound();
  return { plan, vehicle };
}
