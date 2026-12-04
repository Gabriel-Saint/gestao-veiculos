import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './shared/infrastructure/config.js';
import { IdentityModule } from './modules/identity/infrastructure/identity.module.js';
import { MailModule } from './modules/mail/infrastructure/mail.module.js';
import { SharedModule } from './shared/infrastructure/shared.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    SharedModule,
    MailModule,
  ],
})
export class AppModule {}
