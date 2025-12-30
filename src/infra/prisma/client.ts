import { PrismaClient } from '@prisma/client';
import { env } from '../../config/env';

export const prisma = new PrismaClient({
  ...(env.databaseUrl
    ? {
        datasources: {
          db: { url: env.databaseUrl },
        },
      }
    : {}),
});
