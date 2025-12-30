import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { execSync } from 'child_process';
import { PrismaClient } from '@prisma/client';
import { MercadoPagoClient, PreferenceResponse } from '../src/application/ports/mercado-pago.client';

const connectionString = process.env.TEST_DATABASE_URL;
const shouldRun = !!connectionString;

class MockMercadoPagoClient implements MercadoPagoClient {
  async createPreference(): Promise<PreferenceResponse> {
    return {
      id: 'pref-integration',
      initPoint: 'https://mp.test/pref-integration',
    };
  }
}

(shouldRun ? describe : describe.skip)('Prisma/Postgres integration', () => {
  const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const env = { ...process.env, DATABASE_URL: connectionString };

  let prisma: PrismaClient;
  let repository: any;
  let createPayment: any;
  let listPayments: any;

  beforeAll(async () => {
    process.env.DATABASE_URL = connectionString;
    process.env.APP_BASE_URL = process.env.APP_BASE_URL ?? 'http://localhost:3000';

    execSync(`${npx} prisma migrate deploy --schema prisma/schema.prisma`, {
      env,
      stdio: 'inherit',
    });

    prisma = new PrismaClient({
      datasources: { db: { url: connectionString } },
    });

    const { PrismaPaymentRepository } = await import('../src/infra/repositories/prisma-payment.repository');
    const { CreatePaymentUseCase } = await import('../src/application/use-cases/create-payment.use-case');
    const { ListPaymentsUseCase } = await import('../src/application/use-cases/list-payments.use-case');
    const { InlineCreditCardProcessor } = await import('../src/application/services/credit-card-processor');

    repository = new PrismaPaymentRepository();
    const mpClient = new MockMercadoPagoClient();
    const processor = new InlineCreditCardProcessor(mpClient);
    createPayment = new CreatePaymentUseCase(repository, mpClient, processor);
    listPayments = new ListPaymentsUseCase(repository);
  });

  beforeEach(async () => {
    await prisma.payment.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('persists credit card payments with preference data', async () => {
    const { payment, preference } = await createPayment.execute({
      cpf: '12345678901',
      description: 'Cartao integration',
      amount: 500,
      paymentMethod: 'CREDIT_CARD',
    });

    expect(preference?.id).toBe('pref-integration');

    const persisted = await repository.findById(payment.id);
    expect(persisted?.mercadoPagoPreferenceId).toBe('pref-integration');
    expect(persisted?.status).toBe('PENDING');
  });

  it('filters payments by CPF and method', async () => {
    await createPayment.execute({
      cpf: '99999999999',
      description: 'PIX one',
      amount: 100,
      paymentMethod: 'PIX',
    });
    await createPayment.execute({
      cpf: '88888888888',
      description: 'Credit one',
      amount: 200,
      paymentMethod: 'CREDIT_CARD',
    });

    const pixOnly = await listPayments.execute({ cpf: '99999999999', paymentMethod: 'PIX' });
    expect(pixOnly).toHaveLength(1);
    expect(pixOnly[0].paymentMethod).toBe('PIX');
  });

  it('updates payment after webhook style status change', async () => {
    const { payment } = await createPayment.execute({
      cpf: '55555555555',
      description: 'Webhook entry',
      amount: 150,
      paymentMethod: 'PIX',
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: 'PAID' },
    });

    const persisted = await repository.findById(payment.id);
    expect(persisted?.status).toBe('PAID');
  });
});
