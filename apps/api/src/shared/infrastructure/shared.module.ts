import { Global, Module } from '@nestjs/common';
import { CLOCK } from '../application/ports/clock.js';
import { HealthController } from './health.controller.js';
import { PrismaService } from './prisma.service.js';
import { SystemClock } from './system-clock.js';

@Global()
@Module({
  controllers: [HealthController],
  providers: [PrismaService, { provide: CLOCK, useClass: SystemClock }],
  exports: [PrismaService, CLOCK],
})
export class SharedModule {}
