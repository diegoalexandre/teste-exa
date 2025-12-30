import { z } from 'zod';

export const paymentMethodSchema = z.enum(['PIX', 'CREDIT_CARD']);

export const createPaymentSchema = z.object({
  cpf: z
    .string()
    .regex(/^\d{11}$/, 'CPF deve conter 11 dígitos numéricos'),
  description: z.string().min(3),
  amount: z.preprocess(
    (value) => (typeof value === 'string' ? Number(value) : value),
    z.number().positive(),
  ),
  paymentMethod: paymentMethodSchema,
});

export const updatePaymentSchema = z
  .object({
    status: z.enum(['PENDING', 'PAID', 'FAIL']).optional(),
    description: z.string().min(1).optional(),
  })
  .refine((data) => data.status || data.description, {
    message: 'Nenhum campo para atualizar foi enviado',
  });

export const listPaymentSchema = z.object({
  cpf: z
    .string()
    .regex(/^\d{11}$/, 'CPF deve conter 11 dígitos numéricos')
    .optional(),
  paymentMethod: paymentMethodSchema.optional(),
});

export const webhookSchema = z.object({
  external_reference: z.string(),
  status: z.string().optional(),
});

export type CreatePaymentBody = z.infer<typeof createPaymentSchema>;
export type UpdatePaymentBody = z.infer<typeof updatePaymentSchema>;
export type ListPaymentQuery = z.infer<typeof listPaymentSchema>;
export type WebhookBody = z.infer<typeof webhookSchema>;
