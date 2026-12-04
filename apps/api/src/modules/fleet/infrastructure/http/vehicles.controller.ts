import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import type { Actor } from '../../../../shared/application/actor.js';
import { CurrentActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import { Roles } from '../../../../shared/infrastructure/http/roles.decorator.js';
import { UuidParamPipe } from '../../../../shared/infrastructure/http/uuid-param.pipe.js';
import { CreateVehicle } from '../../application/use-cases/create-vehicle.js';
import { DeleteVehicle } from '../../application/use-cases/delete-vehicle.js';
import { GetVehicle } from '../../application/use-cases/get-vehicle.js';
import { ListOdometerReadings } from '../../application/use-cases/list-odometer-readings.js';
import { ListVehicles } from '../../application/use-cases/list-vehicles.js';
import { RecordOdometerReading } from '../../application/use-cases/record-odometer-reading.js';
import { UpdateVehicle } from '../../application/use-cases/update-vehicle.js';
import { FleetErrors } from '../../domain/errors.js';
import {
  CreateVehicleBody,
  OdometerBody,
  ReadingsQuery,
  UpdateVehicleBody,
} from './vehicles.schemas.js';

/** Id malformado responde igual a veículo inexistente (FR-016). */
const vehicleId = new UuidParamPipe(FleetErrors.vehicleNotFound);

/** Listar, ver e registrar leitura: dono e motorista (escopo nos casos de uso). O resto: só o dono. */
@Controller('vehicles')
export class VehiclesController {
  constructor(
    private readonly listVehicles: ListVehicles,
    private readonly createVehicle: CreateVehicle,
    private readonly getVehicle: GetVehicle,
    private readonly updateVehicle: UpdateVehicle,
    private readonly deleteVehicle: DeleteVehicle,
    private readonly recordReading: RecordOdometerReading,
    private readonly listReadings: ListOdometerReadings,
  ) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.listVehicles.execute(actor);
  }

  @Post()
  @Roles('OWNER')
  @HttpCode(201)
  create(
    @CurrentActor() actor: Actor,
    @Body({ schema: CreateVehicleBody }) body: CreateVehicleBody,
  ) {
    return this.createVehicle.execute(actor, body);
  }

  @Get(':id')
  get(@CurrentActor() actor: Actor, @Param('id', vehicleId) id: string) {
    return this.getVehicle.execute(actor, id);
  }

  @Patch(':id')
  @Roles('OWNER')
  update(
    @CurrentActor() actor: Actor,
    @Param('id', vehicleId) id: string,
    @Body({ schema: UpdateVehicleBody }) body: UpdateVehicleBody,
  ) {
    return this.updateVehicle.execute(actor, id, body);
  }

  @Delete(':id')
  @Roles('OWNER')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Param('id', vehicleId) id: string) {
    await this.deleteVehicle.execute(actor, id);
  }

  @Post(':id/odometer')
  @HttpCode(201)
  record(
    @CurrentActor() actor: Actor,
    @Param('id', vehicleId) id: string,
    @Body({ schema: OdometerBody }) body: OdometerBody,
  ) {
    return this.recordReading.execute(actor, id, body);
  }

  @Get(':id/odometer')
  readings(
    @CurrentActor() actor: Actor,
    @Param('id', vehicleId) id: string,
    @Query({ schema: ReadingsQuery }) query: ReadingsQuery,
  ) {
    return this.listReadings.execute(actor, id, query);
  }
}
