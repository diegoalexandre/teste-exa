import { describe, expect, it } from 'vitest';
import { InMemoryPaymentRepository } from '../src/infra/repositories/in-memory-payment.repository';
import { CreatePaymentUseCase } from '../src/application/use-cases/create-payment.use-case';
import { UpdatePaymentUseCase } from '../src/application/use-cases/update-payment.use-case';
import { HandleMercadoPagoWebhookUseCase } from '../src/application/use-cases/handle-mercado-pago-webhook.use-case';
import { DomainError } from '../src/application/errors';

describe('Payment use cases edge cases', () => {
  it('throws when credit card is requested without Mercado Pago client', async () => {
    const repo = new InMemoryPaymentRepository();
    const useCase = new CreatePaymentUseCase(repo, null);

    await expect(
      useCase.execute({
        cpf: '12345678901',
        description: 'Cartao sem MP',
        amount: 10,
        paymentMethod: 'CREDIT_CARD',
      }),
    ).rejects.toBeInstanceOf(DomainError);
  });

  it('rejects invalid status on manual update', async () => {
    const repo = new InMemoryPaymentRepository();
    const create = new CreatePaymentUseCase(repo, null);
    const update = new UpdatePaymentUseCase(repo);

    const { payment } = await create.execute({
      cpf: '12345678901',
      description: 'Teste status invalido',
      amount: 50,
      paymentMethod: 'PIX',
    });

    await expect(
      update.execute({
        id: payment.id,
        // @ts-expect-error testing invalid value
        status: 'INVALID',
      }),
    ).rejects.toBeInstanceOf(DomainError);
  });

  it('maps rejected webhook statuses to FAIL and unknown to PENDING', async () => {
    const repo = new InMemoryPaymentRepository();
    const create = new CreatePaymentUseCase(repo, null);
    const webhook = new HandleMercadoPagoWebhookUseCase(repo);

    const { payment } = await create.execute({
      cpf: '12345678901',
      description: 'Webhook edge',
      amount: 80,
      paymentMethod: 'PIX',
    });

    const fail = await webhook.execute({ externalReference: payment.id, status: 'rejected' });
    expect(fail.status).toBe('FAIL');

    const pending = await webhook.execute({ externalReference: payment.id, status: 'in_process' });
    expect(pending.status).toBe('PENDING');
  });
});
