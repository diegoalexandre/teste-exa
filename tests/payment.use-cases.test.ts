import { describe, expect, it } from 'vitest';
import { CreatePaymentUseCase } from '../src/application/use-cases/create-payment.use-case';
import { HandleMercadoPagoWebhookUseCase } from '../src/application/use-cases/handle-mercado-pago-webhook.use-case';
import { UpdatePaymentUseCase } from '../src/application/use-cases/update-payment.use-case';
import { InMemoryPaymentRepository } from '../src/infra/repositories/in-memory-payment.repository';
import { MercadoPagoClient, PreferenceResponse } from '../src/application/ports/mercado-pago.client';

class MockMercadoPagoClient implements MercadoPagoClient {
  async createPreference(): Promise<PreferenceResponse> {
    return {
      id: 'pref-123',
      initPoint: 'https://sandbox.mercadopago.com/init/pref-123',
    };
  }
}

describe('Payment use cases', () => {
  it('creates a PIX payment without calling Mercado Pago', async () => {
    const repo = new InMemoryPaymentRepository();
    const useCase = new CreatePaymentUseCase(repo, null);

    const result = await useCase.execute({
      cpf: '12345678901',
      description: 'Cobrança via PIX',
      amount: 100,
      paymentMethod: 'PIX',
    });

    expect(result.payment.paymentMethod).toBe('PIX');
    expect(result.payment.status).toBe('PENDING');
    expect(result.preference).toBeUndefined();

    const persisted = await repo.findById(result.payment.id);
    expect(persisted?.id).toBe(result.payment.id);
  });

  it('creates a credit card payment and returns preference data', async () => {
    const repo = new InMemoryPaymentRepository();
    const mpClient = new MockMercadoPagoClient();
    const useCase = new CreatePaymentUseCase(repo, mpClient);

    const result = await useCase.execute({
      cpf: '12345678901',
      description: 'Cobrança Cartão',
      amount: 250,
      paymentMethod: 'CREDIT_CARD',
    });

    expect(result.preference?.id).toBe('pref-123');
    expect(result.payment.mercadoPagoPreferenceId).toBe('pref-123');
    expect(result.payment.status).toBe('PENDING');
  });

  it('updates status via webhook mapping approved to PAID', async () => {
    const repo = new InMemoryPaymentRepository();
    const createPayment = new CreatePaymentUseCase(repo, null);
    const webhook = new HandleMercadoPagoWebhookUseCase(repo);

    const { payment } = await createPayment.execute({
      cpf: '12345678901',
      description: 'Webhook teste',
      amount: 300,
      paymentMethod: 'PIX',
    });

    const updated = await webhook.execute({
      externalReference: payment.id,
      status: 'approved',
    });

    expect(updated.status).toBe('PAID');
  });

  it('allows updating a payment status manually', async () => {
    const repo = new InMemoryPaymentRepository();
    const createPayment = new CreatePaymentUseCase(repo, null);
    const updatePayment = new UpdatePaymentUseCase(repo);

    const { payment } = await createPayment.execute({
      cpf: '12345678901',
      description: 'Ajuste manual',
      amount: 50,
      paymentMethod: 'PIX',
    });

    const updated = await updatePayment.execute({
      id: payment.id,
      status: 'FAIL',
      description: 'Erro informado pelo gateway',
    });

    expect(updated.status).toBe('FAIL');
    expect(updated.description).toContain('Erro informado');
  });
});
