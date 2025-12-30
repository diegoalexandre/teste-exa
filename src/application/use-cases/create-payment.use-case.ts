import { v4 as uuidv4 } from 'uuid';
import { Payment, PaymentMethod } from '../../domain/payment';
import { PaymentRepository } from '../../domain/payment-repository';
import { DomainError } from '../errors';
import { CreatePreferenceInput, MercadoPagoClient, PreferenceResponse } from '../ports/mercado-pago.client';
import { env } from '../../config/env';
import { CreditCardProcessor, InlineCreditCardProcessor } from '../services/credit-card-processor';

export interface CreatePaymentInput {
  cpf: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
}

export interface CreatePaymentResult {
  payment: Payment;
  preference?: PreferenceResponse;
}

export class CreatePaymentUseCase {
  constructor(
    private readonly repository: PaymentRepository,
    private readonly mercadoPagoClient: MercadoPagoClient | null,
    private readonly creditCardProcessor?: CreditCardProcessor,
  ) {}

  async execute(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const now = new Date();
    const payment: Payment = {
      id: uuidv4(),
      cpf: input.cpf,
      description: input.description,
      amount: input.amount,
      paymentMethod: input.paymentMethod,
      status: 'PENDING',
      createdAt: now,
    updatedAt: now,
  };

    await this.repository.create(payment);

    let preference: PreferenceResponse | undefined;

    if (input.paymentMethod === 'CREDIT_CARD') {
      const processor =
        this.creditCardProcessor ??
        (this.mercadoPagoClient ? new InlineCreditCardProcessor(this.mercadoPagoClient) : null);

      if (!processor) {
        throw new DomainError('Mercado Pago client is not configured');
      }

      const request: CreatePreferenceInput = {
        title: `Pagamento ${payment.id}`,
        description: payment.description,
        amount: payment.amount,
        payerCpf: payment.cpf,
        externalReference: payment.id,
        notificationUrl: `${env.appBaseUrl}/api/payment/mercado-pago/webhook`,
      };

      preference = await processor.process(payment, request);
      payment.mercadoPagoPreferenceId = preference.id;
      payment.mercadoPagoInitPoint = preference.initPoint;
      payment.updatedAt = new Date();
      await this.repository.update(payment);
    }

    if (preference) {
      return { payment, preference };
    }

    return { payment };
  }
}
