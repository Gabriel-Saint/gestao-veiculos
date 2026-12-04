import { Global, Module } from '@nestjs/common';
import { CLOCK } from '../application/ports/clock.js';
import { ID_GENERATOR } from '../application/ports/id-generator.js';
import { HealthController } from './health.controller.js';
import { PrismaService } from './prisma.service.js';
import { SystemClock } from './system-clock.js';
import { UuidGenerator } from './uuid-generator.js';

@Global()
@Module({
  controllers: [HealthController],
  providers: [
    PrismaService,
    { provide: CLOCK, useClass: SystemClock },
    { provide: ID_GENERATOR, useClass: UuidGenerator },
  ],
  exports: [PrismaService, CLOCK, ID_GENERATOR],
})
export class SharedModule {}
