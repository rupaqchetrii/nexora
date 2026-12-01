import crypto from 'node:crypto';
import { Router } from 'express';
import { createUserSupabaseClient, supabaseAdmin } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { createShareSchema } from './shares.validators.js';

export const sharesRouter = Router();

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

sharesRouter.get('/shares', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { resourceId } = req.query;
    let query = client
      .from('share_links')
      .select('id, resource_type, resource_id, permission, expires_at, revoked_at, created_at')
      .eq('created_by', req.user!.id)
      .is('revoked_at', null)
      .order('created_at', { ascending: false });

    if (typeof resourceId === 'string' && resourceId.length > 0) {
      query = query.eq('resource_id', resourceId);
    }

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 500, 'SHARES_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

sharesRouter.post('/shares', authGuard, async (req, res, next) => {
  try {
    const body = createShareSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const rawToken = crypto.randomBytes(24).toString('base64url');
    const tokenHash = hashToken(rawToken);
    const expiresAt = body.expiresInDays
      ? new Date(Date.now() + body.expiresInDays * 86_400_000).toISOString()
      : null;

    const { data, error } = await client
      .from('share_links')
      .insert({
        resource_type: body.resourceType,
        resource_id: body.resourceId,
        created_by: req.user!.id,
        permission: body.permission,
        token_hash: tokenHash,
        expires_at: expiresAt,
      })
      .select('id, resource_type, resource_id, permission, expires_at, created_at')
      .single();

    if (error) throw new AppError(error.message, 400, 'SHARE_CREATE_FAILED');
    sendSuccess(req, res, { ...data, token: rawToken }, 201);
  } catch (err) {
    next(err);
  }
});

sharesRouter.delete('/shares/:id', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { error } = await client
      .from('share_links')
      .update({ revoked_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('created_by', req.user!.id);

    if (error) throw new AppError(error.message, 400, 'SHARE_REVOKE_FAILED');
    sendSuccess(req, res, null, 204);
  } catch (err) {
    next(err);
  }
});

sharesRouter.get('/shared/:token', async (req, res, next) => {
  try {
    if (!supabaseAdmin) {
      throw new AppError('Shared lookup unavailable in offline mode.', 503, 'SERVICE_UNAVAILABLE');
    }
    const tokenHash = hashToken(String(req.params.token));
    const { data: link, error } = await supabaseAdmin
      .from('share_links')
      .select('*')
      .eq('token_hash', tokenHash)
      .is('revoked_at', null)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500, 'SHARE_LOOKUP_FAILED');
    if (!link) throw new AppError('Share link not found or revoked.', 404, 'SHARE_NOT_FOUND');

    if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) {
      throw new AppError('Share link has expired.', 410, 'SHARE_EXPIRED');
    }

    const { data: notebook } = await supabaseAdmin
      .from('notebooks')
      .select('id, title, description, editor_mode, updated_at')
      .eq('id', link.resource_id)
      .is('deleted_at', null)
      .maybeSingle();

    if (!notebook) throw new AppError('Shared notebook unavailable.', 404, 'NOTEBOOK_NOT_FOUND');

    const { data: pages } = await supabaseAdmin
      .from('pages')
      .select('id, page_number, page_type, content, settings')
      .eq('notebook_id', notebook.id)
      .order('page_number', { ascending: true });

    sendSuccess(req, res, { notebook, pages: pages ?? [], permission: link.permission });
  } catch (err) {
    next(err);
  }
});
