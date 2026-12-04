import { Body, Controller, HttpCode, Inject, Post, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { DevOnlyGuard } from '../../../shared/infrastructure/dev-only.guard.js';
import { Public } from '../../../shared/infrastructure/http/public.decorator.js';
import { MAIL_SENDER, type MailSender } from '../application/ports/mail-sender.js';
import { testMail } from '../application/templates/test-mail.js';

const TestMailBody = z.object({ to: z.email().default('dev@localhost') }).default({
  to: 'dev@localhost',
});

@Public()
@Controller('dev')
@UseGuards(DevOnlyGuard)
export class DevMailController {
  constructor(@Inject(MAIL_SENDER) private readonly mail: MailSender) {}

  @Post('test-mail')
  @HttpCode(202)
  async testMail(@Body({ schema: TestMailBody }) body: z.infer<typeof TestMailBody>) {
    await this.mail.send(testMail(body.to));
    return { sent: true, to: body.to };
  }
}
