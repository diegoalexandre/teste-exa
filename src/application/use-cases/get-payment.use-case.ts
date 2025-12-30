import { Payment } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';
import { NotFoundError } from '../errors';

export class GetPaymentUseCase {
  constructor(private readonly repository: PaymentRepository) {}

  async execute(id: string): Promise<Payment> {
    const payment = await this.repository.findById(id);

    if (!payment) {
      throw new NotFoundError(`Payment ${id} not found`);
    }

    return payment;
  }
}
