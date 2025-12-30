import { proxyActivities } from '@temporalio/workflow';
import type * as activities from '../activities';
import { CreatePreferenceInput, PreferenceResponse } from '../../application/ports/mercado-pago.client';

const { createPreferenceActivity } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export async function creditCardPaymentWorkflow(
  input: CreatePreferenceInput,
): Promise<PreferenceResponse> {
  return createPreferenceActivity(input);
}
