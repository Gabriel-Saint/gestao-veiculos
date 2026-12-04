import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import type { Actor } from '../../../../shared/application/actor.js';
import { CurrentActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import { Roles } from '../../../../shared/infrastructure/http/roles.decorator.js';
import { UuidParamPipe } from '../../../../shared/infrastructure/http/uuid-param.pipe.js';
import { CreateMaintenancePlan } from '../../application/use-cases/create-maintenance-plan.js';
import { DeleteMaintenancePlan } from '../../application/use-cases/delete-maintenance-plan.js';
import { ListMaintenancePlans } from '../../application/use-cases/list-maintenance-plans.js';
import { RegisterMaintenanceDone } from '../../application/use-cases/register-maintenance-done.js';
import { UpdateMaintenancePlan } from '../../application/use-cases/update-maintenance-plan.js';
import { FleetErrors } from '../../domain/errors.js';
import { CreatePlanBody, PlanDoneBody, UpdatePlanBody } from './maintenance.schemas.js';

const vehicleId = new UuidParamPipe(FleetErrors.vehicleNotFound);
const planId = new UuidParamPipe(FleetErrors.planNotFound);

/** Planos de manutenção: só o dono. */
@Controller()
@Roles('OWNER')
export class MaintenanceController {
  constructor(
    private readonly listPlans: ListMaintenancePlans,
    private readonly createPlan: CreateMaintenancePlan,
    private readonly updatePlan: UpdateMaintenancePlan,
    private readonly deletePlan: DeleteMaintenancePlan,
    private readonly registerDone: RegisterMaintenanceDone,
  ) {}

  @Get('vehicles/:id/maintenance-plans')
  list(@CurrentActor() actor: Actor, @Param('id', vehicleId) id: string) {
    return this.listPlans.execute(actor, id);
  }

  @Post('vehicles/:id/maintenance-plans')
  @HttpCode(201)
  create(
    @CurrentActor() actor: Actor,
    @Param('id', vehicleId) id: string,
    @Body({ schema: CreatePlanBody }) body: CreatePlanBody,
  ) {
    return this.createPlan.execute(actor, id, body);
  }

  @Patch('maintenance-plans/:id')
  update(
    @CurrentActor() actor: Actor,
    @Param('id', planId) id: string,
    @Body({ schema: UpdatePlanBody }) body: UpdatePlanBody,
  ) {
    return this.updatePlan.execute(actor, id, body);
  }

  @Delete('maintenance-plans/:id')
  @HttpCode(204)
  async remove(@CurrentActor() actor: Actor, @Param('id', planId) id: string) {
    await this.deletePlan.execute(actor, id);
  }

  @Post('maintenance-plans/:id/done')
  @HttpCode(200)
  done(
    @CurrentActor() actor: Actor,
    @Param('id', planId) id: string,
    @Body({ schema: PlanDoneBody }) body: PlanDoneBody,
  ) {
    return this.registerDone.execute(actor, id, body);
  }
}
