import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { CreatePaymentUseCase } from './application/use-cases/create-payment.use-case';
import { GetPaymentUseCase } from './application/use-cases/get-payment.use-case';
import { HandleMercadoPagoWebhookUseCase } from './application/use-cases/handle-mercado-pago-webhook.use-case';
import { ListPaymentsUseCase } from './application/use-cases/list-payments.use-case';
import { UpdatePaymentUseCase } from './application/use-cases/update-payment.use-case';
import { InlineCreditCardProcessor } from './application/services/credit-card-processor';
import { InMemoryPaymentRepository } from './infra/repositories/in-memory-payment.repository';
import { PrismaPaymentRepository } from './infra/repositories/prisma-payment.repository';
import { HttpMercadoPagoClient } from './infra/mercado-pago/mercado-pago.client';
import { createPaymentRouter } from './infra/http/payment-router';
import { errorHandler } from './infra/http/error-handler';
import { TemporalCreditCardProcessor } from './temporal/temporal-credit-card-processor';

const app = express();
app.use(cors());
app.use(express.json());

const repository = env.databaseUrl
  ? new PrismaPaymentRepository()
  : new InMemoryPaymentRepository();

if (!env.databaseUrl) {
  console.warn('DATABASE_URL not set - using in-memory repository (data will not persist).');
}
const mercadoPagoClient = env.mercadoPagoAccessToken
  ? new HttpMercadoPagoClient(env.mercadoPagoAccessToken)
  : null;

const inlineProcessor = new InlineCreditCardProcessor(mercadoPagoClient);
const creditCardProcessor =
  env.temporal.enabled && mercadoPagoClient
    ? new TemporalCreditCardProcessor(env.temporal.taskQueue)
    : inlineProcessor;

if (env.temporal.enabled && mercadoPagoClient) {
  console.log(
    `Temporal enabled - credit card payments will be orchestrated via task queue "${env.temporal.taskQueue}"`,
  );
} else if (env.temporal.enabled && !mercadoPagoClient) {
  console.warn('TEMPORAL_ENABLED is true but MERCADO_PAGO_ACCESS_TOKEN is not set - falling back.');
}

const createPayment = new CreatePaymentUseCase(repository, mercadoPagoClient, creditCardProcessor);
const getPayment = new GetPaymentUseCase(repository);
const listPayments = new ListPaymentsUseCase(repository);
const updatePayment = new UpdatePaymentUseCase(repository);
const handleWebhook = new HandleMercadoPagoWebhookUseCase(repository);

app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));
app.use('/api', createPaymentRouter({ createPayment, getPayment, listPayments, updatePayment, handleWebhook }));
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`🚀 Payments API running on port ${env.port}`);
  });
}

export { app };
