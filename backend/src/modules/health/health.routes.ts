import { Router } from 'express';
import { isSupabaseConfigured } from '../../config/env.js';
import { sendSuccess } from '../../utils/response.js';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  sendSuccess(req, res, {
    status: 'ok',
    service: 'nexora-api',
    supabaseConfigured: isSupabaseConfigured,
    timestamp: new Date().toISOString(),
  });
});
