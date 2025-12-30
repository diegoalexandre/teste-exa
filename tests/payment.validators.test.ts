import { describe, expect, it } from 'vitest';
import { createPaymentSchema, updatePaymentSchema, webhookSchema } from '../src/infra/http/validators/payment-schemas';

describe('Payment validators', () => {
  it('coerces amount from string to number', () => {
    const parsed = createPaymentSchema.parse({
      cpf: '12345678901',
      description: 'Teste',
      amount: '12.50',
      paymentMethod: 'PIX',
    });

    expect(parsed.amount).toBe(12.5);
  });

  it('requires at least one field on update', () => {
    expect(() => updatePaymentSchema.parse({})).toThrow();
    expect(() =>
      updatePaymentSchema.parse({
        status: 'PAID',
      }),
    ).not.toThrow();
  });

  it('validates webhook payload', () => {
    const parsed = webhookSchema.parse({ external_reference: 'abc', status: 'approved' });
    expect(parsed.external_reference).toBe('abc');
    expect(() => webhookSchema.parse({ status: 'approved' })).toThrow();
  });
});
