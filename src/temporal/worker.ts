import { Worker, NativeConnection } from '@temporalio/worker';
import { env } from '../config/env';
import * as activities from './activities';

async function run() {
  const connection = await NativeConnection.connect({ address: env.temporal.address });

  const worker = await Worker.create({
    connection,
    namespace: env.temporal.namespace,
    taskQueue: env.temporal.taskQueue,
    workflowsPath: require.resolve('./workflows/payment.workflow'),
    activities,
  });

  await worker.run();
}

run().catch((err) => {
  console.error('Temporal worker failed', err);
  process.exit(1);
});
