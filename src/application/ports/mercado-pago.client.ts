export interface CreatePreferenceInput {
  title: string;
  description: string;
  amount: number;
  payerCpf: string;
  externalReference: string;
  notificationUrl: string;
}

export interface PreferenceResponse {
  id: string;
  initPoint: string;
}

export interface MercadoPagoClient {
  createPreference(input: CreatePreferenceInput): Promise<PreferenceResponse>;
}
