import type { SupabaseClient } from '@supabase/supabase-js';
import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import {
  createPageSchema,
  duplicatePageSchema,
  movePageSchema,
  updatePageSchema,
} from './pages.validators.js';

export const pagesRouter = Router();

async function ensureNotebookOwner(client: SupabaseClient, notebookId: string, userId: string) {
  const { data: notebook, error } = await client
    .from('notebooks')
    .select('id')
    .eq('id', notebookId)
    .eq('user_id', userId)
    .is('deleted_at', null)
    .maybeSingle();

  if (error) throw new AppError(error.message, 500, 'NOTEBOOK_FETCH_FAILED');
  if (!notebook) {
    throw new AppError('Notebook not found or access denied.', 404, 'NOTEBOOK_NOT_FOUND');
  }
}

async function shiftPages(
  client: SupabaseClient,
  notebookId: string,
  fromNumber: number,
  toNumber: number | null,
  delta: 1 | -1,
) {
  let query = client
    .from('pages')
    .select('id, page_number')
    .eq('notebook_id', notebookId)
    .gte('page_number', fromNumber);

  if (toNumber !== null) {
    query = query.lte('page_number', toNumber);
  }

  const { data: rows, error } = await query.order('page_number', {
    ascending: delta === -1,
  });

  if (error) throw new AppError(error.message, 500, 'PAGE_REORDER_FAILED');
  if (!rows || rows.length === 0) return;

  for (const row of rows) {
    const { error: updateErr } = await client
      .from('pages')
      .update({ page_number: row.page_number + delta })
      .eq('id', row.id);
    if (updateErr) throw new AppError(updateErr.message, 500, 'PAGE_REORDER_FAILED');
  }
}

/** GET all pages for a notebook */
pagesRouter.get('/notebooks/:notebookId/pages', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const notebookId = String(req.params.notebookId);
    await ensureNotebookOwner(client, notebookId, req.user!.id);

    const { data, error } = await client
      .from('pages')
      .select('*')
      .eq('notebook_id', notebookId)
      .order('page_number', { ascending: true });

    if (error) throw new AppError(error.message, 500, 'PAGES_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

/** POST create a new page */
pagesRouter.post('/notebooks/:notebookId/pages', authGuard, async (req, res, next) => {
  try {
    const body = createPageSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const notebookId = String(req.params.notebookId);
    await ensureNotebookOwner(client, notebookId, req.user!.id);

    let pageNumber = body.pageNumber;
    if (!pageNumber) {
      const { data: lastPage } = await client
        .from('pages')
        .select('page_number')
        .eq('notebook_id', notebookId)
        .order('page_number', { ascending: false })
        .limit(1)
        .maybeSingle();
      pageNumber = (lastPage?.page_number ?? 0) + 1;
    }

    const { data, error } = await client
      .from('pages')
      .insert({
        notebook_id: notebookId,
        page_number: pageNumber,
        page_type: body.pageType,
        content: body.content ?? {},
        settings: body.settings ?? {},
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'PAGE_CREATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

/** PATCH update a page */
pagesRouter.patch('/pages/:id', authGuard, async (req, res, next) => {
  try {
    const body = updatePageSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const { id } = req.params;

    const { data: page } = await client
      .from('pages')
      .select('notebook_id')
      .eq('id', id)
      .maybeSingle();

    if (!page) throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');
    await ensureNotebookOwner(client, page.notebook_id, req.user!.id);

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.pageNumber !== undefined) updates.page_number = body.pageNumber;
    if (body.pageType !== undefined) updates.page_type = body.pageType;
    if (body.content !== undefined) updates.content = body.content;
    if (body.settings !== undefined) updates.settings = body.settings;
    if (body.isFavourite !== undefined) updates.is_favourite = body.isFavourite;

    const { data, error } = await client
      .from('pages')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'PAGE_UPDATE_FAILED');
    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

/** DELETE a page */
pagesRouter.delete('/pages/:id', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const { id } = req.params;

    const { data: page } = await client
      .from('pages')
      .select('notebook_id')
      .eq('id', id)
      .maybeSingle();

    if (!page) throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');
    await ensureNotebookOwner(client, page.notebook_id, req.user!.id);

    const { error } = await client.from('pages').delete().eq('id', id);
    if (error) throw new AppError(error.message, 400, 'PAGE_DELETE_FAILED');
    sendSuccess(req, res, null, 204);
  } catch (err) {
    next(err);
  }
});

/** POST move (reorder) a page */
pagesRouter.post('/pages/:id/move', authGuard, async (req, res, next) => {
  try {
    const body = movePageSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const { id } = req.params;

    const { data: page } = await client
      .from('pages')
      .select('notebook_id, page_number')
      .eq('id', id)
      .maybeSingle();

    if (!page) throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');
    await ensureNotebookOwner(client, page.notebook_id, req.user!.id);

    const newNumber = body.newPageNumber;
    if (newNumber === page.page_number) {
      const { data, error } = await client.from('pages').select('*').eq('id', id).single();
      if (error) throw new AppError(error.message, 500, 'PAGE_FETCH_FAILED');
      sendSuccess(req, res, data);
      return;
    }

    if (newNumber > page.page_number) {
      await shiftPages(client, page.notebook_id, page.page_number + 1, newNumber, -1);
    } else {
      await shiftPages(client, page.notebook_id, newNumber, page.page_number - 1, 1);
    }

    const { data, error } = await client
      .from('pages')
      .update({ page_number: newNumber, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'PAGE_MOVE_FAILED');
    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

/** POST duplicate a page */
pagesRouter.post('/pages/:id/duplicate', authGuard, async (req, res, next) => {
  try {
    const body = duplicatePageSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');
    const { id } = req.params;

    const { data: src } = await client.from('pages').select('*').eq('id', id).maybeSingle();
    if (!src) throw new AppError('Source page not found.', 404, 'PAGE_NOT_FOUND');
    await ensureNotebookOwner(client, src.notebook_id, req.user!.id);

    let targetNumber = body.targetPageNumber;
    if (!targetNumber) {
      const { data: last } = await client
        .from('pages')
        .select('page_number')
        .eq('notebook_id', src.notebook_id)
        .order('page_number', { ascending: false })
        .limit(1)
        .maybeSingle();
      targetNumber = (last?.page_number ?? 0) + 1;
    } else {
      await shiftPages(client, src.notebook_id, targetNumber, null, 1);
    }

    const { data, error } = await client
      .from('pages')
      .insert({
        notebook_id: src.notebook_id,
        page_number: targetNumber,
        content: src.content,
        settings: src.settings,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'PAGE_DUPLICATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

export default pagesRouter;
