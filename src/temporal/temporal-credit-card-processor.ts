import { Client, Connection } from '@temporalio/client';
import { CreditCardProcessor } from '../application/services/credit-card-processor';
import { CreatePreferenceInput, PreferenceResponse } from '../application/ports/mercado-pago.client';
import { Payment } from '../domain/payment';
import { env } from '../config/env';
import { creditCardPaymentWorkflow } from './workflows/payment.workflow';

export class TemporalCreditCardProcessor implements CreditCardProcessor {
  private clientPromise: Promise<Client> | null = null;

  constructor(private readonly taskQueue = env.temporal.taskQueue) {}

  private async getClient() {
    if (!this.clientPromise) {
      this.clientPromise = (async () => {
        const connection = await Connection.connect({ address: env.temporal.address });
        return new Client({ connection, namespace: env.temporal.namespace });
      })();
    }
    return this.clientPromise;
  }

  async process(payment: Payment, request: CreatePreferenceInput): Promise<PreferenceResponse> {
    const client = await this.getClient();
    const handle = await client.workflow.start(creditCardPaymentWorkflow, {
      taskQueue: this.taskQueue,
      workflowId: `payment-${payment.id}`,
      args: [request],
    });

    return handle.result();
  }
}
