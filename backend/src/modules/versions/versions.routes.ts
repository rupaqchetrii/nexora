import { Router } from 'express';
import { z } from 'zod';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';

export const versionsRouter = Router();

const createVersionSchema = z.object({
  label: z.string().trim().max(120).optional(),
});

async function getOwnedPage(client: NonNullable<ReturnType<typeof createUserSupabaseClient>>, pageId: string, userId: string) {
  const { data: page, error } = await client
    .from('pages')
    .select('id, notebook_id, page_type, content, settings')
    .eq('id', pageId)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500, 'PAGE_FETCH_FAILED');
  if (!page) throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');

  const { data: nb } = await client
    .from('notebooks')
    .select('id')
    .eq('id', page.notebook_id)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .maybeSingle();

  if (!nb) throw new AppError('Access denied.', 403, 'FORBIDDEN');
  return page;
}

versionsRouter.get('/pages/:id/versions', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const pageId = String(req.params.id);
    await getOwnedPage(client, pageId, req.user!.id);

    const { data, error } = await client
      .from('page_versions')
      .select('*')
      .eq('page_id', pageId)
      .order('version_number', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'VERSIONS_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

versionsRouter.post('/pages/:id/versions', authGuard, async (req, res, next) => {
  try {
    const body = createVersionSchema.parse(req.body ?? {});
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const pageId = String(req.params.id);
    const page = await getOwnedPage(client, pageId, req.user!.id);

    const { data: latest } = await client
      .from('page_versions')
      .select('version_number')
      .eq('page_id', pageId)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextVersion = (latest?.version_number ?? 0) + 1;

    const { data, error } = await client
      .from('page_versions')
      .insert({
        page_id: pageId,
        version_number: nextVersion,
        page_type: page.page_type ?? 'document',
        content_snapshot_json: page.content ?? {},
        settings_snapshot_json: page.settings ?? {},
        label: body.label ?? `Snapshot v${nextVersion}`,
        created_by: req.user!.id,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'VERSION_CREATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

versionsRouter.post('/pages/:id/restore/:versionId', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const pageId = String(req.params.id);
    const versionId = String(req.params.versionId);
    await getOwnedPage(client, pageId, req.user!.id);

    const { data: version, error: vErr } = await client
      .from('page_versions')
      .select('*')
      .eq('id', versionId)
      .eq('page_id', pageId)
      .maybeSingle();

    if (vErr) throw new AppError(vErr.message, 500, 'VERSION_FETCH_FAILED');
    if (!version) throw new AppError('Version snapshot not found.', 404, 'VERSION_NOT_FOUND');

    const { data: updated, error: uErr } = await client
      .from('pages')
      .update({
        page_type: version.page_type,
        content: version.content_snapshot_json,
        settings: version.settings_snapshot_json,
        updated_at: new Date().toISOString(),
      })
      .eq('id', pageId)
      .select('*')
      .single();

    if (uErr) throw new AppError(uErr.message, 400, 'VERSION_RESTORE_FAILED');
    sendSuccess(req, res, updated);
  } catch (err) {
    next(err);
  }
});
