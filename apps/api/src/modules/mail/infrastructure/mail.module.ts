import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../shared/infrastructure/config.js';
import { MAIL_SENDER } from '../application/ports/mail-sender.js';
import { DevMailController } from './dev-mail.controller.js';
import { createMailSender } from './mail-sender.factory.js';

@Global()
@Module({
  controllers: [DevMailController],
  providers: [
    {
      provide: MAIL_SENDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        createMailSender({
          MAIL_DRIVER: config.get('MAIL_DRIVER'),
          MAIL_FROM: config.get('MAIL_FROM'),
          SMTP_HOST: config.get('SMTP_HOST'),
          SMTP_PORT: config.get('SMTP_PORT'),
        }),
    },
  ],
  exports: [MAIL_SENDER],
})
export class MailModule {}
