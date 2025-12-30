import { HttpMercadoPagoClient } from '../infra/mercado-pago/mercado-pago.client';
import { CreatePreferenceInput, PreferenceResponse } from '../application/ports/mercado-pago.client';
import { env } from '../config/env';
import { DomainError } from '../application/errors';

export async function createPreferenceActivity(
  input: CreatePreferenceInput,
): Promise<PreferenceResponse> {
  if (!env.mercadoPagoAccessToken) {
    throw new DomainError('MERCADO_PAGO_ACCESS_TOKEN is required to run Temporal workflow');
  }

  const client = new HttpMercadoPagoClient(env.mercadoPagoAccessToken);
  return client.createPreference(input);
}
