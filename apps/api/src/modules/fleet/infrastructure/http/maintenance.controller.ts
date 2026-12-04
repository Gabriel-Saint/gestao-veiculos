import { Controller } from '@nestjs/common';
import { Roles } from '../../../../shared/infrastructure/http/roles.decorator.js';

/** Planos de manutenção: só o dono. */
@Controller()
@Roles('OWNER')
export class MaintenanceController {}
