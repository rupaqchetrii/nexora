import { Router } from 'express';
import { z } from 'zod';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const profilesRouter = Router();

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  preferences: z
    .object({
      theme: z.enum(['light', 'dark', 'system']).optional(),
      editorFont: z.string().max(40).optional(),
      editorFontSize: z.number().int().min(12).max(28).optional(),
      defaultPageSize: z.enum(['A4', 'A5', 'Letter']).optional(),
      defaultBackground: z.string().max(40).optional(),
    })
    .optional(),
});

profilesRouter.use(authGuard);

profilesRouter.get('/', async (req, res, next) => {
  try {
    const user = req.user!;
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) {
      throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    }

    const { data, error } = await client
      .from('profiles')
      .select('id, display_name, avatar_path, preferences_json, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 500, 'PROFILE_FETCH_FAILED');
    }

    sendSuccess(req, res, {
      id: user.id,
      email: user.email,
      displayName: data?.display_name ?? user.user_metadata?.display_name ?? '',
      avatarPath: data?.avatar_path ?? null,
      preferences: data?.preferences_json ?? { theme: 'system' },
    });
  } catch (err) {
    next(err);
  }
});

profilesRouter.patch('/', async (req, res, next) => {
  try {
    const user = req.user!;
    const body = updateProfileSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) {
      throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    }

    const updates: Record<string, unknown> = {};
    if (body.displayName !== undefined) updates.display_name = body.displayName;
    if (body.preferences !== undefined) updates.preferences_json = body.preferences;

    const { data, error } = await client
      .from('profiles')
      .upsert({ id: user.id, ...updates })
      .select('id, display_name, avatar_path, preferences_json, updated_at')
      .single();

    if (error) {
      throw new AppError(error.message, 400, 'PROFILE_UPDATE_FAILED');
    }

    sendSuccess(req, res, {
      id: data.id,
      email: user.email,
      displayName: data.display_name,
      avatarPath: data.avatar_path,
      preferences: data.preferences_json,
      updatedAt: data.updated_at,
    });
  } catch (err) {
    next(err);
  }
});
