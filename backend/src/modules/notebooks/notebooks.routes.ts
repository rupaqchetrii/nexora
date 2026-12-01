import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import {
  createNotebookSchema,
  moveNotebookSchema,
  updateNotebookSchema,
} from './notebooks.validators.js';

export const notebooksRouter = Router();

notebooksRouter.use(authGuard);

const NOTEBOOK_COLUMNS =
  'id, user_id, folder_id, title, description, cover_path, default_settings_json, editor_mode, is_favourite, is_archived, last_opened_at, created_at, updated_at';

notebooksRouter.get('/', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { folderId, favourite, archived, q, sort } = req.query;

    let query = client
      .from('notebooks')
      .select(NOTEBOOK_COLUMNS)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null);

    if (folderId === 'root') {
      query = query.is('folder_id', null);
    } else if (typeof folderId === 'string' && folderId.length > 0) {
      query = query.eq('folder_id', folderId);
    }

    if (favourite === 'true') {
      query = query.eq('is_favourite', true);
    }

    if (archived === 'true') {
      query = query.eq('is_archived', true);
    } else {
      query = query.eq('is_archived', false);
    }

    if (typeof q === 'string' && q.trim().length > 0) {
      query = query.ilike('title', `%${q.trim()}%`);
    }

    const sortCol =
      sort === 'title'
        ? 'title'
        : sort === 'created_at'
          ? 'created_at'
          : sort === 'last_opened_at'
            ? 'last_opened_at'
            : 'updated_at';

    query = query.order(sortCol, { ascending: sort === 'title', nullsFirst: false });

    const { data, error } = await query;
    if (error) throw new AppError(error.message, 500, 'NOTEBOOKS_FETCH_FAILED');

    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

notebooksRouter.post('/', async (req, res, next) => {
  try {
    const body = createNotebookSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    if (body.folderId) {
      const { data: folder } = await client
        .from('folders')
        .select('id')
        .eq('id', body.folderId)
        .eq('user_id', req.user!.id)
        .is('deleted_at', null)
        .maybeSingle();

      if (!folder) {
        throw new AppError('Destination folder not found.', 404, 'FOLDER_NOT_FOUND');
      }
    }

    const { data, error } = await client
      .from('notebooks')
      .insert({
        user_id: req.user!.id,
        folder_id: body.folderId ?? null,
        title: body.title,
        description: body.description ?? '',
        cover_path: body.coverPath ?? null,
        editor_mode: body.editorMode,
        default_settings_json: body.defaultSettings ?? {
          pageSize: 'A4',
          orientation: 'portrait',
          background: 'blank',
        },
        last_opened_at: new Date().toISOString(),
      })
      .select(NOTEBOOK_COLUMNS)
      .single();

    if (error) throw new AppError(error.message, 400, 'NOTEBOOK_CREATE_FAILED');

    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

notebooksRouter.get('/:id', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('notebooks')
      .select(NOTEBOOK_COLUMNS)
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw new AppError(error.message, 500, 'NOTEBOOK_FETCH_FAILED');
    if (!data) throw new AppError('Notebook not found.', 404, 'NOTEBOOK_NOT_FOUND');

    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

notebooksRouter.patch('/:id', async (req, res, next) => {
  try {
    const body = updateNotebookSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) updates.title = body.title;
    if (body.description !== undefined) updates.description = body.description;
    if (body.coverPath !== undefined) updates.cover_path = body.coverPath;
    if (body.editorMode !== undefined) updates.editor_mode = body.editorMode;
    if (body.isFavourite !== undefined) updates.is_favourite = body.isFavourite;
    if (body.isArchived !== undefined) updates.is_archived = body.isArchived;
    if (body.lastOpenedAt !== undefined) updates.last_opened_at = body.lastOpenedAt;

    const { data, error } = await client
      .from('notebooks')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .select(NOTEBOOK_COLUMNS)
      .maybeSingle();

    if (error) throw new AppError(error.message, 400, 'NOTEBOOK_UPDATE_FAILED');
    if (!data) throw new AppError('Notebook not found.', 404, 'NOTEBOOK_NOT_FOUND');

    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

notebooksRouter.post('/:id/move', async (req, res, next) => {
  try {
    const body = moveNotebookSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    if (body.destinationFolderId) {
      const { data: folder } = await client
        .from('folders')
        .select('id')
        .eq('id', body.destinationFolderId)
        .eq('user_id', req.user!.id)
        .is('deleted_at', null)
        .maybeSingle();

      if (!folder) {
        throw new AppError('Destination folder not found.', 404, 'FOLDER_NOT_FOUND');
      }
    }

    const { data, error } = await client
      .from('notebooks')
      .update({ folder_id: body.destinationFolderId })
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .select(NOTEBOOK_COLUMNS)
      .maybeSingle();

    if (error) throw new AppError(error.message, 400, 'NOTEBOOK_MOVE_FAILED');
    if (!data) throw new AppError('Notebook not found.', 404, 'NOTEBOOK_NOT_FOUND');

    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

notebooksRouter.post('/:id/duplicate', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data: source, error: fetchErr } = await client
      .from('notebooks')
      .select(NOTEBOOK_COLUMNS)
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .maybeSingle();

    if (fetchErr) throw new AppError(fetchErr.message, 500, 'NOTEBOOK_FETCH_FAILED');
    if (!source) throw new AppError('Notebook not found.', 404, 'NOTEBOOK_NOT_FOUND');

    const { data: copy, error: copyErr } = await client
      .from('notebooks')
      .insert({
        user_id: req.user!.id,
        folder_id: source.folder_id,
        title: `${source.title} (Copy)`,
        description: source.description,
        cover_path: source.cover_path,
        default_settings_json: source.default_settings_json,
        editor_mode: source.editor_mode,
        last_opened_at: new Date().toISOString(),
      })
      .select(NOTEBOOK_COLUMNS)
      .single();

    if (copyErr) throw new AppError(copyErr.message, 400, 'NOTEBOOK_DUPLICATE_FAILED');

    sendSuccess(req, res, copy, 201);
  } catch (err) {
    next(err);
  }
});

notebooksRouter.delete('/:id', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('notebooks')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .select('id')
      .maybeSingle();

    if (error) throw new AppError(error.message, 400, 'NOTEBOOK_DELETE_FAILED');
    if (!data) throw new AppError('Notebook not found.', 404, 'NOTEBOOK_NOT_FOUND');

    sendSuccess(req, res, { deleted: true, id: data.id });
  } catch (err) {
    next(err);
  }
});
