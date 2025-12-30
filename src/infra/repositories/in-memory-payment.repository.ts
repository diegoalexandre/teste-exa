import { Payment, PaymentFilters } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';

export class InMemoryPaymentRepository implements PaymentRepository {
  private readonly store = new Map<string, Payment>();

  async create(payment: Payment): Promise<void> {
    this.store.set(payment.id, { ...payment });
  }

  async update(payment: Payment): Promise<void> {
    this.store.set(payment.id, { ...payment });
  }

  async findById(id: string): Promise<Payment | null> {
    const payment = this.store.get(id);
    return payment ? { ...payment } : null;
  }

  async findAll(filters: PaymentFilters = {}): Promise<Payment[]> {
    const values = Array.from(this.store.values());

    return values
      .filter((payment) => {
        if (filters.cpf && payment.cpf !== filters.cpf) return false;
        if (filters.paymentMethod && payment.paymentMethod !== filters.paymentMethod) return false;
        return true;
      })
      .map((payment) => ({ ...payment }));
  }
}
