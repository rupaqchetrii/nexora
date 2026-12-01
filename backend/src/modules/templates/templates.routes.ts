import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { createTemplateSchema } from './templates.validators.js';

export const templatesRouter = Router();

templatesRouter.use(authGuard);

/** GET list system and user's personal templates */
templatesRouter.get('/', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('templates')
      .select('*')
      .or(`is_system.eq.true,user_id.eq.${req.user!.id}`)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'TEMPLATES_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

/** POST save a personal template */
templatesRouter.post('/', async (req, res, next) => {
  try {
    const body = createTemplateSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('templates')
      .insert({
        user_id: req.user!.id,
        name: body.name,
        category: body.category,
        description: body.description,
        page_type: body.pageType,
        content_json: body.contentJson,
        settings_json: body.settingsJson,
        is_system: false,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'TEMPLATE_CREATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

/** DELETE a personal template */
templatesRouter.delete('/:id', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { error } = await client
      .from('templates')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .eq('is_system', false);

    if (error) throw new AppError(error.message, 400, 'TEMPLATE_DELETE_FAILED');
    sendSuccess(req, res, null, 204);
  } catch (err) {
    next(err);
  }
});
