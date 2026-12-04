import { Body, Controller, Get, HttpCode, Inject, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import type { Actor } from '../../../../shared/application/actor.js';
import type { Env } from '../../../../shared/infrastructure/config.js';
import { CurrentActor } from '../../../../shared/infrastructure/http/current-actor.decorator.js';
import { Public } from '../../../../shared/infrastructure/http/public.decorator.js';
import { DomainError } from '../../../../shared/domain/domain-error.js';
import { IDENTITY_CONFIG, type IdentityConfig } from '../../application/identity-config.js';
import type { IssuedSession } from '../../application/session-issuer.js';
import { ConfirmEmail } from '../../application/use-cases/confirm-email.js';
import { GetCurrentUser } from '../../application/use-cases/get-current-user.js';
import { Login } from '../../application/use-cases/login.js';
import { Logout } from '../../application/use-cases/logout.js';
import { RefreshSession } from '../../application/use-cases/refresh-session.js';
import { RegisterOwner } from '../../application/use-cases/register-owner.js';
import { ResendConfirmation } from '../../application/use-cases/resend-confirmation.js';
import { RequestPasswordReset } from '../../application/use-cases/request-password-reset.js';
import { ResetPassword } from '../../application/use-cases/reset-password.js';
import { ChangePassword } from '../../application/use-cases/change-password.js';
import { AcceptInvite } from '../../application/use-cases/accept-invite.js';
import { GetInvite } from '../../application/use-cases/get-invite.js';
import {
  ChangePasswordBody,
  EmailBody,
  LoginBody,
  MESSAGES,
  RegisterBody,
  ResetPasswordBody,
  TokenBody,
} from './auth.schemas.js';
import { refreshCookie } from './refresh-cookie.js';

@Controller('auth')
export class AuthController {
  private readonly secureCookie: boolean;

  constructor(
    private readonly registerOwner: RegisterOwner,
    private readonly confirmEmail: ConfirmEmail,
    private readonly resendConfirmation: ResendConfirmation,
    private readonly login: Login,
    private readonly refreshSession: RefreshSession,
    private readonly logout: Logout,
    private readonly getCurrentUser: GetCurrentUser,
    private readonly requestPasswordReset: RequestPasswordReset,
    private readonly resetPassword: ResetPassword,
    private readonly changePassword: ChangePassword,
    private readonly getInvite: GetInvite,
    private readonly acceptInvite: AcceptInvite,
    @Inject(IDENTITY_CONFIG) private readonly identity: IdentityConfig,
    config: ConfigService<Env, true>,
  ) {
    this.secureCookie = config.get('NODE_ENV') === 'production';
  }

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

  @Public()
  @Post('login')
  @HttpCode(200)
  async signIn(
    @Body({ schema: LoginBody }) body: LoginBody,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respondWithSession(res, await this.login.execute(body));
  }

  @Public()
  @Post('invite-info')
  @HttpCode(200)
  inviteInfo(@Body({ schema: TokenBody }) body: TokenBody) {
    return this.getInvite.execute(body);
  }

  @Public()
  @Post('accept-invite')
  @HttpCode(200)
  async accept(
    @Body({ schema: ResetPasswordBody }) body: ResetPasswordBody,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.respondWithSession(res, await this.acceptInvite.execute(body));
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      const issued = await this.refreshSession.execute({ refreshToken: refreshCookie.read(req) });
      return this.respondWithSession(res, issued);
    } catch (error) {
      if (error instanceof DomainError) refreshCookie.clear(res, this.secureCookie);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  async signOut(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.logout.execute({ refreshToken: refreshCookie.read(req) });
    refreshCookie.clear(res, this.secureCookie);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(202)
  async forgot(@Body({ schema: EmailBody }) body: EmailBody) {
    await this.requestPasswordReset.execute(body);
    return { message: MESSAGES.resetSent };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  async reset(@Body({ schema: ResetPasswordBody }) body: ResetPasswordBody) {
    await this.resetPassword.execute(body);
    return { message: MESSAGES.passwordReset };
  }

  @Post('change-password')
  @HttpCode(204)
  async change(
    @CurrentActor() actor: Actor,
    @Body({ schema: ChangePasswordBody }) body: ChangePasswordBody,
  ) {
    await this.changePassword.execute(actor, body);
  }

  @Get('me')
  me(@CurrentActor() actor: Actor) {
    return this.getCurrentUser.execute(actor);
  }

  private respondWithSession(res: Response, issued: IssuedSession) {
    refreshCookie.set(res, issued.refreshToken, {
      secure: this.secureCookie,
      days: this.identity.refreshDays,
    });
    return { accessToken: issued.accessToken, expiresIn: issued.expiresIn, user: issued.user };
  }
}
