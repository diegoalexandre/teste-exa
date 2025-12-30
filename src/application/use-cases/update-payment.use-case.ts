import { PaymentStatus } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';
import { DomainError, NotFoundError } from '../errors';

export interface UpdatePaymentInput {
  id: string;
  status?: PaymentStatus | undefined;
  description?: string | undefined;
}

export class UpdatePaymentUseCase {
  constructor(private readonly repository: PaymentRepository) {}

  async execute(input: UpdatePaymentInput) {
    const payment = await this.repository.findById(input.id);

    if (!payment) {
      throw new NotFoundError(`Payment ${input.id} not found`);
    }

    if (input.status && !['PENDING', 'PAID', 'FAIL'].includes(input.status)) {
      throw new DomainError('Invalid payment status');
    }

    if (input.status) {
      payment.status = input.status;
    }

    if (input.description) {
      payment.description = input.description;
    }

    payment.updatedAt = new Date();

    await this.repository.update(payment);

    return payment;
  }
}
