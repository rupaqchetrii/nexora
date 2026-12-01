import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const searchRouter = Router();

searchRouter.get('/', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      sendSuccess(req, res, { notebooks: [], folders: [] });
      return;
    }

    const [{ data: notebooks }, { data: folders }] = await Promise.all([
      client
        .from('notebooks')
        .select('id, title, description, folder_id, editor_mode, updated_at')
        .eq('user_id', req.user!.id)
        .is('deleted_at', null)
        .ilike('title', `%${q}%`)
        .limit(20),
      client
        .from('folders')
        .select('id, name, parent_id, colour, updated_at')
        .eq('user_id', req.user!.id)
        .is('deleted_at', null)
        .ilike('name', `%${q}%`)
        .limit(20),
    ]);

    sendSuccess(req, res, {
      notebooks: notebooks ?? [],
      folders: folders ?? [],
    });
  } catch (err) {
    next(err);
  }
});
