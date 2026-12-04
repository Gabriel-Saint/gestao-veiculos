import { z } from 'zod';

// Formato e tamanho aqui; regras de negócio (e-mail, nome, senha forte) ficam no domínio.
const email = z.string().max(254);
const password = z.string().min(1).max(200);
const token = z.string().min(1).max(200);

export const RegisterBody = z.object({
  name: z.string().max(200),
  email,
  password,
  fleetName: z.string().max(200).optional(),
});
export type RegisterBody = z.infer<typeof RegisterBody>;

export const LoginBody = z.object({ email, password });
export type LoginBody = z.infer<typeof LoginBody>;

export const TokenBody = z.object({ token });
export type TokenBody = z.infer<typeof TokenBody>;

export const EmailBody = z.object({ email });
export type EmailBody = z.infer<typeof EmailBody>;

export const ResetPasswordBody = z.object({ token, password });
export type ResetPasswordBody = z.infer<typeof ResetPasswordBody>;

export const ChangePasswordBody = z.object({ currentPassword: password, newPassword: password });
export type ChangePasswordBody = z.infer<typeof ChangePasswordBody>;

export const MESSAGES = {
  confirmationSent: 'Enviamos um link de confirmação para o seu e-mail',
  emailConfirmed: 'E-mail confirmado. Você já pode entrar.',
  resetSent: 'Se o e-mail existir, enviamos um link',
  passwordReset: 'Senha redefinida. Entre com a nova senha.',
};
