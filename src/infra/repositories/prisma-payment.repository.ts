import { Payment as PrismaPayment, Prisma } from '@prisma/client';
import { Payment, PaymentFilters } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';
import { prisma } from '../prisma/client';

const toDomain = (payment: PrismaPayment): Payment => ({
  id: payment.id,
  cpf: payment.cpf,
  description: payment.description,
  amount: (payment.amount as Prisma.Decimal).toNumber(),
  paymentMethod: payment.paymentMethod,
  status: payment.status,
  mercadoPagoPreferenceId: payment.mercadoPagoPreferenceId,
  mercadoPagoInitPoint: payment.mercadoPagoInitPoint,
  createdAt: payment.createdAt,
  updatedAt: payment.updatedAt,
});

const toPersistence = (payment: Payment) => ({
  id: payment.id,
  cpf: payment.cpf,
  description: payment.description,
  amount: payment.amount,
  paymentMethod: payment.paymentMethod,
  status: payment.status,
  mercadoPagoPreferenceId: payment.mercadoPagoPreferenceId ?? null,
  mercadoPagoInitPoint: payment.mercadoPagoInitPoint ?? null,
  createdAt: payment.createdAt,
  updatedAt: payment.updatedAt,
});

export class PrismaPaymentRepository implements PaymentRepository {
  async create(payment: Payment): Promise<void> {
    await prisma.payment.create({
      data: toPersistence(payment),
    });
  }

  async update(payment: Payment): Promise<void> {
    await prisma.payment.update({
      where: { id: payment.id },
      data: toPersistence(payment),
    });
  }

  async findById(id: string): Promise<Payment | null> {
    const payment = await prisma.payment.findUnique({ where: { id } });
    return payment ? toDomain(payment) : null;
  }

  async findAll(filters: PaymentFilters = {}): Promise<Payment[]> {
    const payments = await prisma.payment.findMany({
      where: {
        ...(filters.cpf ? { cpf: filters.cpf } : {}),
        ...(filters.paymentMethod ? { paymentMethod: filters.paymentMethod } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return payments.map(toDomain);
  }
}
