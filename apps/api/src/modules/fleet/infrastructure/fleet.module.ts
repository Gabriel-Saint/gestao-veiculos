import { Module, type Provider } from '@nestjs/common';
import { CLOCK, type Clock } from '../../../shared/application/ports/clock.js';
import { ID_GENERATOR, type IdGenerator } from '../../../shared/application/ports/id-generator.js';
import { FLEET_DEPS, type FleetDeps } from '../application/fleet-deps.js';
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
  inject: [VEHICLE_REPOSITORY, CLOCK, ID_GENERATOR],
  useFactory: (vehicles: VehicleRepository, clock: Clock, ids: IdGenerator): FleetDeps => ({
    vehicles,
    clock,
    ids,
  }),
};

const useCases = [
  ListVehicles,
  CreateVehicle,
  GetVehicle,
  UpdateVehicle,
  DeleteVehicle,
  RecordOdometerReading,
  ListOdometerReadings,
];

@Module({
  controllers: [VehiclesController],
  providers: [
    { provide: VEHICLE_REPOSITORY, useClass: PrismaVehicleRepository },
    depsProvider,
    ...useCases.map((UseCase): Provider => ({
      provide: UseCase,
      inject: [FLEET_DEPS],
      useFactory: (deps: FleetDeps) => new UseCase(deps),
    })),
  ],
})
export class FleetModule {}
