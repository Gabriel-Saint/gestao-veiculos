import { Controller, Get } from '@nestjs/common';
import type { Actor } from '../../../../shared/application/actor.js';
import { CurrentActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import { Roles } from '../../../../shared/infrastructure/http/roles.decorator.js';
import { ListOpenAlerts } from '../../application/use-cases/list-open-alerts.js';

@Controller('alerts')
@Roles('OWNER')
export class AlertsController {
  constructor(private readonly listOpenAlerts: ListOpenAlerts) {}

  @Get()
  list(@CurrentActor() actor: Actor) {
    return this.listOpenAlerts.execute(actor);
  }
}
