import axios, { AxiosInstance } from 'axios';
import { DomainError } from '../../application/errors';
import {
  CreatePreferenceInput,
  MercadoPagoClient,
  PreferenceResponse,
} from '../../application/ports/mercado-pago.client';

export class HttpMercadoPagoClient implements MercadoPagoClient {
  private readonly http: AxiosInstance;

  constructor(private readonly accessToken: string) {
    this.http = axios.create({
      baseURL: 'https://api.mercadopago.com',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 8000,
    });
  }

  async createPreference(input: CreatePreferenceInput): Promise<PreferenceResponse> {
    if (!this.accessToken) {
      throw new DomainError('Mercado Pago access token is required');
    }

    try {
      const payload = {
        items: [
          {
            title: input.title,
            description: input.description,
            quantity: 1,
            unit_price: input.amount,
          },
        ],
        notification_url: input.notificationUrl,
        external_reference: input.externalReference,
        payer: {
          identification: {
            type: 'CPF',
            number: input.payerCpf,
          },
        },
      };

      const response = await this.http.post('/checkout/preferences', payload);
      const data = response.data;

      return {
        id: data.id,
        initPoint: data.init_point,
      };
    } catch (error: any) {
      const reason = error?.response?.data?.message ?? error?.message ?? 'unknown error';
      throw new DomainError(`Failed to create Mercado Pago preference: ${reason}`);
    }
  }
}
