import { z } from 'zod';

// Tipo e forma aqui; faixas (intervalo, km, data) ficam no domínio.
const km = z.number().int();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data no formato AAAA-MM-DD');

export const CreatePlanBody = z
  .object({
    type: z.enum(['OIL_CHANGE', 'TIRES', 'REVIEW']),
    intervalKm: km,
    lastDoneKm: km,
    lastDoneAt: date.optional(),
  })
  .strict();
export type CreatePlanBody = z.infer<typeof CreatePlanBody>;

export const UpdatePlanBody = z.object({ intervalKm: km }).strict();
export type UpdatePlanBody = z.infer<typeof UpdatePlanBody>;

export const PlanDoneBody = z.object({ km, date: date.optional() }).strict();
export type PlanDoneBody = z.infer<typeof PlanDoneBody>;
