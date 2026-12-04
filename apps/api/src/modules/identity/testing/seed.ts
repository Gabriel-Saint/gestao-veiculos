import { ConfirmEmail } from '../application/use-cases/confirm-email.js';
import { RegisterOwner } from '../application/use-cases/register-owner.js';
import type { IdentityTestKit } from './identity-test-kit.js';

/** Cadastra (e por padrão confirma) um dono pelo fluxo real dos casos de uso. */
export async function seedOwner(
  kit: IdentityTestKit,
  { email = 'ana@exemplo.com', password = 'segredo123', confirm = true } = {},
) {
  await new RegisterOwner(kit).execute({ name: 'Ana', email, password });
  if (confirm) await new ConfirmEmail(kit).execute({ token: kit.mail.tokenFor(email)! });
  return (await kit.users.findByEmail(email))!;
}
