import { Router } from 'express';
import { CreatePaymentUseCase } from '../../application/use-cases/create-payment.use-case';
import { GetPaymentUseCase } from '../../application/use-cases/get-payment.use-case';
import { HandleMercadoPagoWebhookUseCase } from '../../application/use-cases/handle-mercado-pago-webhook.use-case';
import { ListPaymentsUseCase } from '../../application/use-cases/list-payments.use-case';
import { UpdatePaymentUseCase } from '../../application/use-cases/update-payment.use-case';
import {
  createPaymentSchema,
  listPaymentSchema,
  updatePaymentSchema,
  webhookSchema,
} from './validators/payment-schemas';

type Dependencies = {
  createPayment: CreatePaymentUseCase;
  getPayment: GetPaymentUseCase;
  listPayments: ListPaymentsUseCase;
  updatePayment: UpdatePaymentUseCase;
  handleWebhook: HandleMercadoPagoWebhookUseCase;
};

const serializePayment = (payment: any) => ({
  ...payment,
  createdAt: payment.createdAt.toISOString(),
  updatedAt: payment.updatedAt.toISOString(),
});

export const createPaymentRouter = (deps: Dependencies) => {
  const router = Router();

  router.post('/payment', async (req, res, next) => {
    try {
      const body = createPaymentSchema.parse(req.body);
      const result = await deps.createPayment.execute(body);

      return res.status(201).json({
        payment: serializePayment(result.payment),
        preference: result.preference ?? null,
      });
    } catch (error) {
      return next(error);
    }
  });

  router.put('/payment/:id', async (req, res, next) => {
    try {
      const body = updatePaymentSchema.parse(req.body);
      const updateInput = { id: req.params.id } as const;
      const payment = await deps.updatePayment.execute({
        ...updateInput,
        ...(body.status ? { status: body.status } : {}),
        ...(body.description ? { description: body.description } : {}),
      });
      return res.status(200).json({ payment: serializePayment(payment) });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/payment/:id', async (req, res, next) => {
    try {
      const payment = await deps.getPayment.execute(req.params.id);
      return res.status(200).json({ payment: serializePayment(payment) });
    } catch (error) {
      return next(error);
    }
  });

  router.get('/payment', async (req, res, next) => {
    try {
      const query = listPaymentSchema.parse(req.query);
      const payments = await deps.listPayments.execute({
        ...(query.cpf ? { cpf: query.cpf } : {}),
        ...(query.paymentMethod ? { paymentMethod: query.paymentMethod } : {}),
      });

      return res.status(200).json({
        payments: payments.map(serializePayment),
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/payment/mercado-pago/webhook', async (req, res, next) => {
    try {
      const body = webhookSchema.parse(req.body);
      const payment = await deps.handleWebhook.execute({
        externalReference: body.external_reference,
        ...(body.status ? { status: body.status } : {}),
      });
      return res.status(200).json({ payment: serializePayment(payment) });
    } catch (error) {
      return next(error);
    }
  });

  return router;
};
