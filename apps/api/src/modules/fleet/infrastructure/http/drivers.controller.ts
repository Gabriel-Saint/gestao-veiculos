import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import type { Actor } from '../../../../shared/application/actor.js';
import { CurrentActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import { Roles } from '../../../../shared/infrastructure/http/roles.decorator.js';
import { UuidParamPipe } from '../../../../shared/infrastructure/http/uuid-param.pipe.js';
import { GetDriver } from '../../application/use-cases/get-driver.js';
import { InviteDriver } from '../../application/use-cases/invite-driver.js';
import { ListDrivers } from '../../application/use-cases/list-drivers.js';
import { RemoveDriver } from '../../application/use-cases/remove-driver.js';
import { ResendInvite } from '../../application/use-cases/resend-invite.js';
import { UpdateDriver } from '../../application/use-cases/update-driver.js';
import { FleetErrors } from '../../domain/errors.js';
import { InviteDriverBody, UpdateDriverBody } from './drivers.schemas.js';

/** Id malformado responde igual a motorista inexistente (FR-020). */
const driverId = new UuidParamPipe(FleetErrors.driverNotFound);

@Controller('drivers')
@Roles('OWNER')
export class DriversController {
  constructor(
    private readonly listDrivers: ListDrivers,
    private readonly inviteDriver: InviteDriver,
    private readonly getDriver: GetDriver,
    private readonly updateDriver: UpdateDriver,
    private readonly removeDriver: RemoveDriver,
    private readonly resendInvite: ResendInvite,
  ) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.listDrivers.execute(actor);
  }

  @Post()
  @HttpCode(201)
  invite(@CurrentActor() actor: Actor, @Body({ schema: InviteDriverBody }) body: InviteDriverBody) {
    return this.inviteDriver.execute(actor, body);
  }

  @Get(':id')
  get(@CurrentActor() actor: Actor, @Param('id', driverId) id: string) {
    return this.getDriver.execute(actor, id);
  }

  @Patch(':id')
  update(
    @CurrentActor() actor: Actor,
    @Param('id', driverId) id: string,
    @Body({ schema: UpdateDriverBody }) body: UpdateDriverBody,
  ) {
    return this.updateDriver.execute(actor, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Param('id', driverId) id: string) {
    await this.removeDriver.execute(actor, id);
  }

  @Post(':id/invite')
  @HttpCode(202)
  async resend(@CurrentActor() actor: Actor, @Param('id', driverId) id: string) {
    await this.resendInvite.execute(actor, id);
    return { message: 'Convite reenviado' };
  }
}
