import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '../../../../shared/infrastructure/http/public.decorator.js';
import { ConfirmEmail } from '../../application/use-cases/confirm-email.js';
import { RegisterOwner } from '../../application/use-cases/register-owner.js';
import { ResendConfirmation } from '../../application/use-cases/resend-confirmation.js';
import { EmailBody, MESSAGES, RegisterBody, TokenBody } from './auth.schemas.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerOwner: RegisterOwner,
    private readonly confirmEmail: ConfirmEmail,
    private readonly resendConfirmation: ResendConfirmation,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(202)
  async register(@Body({ schema: RegisterBody }) body: RegisterBody) {
    await this.registerOwner.execute(body);
    return { message: MESSAGES.confirmationSent };
  }

  @Public()
  @Post('confirm-email')
  @HttpCode(200)
  async confirm(@Body({ schema: TokenBody }) body: TokenBody) {
    await this.confirmEmail.execute(body);
    return { message: MESSAGES.emailConfirmed };
  }

  @Public()
  @Post('resend-confirmation')
  @HttpCode(202)
  async resend(@Body({ schema: EmailBody }) body: EmailBody) {
    await this.resendConfirmation.execute(body);
    return { message: MESSAGES.confirmationSent };
  }
}
