import { Payment } from '../../domain/payment';
import { CreatePreferenceInput, MercadoPagoClient, PreferenceResponse } from '../ports/mercado-pago.client';
import { DomainError } from '../errors';

export interface CreditCardProcessor {
  process(payment: Payment, request: CreatePreferenceInput): Promise<PreferenceResponse>;
}

export class InlineCreditCardProcessor implements CreditCardProcessor {
  constructor(private readonly mercadoPagoClient: MercadoPagoClient | null) {}

  async process(_payment: Payment, request: CreatePreferenceInput): Promise<PreferenceResponse> {
    if (!this.mercadoPagoClient) {
      throw new DomainError('Mercado Pago client is not configured');
    }
    return this.mercadoPagoClient.createPreference(request);
  }
}
