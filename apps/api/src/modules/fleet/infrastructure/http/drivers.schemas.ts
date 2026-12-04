import { z } from 'zod';

// Tipo e forma aqui; regras (nome, CNH, faixa de datas) ficam no domínio.
const name = z.string().max(200);
const cnhNumber = z.string().max(30);
const cnhDue = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data no formato AAAA-MM-DD');
const vehicleIds = z.array(z.uuid()).max(500);

export const InviteDriverBody = z
  .object({
    name,
    email: z.string().max(254),
    cnhNumber,
    cnhDue,
    vehicleIds: vehicleIds.optional(),
  })
  .strict();
export type InviteDriverBody = z.infer<typeof InviteDriverBody>;

/** Sem `email`: o login do motorista não muda. */
export const UpdateDriverBody = z
  .object({
    name: name.optional(),
    cnhNumber: cnhNumber.optional(),
    cnhDue: cnhDue.optional(),
    vehicleIds: vehicleIds.optional(),
  })
  .strict();
export type UpdateDriverBody = z.infer<typeof UpdateDriverBody>;
