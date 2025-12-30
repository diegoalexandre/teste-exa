export type PaymentMethod = 'PIX' | 'CREDIT_CARD';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAIL';

export interface Payment {
  id: string;
  cpf: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  mercadoPagoPreferenceId?: string | null;
  mercadoPagoInitPoint?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PaymentFilters {
  cpf?: string;
  paymentMethod?: PaymentMethod;
}
