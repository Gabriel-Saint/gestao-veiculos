import { Module, type Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { RolesGuard } from '../../../shared/infrastructure/http/roles.guard.js';
import { CLOCK } from '../../../shared/application/ports/clock.js';
import { ID_GENERATOR } from '../../../shared/application/ports/id-generator.js';
import type { Env } from '../../../shared/infrastructure/config.js';
import { MAIL_SENDER } from '../../mail/application/ports/mail-sender.js';
import type { IdentityDeps } from '../application/identity-deps.js';
import { IDENTITY_CONFIG, type IdentityConfig } from '../application/identity-config.js';
import { ACCESS_TOKEN_ISSUER } from '../application/ports/access-token-issuer.js';
import { AUTH_TOKEN_REPOSITORY } from '../application/ports/auth-token-repository.js';
import { PASSWORD_HASHER } from '../application/ports/password-hasher.js';
import { SESSION_REPOSITORY } from '../application/ports/session-repository.js';
import { TOKEN_GENERATOR } from '../application/ports/token-generator.js';
import { USER_REPOSITORY } from '../application/ports/user-repository.js';
import { ConfirmEmail } from '../application/use-cases/confirm-email.js';
import { GetCurrentUser } from '../application/use-cases/get-current-user.js';
import { Login } from '../application/use-cases/login.js';
import { Logout } from '../application/use-cases/logout.js';
import { RefreshSession } from '../application/use-cases/refresh-session.js';
import { RegisterOwner } from '../application/use-cases/register-owner.js';
import { ResendConfirmation } from '../application/use-cases/resend-confirmation.js';
import { RequestPasswordReset } from '../application/use-cases/request-password-reset.js';
import { ResetPassword } from '../application/use-cases/reset-password.js';
import { ChangePassword } from '../application/use-cases/change-password.js';
import { AcceptInvite } from '../application/use-cases/accept-invite.js';
import { GetInvite } from '../application/use-cases/get-invite.js';
import { SendDriverInvite } from '../application/use-cases/send-driver-invite.js';
import { DRIVER_INVITATIONS } from '../../fleet/application/ports/driver-invitations.js';
import { IdentityDriverInvitations } from './identity-driver-invitations.js';
import { AuthController } from './http/auth.controller.js';
import { JwtAuthGuard } from './http/jwt-auth.guard.js';
import { PrismaAuthTokenRepository } from './persistence/prisma-auth-token.repository.js';
import { PrismaSessionRepository } from './persistence/prisma-session.repository.js';
import { PrismaUserRepository } from './persistence/prisma-user.repository.js';
import { Argon2Hasher } from './security/argon2-hasher.js';
import { CryptoTokenGenerator } from './security/crypto-token-generator.js';
import { JwtAccessTokenIssuer } from './security/jwt-access-token-issuer.js';

const ports: Provider[] = [
  { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
  { provide: AUTH_TOKEN_REPOSITORY, useClass: PrismaAuthTokenRepository },
  { provide: SESSION_REPOSITORY, useClass: PrismaSessionRepository },
  { provide: PASSWORD_HASHER, useClass: Argon2Hasher },
  { provide: TOKEN_GENERATOR, useClass: CryptoTokenGenerator },
  {
    provide: IDENTITY_CONFIG,
    inject: [ConfigService],
    useFactory: (c: ConfigService<Env, true>): IdentityConfig => ({
      appUrl: c.get('APP_URL'),
      accessTtlSeconds: c.get('JWT_ACCESS_TTL'),
      refreshDays: c.get('JWT_REFRESH_DAYS'),
    }),
  },
  {
    provide: ACCESS_TOKEN_ISSUER,
    inject: [JwtService, IDENTITY_CONFIG],
    useFactory: (jwt: JwtService, cfg: IdentityConfig) =>
      new JwtAccessTokenIssuer(jwt, cfg.accessTtlSeconds),
  },
];

const IDENTITY_DEPS = Symbol('IdentityDeps');

/** Junta as portas num objeto só; os casos de uso pegam o que precisam dele. */
const depsProvider: Provider = {
  provide: IDENTITY_DEPS,
  inject: [
    IDENTITY_CONFIG,
    CLOCK,
    ID_GENERATOR,
    MAIL_SENDER,
    USER_REPOSITORY,
    AUTH_TOKEN_REPOSITORY,
    SESSION_REPOSITORY,
    PASSWORD_HASHER,
    TOKEN_GENERATOR,
    ACCESS_TOKEN_ISSUER,
  ],
  useFactory: (...d: unknown[]): IdentityDeps => {
    const [
      config,
      clock,
      ids,
      mail,
      users,
      tokens,
      sessions,
      hasher,
      tokenGenerator,
      accessTokens,
    ] = d as [
      IdentityDeps['config'],
      IdentityDeps['clock'],
      IdentityDeps['ids'],
      IdentityDeps['mail'],
      IdentityDeps['users'],
      IdentityDeps['tokens'],
      IdentityDeps['sessions'],
      IdentityDeps['hasher'],
      IdentityDeps['tokenGenerator'],
      IdentityDeps['accessTokens'],
    ];
    return {
      config,
      clock,
      ids,
      mail,
      users,
      tokens,
      sessions,
      hasher,
      tokenGenerator,
      accessTokens,
    };
  },
};

const useCases = [
  RegisterOwner,
  ConfirmEmail,
  ResendConfirmation,
  Login,
  RefreshSession,
  Logout,
  GetCurrentUser,
  RequestPasswordReset,
  ResetPassword,
  ChangePassword,
  GetInvite,
  AcceptInvite,
  SendDriverInvite,
];
const useCaseProviders: Provider[] = useCases.map((UseCase) => ({
  provide: UseCase,
  inject: [IDENTITY_DEPS],
  useFactory: (deps: IdentityDeps) => new UseCase(deps),
}));

@Module({
  controllers: [AuthController],
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (c: ConfigService<Env, true>) => ({ secret: c.get('JWT_SECRET') }),
    }),
  ],
  providers: [
    ...ports,
    depsProvider,
    ...useCaseProviders,
    { provide: DRIVER_INVITATIONS, useClass: IdentityDriverInvitations },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // roda depois do JWT, que põe o actor na requisição
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [DRIVER_INVITATIONS, USER_REPOSITORY],
})
export class IdentityModule {}
