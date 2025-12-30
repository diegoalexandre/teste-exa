import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import { CreatePaymentUseCase } from '../src/application/use-cases/create-payment.use-case';
import { GetPaymentUseCase } from '../src/application/use-cases/get-payment.use-case';
import { HandleMercadoPagoWebhookUseCase } from '../src/application/use-cases/handle-mercado-pago-webhook.use-case';
import { ListPaymentsUseCase } from '../src/application/use-cases/list-payments.use-case';
import { UpdatePaymentUseCase } from '../src/application/use-cases/update-payment.use-case';
import { InMemoryPaymentRepository } from '../src/infra/repositories/in-memory-payment.repository';
import { createPaymentRouter } from '../src/infra/http/payment-router';
import { errorHandler } from '../src/infra/http/error-handler';

const buildApp = () => {
  const repository = new InMemoryPaymentRepository();
  const createPayment = new CreatePaymentUseCase(repository, null);
  const getPayment = new GetPaymentUseCase(repository);
  const listPayments = new ListPaymentsUseCase(repository);
  const updatePayment = new UpdatePaymentUseCase(repository);
  const handleWebhook = new HandleMercadoPagoWebhookUseCase(repository);

  const app = express();
  app.use(express.json());
  app.use('/api', createPaymentRouter({ createPayment, getPayment, listPayments, updatePayment, handleWebhook }));
  app.use(errorHandler);

  return { app, repository, createPayment };
};

describe('HTTP webhook contract', () => {
  it('updates payment status to PAID', async () => {
    const { app, createPayment } = buildApp();
    const { payment } = await createPayment.execute({
      cpf: '12345678901',
      description: 'Webhook HTTP',
      amount: 200,
      paymentMethod: 'PIX',
    });

    const res = await request(app)
      .post('/api/payment/mercado-pago/webhook')
      .send({ external_reference: payment.id, status: 'approved' })
      .expect(200);

    expect(res.body.payment.status).toBe('PAID');
  });

  it('rejects webhook without external_reference', async () => {
    const { app } = buildApp();

    const res = await request(app).post('/api/payment/mercado-pago/webhook').send({ status: 'approved' }).expect(400);

    expect(res.body.error).toBe('VALIDATION_ERROR');
  });
});
