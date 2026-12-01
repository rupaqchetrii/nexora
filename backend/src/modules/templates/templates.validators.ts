import { z } from 'zod';

export const createTemplateSchema = z.object({
  name: z.string().trim().min(1, 'Template name is required.').max(120),
  category: z.string().trim().min(1).max(60).default('Personal'),
  description: z.string().trim().max(400).default(''),
  pageType: z.enum(['document', 'canvas']).default('document'),
  contentJson: z.record(z.unknown()),
  settingsJson: z.record(z.unknown()).default({}),
});
