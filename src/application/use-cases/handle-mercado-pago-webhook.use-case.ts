import { PaymentStatus } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';
import { DomainError, NotFoundError } from '../errors';

export interface MercadoPagoWebhookInput {
  externalReference?: string | undefined;
  status?: string | undefined;
}

export class HandleMercadoPagoWebhookUseCase {
  constructor(private readonly repository: PaymentRepository) {}

  async execute(payload: MercadoPagoWebhookInput) {
    const paymentId = payload.externalReference;

    if (!paymentId) {
      throw new DomainError('externalReference (payment id) is required');
    }

    const payment = await this.repository.findById(paymentId);

    if (!payment) {
      throw new NotFoundError(`Payment ${paymentId} not found`);
    }

    const status = this.mapStatus(payload.status);

    if (status) {
      payment.status = status;
      payment.updatedAt = new Date();
      await this.repository.update(payment);
    }

    return payment;
  }

  private mapStatus(status?: string): PaymentStatus | null {
    if (!status) return null;
    const normalized = status.toLowerCase();

    if (['approved', 'authorized', 'paid'].includes(normalized)) return 'PAID';
    if (['rejected', 'cancelled', 'canceled', 'chargeback'].includes(normalized)) return 'FAIL';

    return 'PENDING';
  }
}
