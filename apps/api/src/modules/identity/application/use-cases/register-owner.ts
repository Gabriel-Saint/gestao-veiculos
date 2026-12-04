import {
  accountExistsMail,
  confirmEmailMail,
} from '../../../mail/application/templates/auth-emails.js';
import { Email } from '../../domain/email.js';
import { Fleet } from '../../domain/fleet.js';
import { PasswordPolicy } from '../../domain/password-policy.js';
import { User } from '../../domain/user.js';
import { issueEmailToken, link } from '../email-tokens.js';
import type { IdentityDeps } from '../identity-deps.js';

type Deps = Pick<
  IdentityDeps,
  'users' | 'tokens' | 'tokenGenerator' | 'hasher' | 'mail' | 'clock' | 'ids' | 'config'
>;

export interface RegisterOwnerInput {
  name: string;
  email: string;
  password: string;
  /** Nome da empresa; sem ele a frota vira "Frota de {nome}". */
  fleetName?: string;
}

/**
 * Cadastro do dono + frota. A resposta é a mesma exista ou não a conta (FR-005):
 * pendente → reenvia a confirmação; ativa → avisa por e-mail que a conta já existe.
 */
export class RegisterOwner {
  constructor(private readonly deps: Deps) {}

  async execute(input: RegisterOwnerInput): Promise<void> {
    const email = Email.create(input.email);
    const name = User.validName(input.name);
    PasswordPolicy.check(input.password);
    // valida antes de qualquer efeito; a frota de verdade é criada abaixo
    Fleet.forOwner('', { id: '', name }, input.fleetName);

    const existing = await this.deps.users.findByEmail(email.value);
    if (existing) return this.handleExisting(existing);

    const user = User.registerOwner({
      id: this.deps.ids.next(),
      name,
      email,
      passwordHash: await this.deps.hasher.hash(input.password),
      fleetId: this.deps.ids.next(),
    });
    await this.deps.users.createOwnerWithFleet(
      user,
      Fleet.forOwner(user.fleetId!, user, input.fleetName),
    );
    await this.sendConfirmation(user);
  }

  private async handleExisting(user: User): Promise<void> {
    if (!user.isActive) return this.sendConfirmation(user);
    const { appUrl } = this.deps.config;
    await this.deps.mail.send(
      accountExistsMail({
        to: user.email,
        name: user.name,
        loginLink: `${appUrl}/login`,
        resetLink: `${appUrl}/esqueci-senha`,
      }),
    );
  }

  private async sendConfirmation(user: User): Promise<void> {
    const token = await issueEmailToken(this.deps, user, 'CONFIRM_EMAIL');
    await this.deps.mail.send(
      confirmEmailMail({
        to: user.email,
        name: user.name,
        link: link(this.deps.config.appUrl, '/confirmar-email', token),
      }),
    );
  }
}
