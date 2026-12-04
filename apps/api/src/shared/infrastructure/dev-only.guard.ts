import { CanActivate, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './config.js';

/** Rotas `/dev/*` só existem com NODE_ENV=development; fora disso respondem 404. */
@Injectable()
export class DevOnlyGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Env, true>) {}

  canActivate(): boolean {
    if (this.config.get('NODE_ENV') !== 'development') throw new NotFoundException();
    return true;
  }
}
