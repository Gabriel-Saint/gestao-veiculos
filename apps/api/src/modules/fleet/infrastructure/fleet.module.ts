import { Module, type Provider } from '@nestjs/common';
import { CLOCK, type Clock } from '../../../shared/application/ports/clock.js';
import { ID_GENERATOR, type IdGenerator } from '../../../shared/application/ports/id-generator.js';
import { IdentityModule } from '../../identity/infrastructure/identity.module.js';
import { FLEET_DEPS, type FleetDeps } from '../application/fleet-deps.js';
import {
  DRIVER_INVITATIONS,
  type DriverInvitations,
} from '../application/ports/driver-invitations.js';
import {
  DRIVER_REPOSITORY,
  type DriverRepository,
} from '../application/ports/driver-repository.js';
import { CreateMaintenancePlan } from '../application/use-cases/create-maintenance-plan.js';
import { DeleteMaintenancePlan } from '../application/use-cases/delete-maintenance-plan.js';
import { ListMaintenancePlans } from '../application/use-cases/list-maintenance-plans.js';
import { RegisterMaintenanceDone } from '../application/use-cases/register-maintenance-done.js';
import { UpdateMaintenancePlan } from '../application/use-cases/update-maintenance-plan.js';
import { GetDriver } from '../application/use-cases/get-driver.js';
import { InviteDriver } from '../application/use-cases/invite-driver.js';
import { ListDrivers } from '../application/use-cases/list-drivers.js';
import { RemoveDriver } from '../application/use-cases/remove-driver.js';
import { ResendInvite } from '../application/use-cases/resend-invite.js';
import { UpdateDriver } from '../application/use-cases/update-driver.js';
import { DriversController } from './http/drivers.controller.js';
import { MaintenanceController } from './http/maintenance.controller.js';
import { PrismaMaintenancePlanRepository } from './persistence/prisma-maintenance-plan.repository.js';
import {
  MAINTENANCE_PLAN_REPOSITORY,
  type MaintenancePlanRepository,
} from '../application/ports/maintenance-plan-repository.js';
import { PrismaDriverRepository } from './persistence/prisma-driver.repository.js';
import {
  VEHICLE_REPOSITORY,
  type VehicleRepository,
} from '../application/ports/vehicle-repository.js';
import { CreateVehicle } from '../application/use-cases/create-vehicle.js';
import { DeleteVehicle } from '../application/use-cases/delete-vehicle.js';
import { GetVehicle } from '../application/use-cases/get-vehicle.js';
import { ListOdometerReadings } from '../application/use-cases/list-odometer-readings.js';
import { ListVehicles } from '../application/use-cases/list-vehicles.js';
import { RecordOdometerReading } from '../application/use-cases/record-odometer-reading.js';
import { UpdateVehicle } from '../application/use-cases/update-vehicle.js';
import { VehiclesController } from './http/vehicles.controller.js';
import { PrismaVehicleRepository } from './persistence/prisma-vehicle.repository.js';

const depsProvider: Provider = {
  provide: FLEET_DEPS,
  inject: [
    VEHICLE_REPOSITORY,
    DRIVER_REPOSITORY,
    DRIVER_INVITATIONS,
    MAINTENANCE_PLAN_REPOSITORY,
    CLOCK,
    ID_GENERATOR,
  ],
  useFactory: (
    vehicles: VehicleRepository,
    drivers: DriverRepository,
    invitations: DriverInvitations,
    plans: MaintenancePlanRepository,
    clock: Clock,
    ids: IdGenerator,
  ): FleetDeps => ({ vehicles, drivers, invitations, plans, clock, ids }),
};

const useCases = [
  ListVehicles,
  CreateVehicle,
  GetVehicle,
  UpdateVehicle,
  DeleteVehicle,
  RecordOdometerReading,
  ListOdometerReadings,
  ListDrivers,
  InviteDriver,
  GetDriver,
  UpdateDriver,
  RemoveDriver,
  ResendInvite,
  ListMaintenancePlans,
  CreateMaintenancePlan,
  UpdateMaintenancePlan,
  DeleteMaintenancePlan,
  RegisterMaintenanceDone,
];

@Module({
  imports: [IdentityModule],
  controllers: [VehiclesController, DriversController, MaintenanceController],
  providers: [
    { provide: VEHICLE_REPOSITORY, useClass: PrismaVehicleRepository },
    { provide: DRIVER_REPOSITORY, useClass: PrismaDriverRepository },
    { provide: MAINTENANCE_PLAN_REPOSITORY, useClass: PrismaMaintenancePlanRepository },
    depsProvider,
    ...useCases.map((UseCase): Provider => ({
      provide: UseCase,
      inject: [FLEET_DEPS],
      useFactory: (deps: FleetDeps) => new UseCase(deps),
    })),
  ],
  exports: [VEHICLE_REPOSITORY, DRIVER_REPOSITORY, MAINTENANCE_PLAN_REPOSITORY],
})
export class FleetModule {}
