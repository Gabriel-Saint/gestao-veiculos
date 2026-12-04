import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AlertsModule } from './modules/alerts/infrastructure/alerts.module.js';
import { FleetModule } from './modules/fleet/infrastructure/fleet.module.js';
import { IdentityModule } from './modules/identity/infrastructure/identity.module.js';
import { MailModule } from './modules/mail/infrastructure/mail.module.js';
import { validateEnv } from './shared/infrastructure/config.js';
import { SharedModule } from './shared/infrastructure/shared.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    SharedModule,
    MailModule,
    IdentityModule,
    FleetModule,
    ScheduleModule.forRoot(),
    AlertsModule,
  ],
})
export class AppModule {}
