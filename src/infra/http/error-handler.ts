import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { DomainError, NotFoundError } from '../../application/errors';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: err.issues.map((issue) => issue.message).join(', '),
    });
  }

  if (err instanceof NotFoundError) {
    return res.status(404).json({ error: err.code, message: err.message });
  }

  if (err instanceof DomainError) {
    return res.status(400).json({ error: err.code, message: err.message });
  }

  console.error(err);
  return res.status(500).json({ error: 'INTERNAL_SERVER_ERROR', message: 'Unexpected error' });
}
