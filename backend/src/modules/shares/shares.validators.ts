import { z } from 'zod';

export const createShareSchema = z.object({
  resourceType: z.enum(['notebook', 'page']).default('notebook'),
  resourceId: z.string().uuid(),
  permission: z.enum(['view']).default('view'),
  expiresInDays: z.number().int().positive().max(365).optional(),
});
