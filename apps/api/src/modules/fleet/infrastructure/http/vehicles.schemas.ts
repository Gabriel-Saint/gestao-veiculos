import { z } from 'zod';

// Tipo e forma aqui; regras (placa, ano, km, faixa de datas) ficam no domínio.
const dueDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data no formato AAAA-MM-DD')
  .nullable()
  .optional();
const plate = z.string().max(20);
const model = z.string().max(200);
const year = z.number().int();

export const CreateVehicleBody = z
  .object({
    plate,
    model,
    year,
    currentKm: z.number(),
    licensingDue: dueDate,
    ipvaDue: dueDate,
    insuranceDue: dueDate,
  })
  .strict();
export type CreateVehicleBody = z.infer<typeof CreateVehicleBody>;

/** Sem `currentKm`: a quilometragem só muda por leitura (FR-005). */
export const UpdateVehicleBody = z
  .object({
    plate: plate.optional(),
    model: model.optional(),
    year: year.optional(),
    licensingDue: dueDate,
    ipvaDue: dueDate,
    insuranceDue: dueDate,
  })
  .strict();
export type UpdateVehicleBody = z.infer<typeof UpdateVehicleBody>;

export const OdometerBody = z.object({ km: z.number() }).strict();
export type OdometerBody = z.infer<typeof OdometerBody>;

export const ReadingsQuery = z.object({
  beforeKm: z.coerce.number().int().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ReadingsQuery = z.infer<typeof ReadingsQuery>;
