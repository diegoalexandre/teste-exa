import { Payment, PaymentFilters } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';

export class ListPaymentsUseCase {
  constructor(private readonly repository: PaymentRepository) {}

  async execute(filters: PaymentFilters = {}): Promise<Payment[]> {
    return this.repository.findAll(filters);
  }
}
