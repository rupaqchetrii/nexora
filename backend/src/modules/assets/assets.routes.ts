import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { createAssetMetadataSchema } from './assets.validators.js';

export const assetsRouter = Router();

assetsRouter.use(authGuard);

/** GET list user's assets */
assetsRouter.get('/', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('assets')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'ASSETS_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

/** POST register uploaded asset metadata */
assetsRouter.post('/', async (req, res, next) => {
  try {
    const body = createAssetMetadataSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('assets')
      .insert({
        user_id: req.user!.id,
        original_name: body.originalName,
        mime_type: body.mimeType,
        size_bytes: body.sizeBytes,
        storage_path: body.storagePath,
        width: body.width ?? null,
        height: body.height ?? null,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'ASSET_CREATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

/** DELETE an asset */
assetsRouter.delete('/:id', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { error } = await client
      .from('assets')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id);

    if (error) throw new AppError(error.message, 400, 'ASSET_DELETE_FAILED');
    sendSuccess(req, res, null, 204);
  } catch (err) {
    next(err);
  }
});
