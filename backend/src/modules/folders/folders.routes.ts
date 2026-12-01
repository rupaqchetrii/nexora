import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { wouldCreateFolderCycle } from './folders.utils.js';
import {
  createFolderSchema,
  deleteFolderSchema,
  moveFolderSchema,
  updateFolderSchema,
} from './folders.validators.js';

export const foldersRouter = Router();

foldersRouter.use(authGuard);

foldersRouter.get('/', async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('folders')
      .select('id, user_id, parent_id, name, icon, colour, sort_order, is_favourite, created_at, updated_at')
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) throw new AppError(error.message, 500, 'FOLDERS_FETCH_FAILED');

    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

foldersRouter.post('/', async (req, res, next) => {
  try {
    const body = createFolderSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    if (body.parentId) {
      const { data: parent, error: parentErr } = await client
        .from('folders')
        .select('id')
        .eq('id', body.parentId)
        .eq('user_id', req.user!.id)
        .is('deleted_at', null)
        .maybeSingle();

      if (parentErr || !parent) {
        throw new AppError('Destination parent folder not found.', 404, 'PARENT_FOLDER_NOT_FOUND');
      }
    }

    const { data, error } = await client
      .from('folders')
      .insert({
        user_id: req.user!.id,
        parent_id: body.parentId ?? null,
        name: body.name,
        icon: body.icon ?? 'folder',
        colour: body.colour ?? '#7464D8',
      })
      .select('id, user_id, parent_id, name, icon, colour, sort_order, is_favourite, created_at, updated_at')
      .single();

    if (error) throw new AppError(error.message, 400, 'FOLDER_CREATE_FAILED');

    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

foldersRouter.patch('/:id', async (req, res, next) => {
  try {
    const body = updateFolderSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.icon !== undefined) updates.icon = body.icon;
    if (body.colour !== undefined) updates.colour = body.colour;
    if (body.isFavourite !== undefined) updates.is_favourite = body.isFavourite;
    if (body.sortOrder !== undefined) updates.sort_order = body.sortOrder;

    const { data, error } = await client
      .from('folders')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .select('id, user_id, parent_id, name, icon, colour, sort_order, is_favourite, created_at, updated_at')
      .maybeSingle();

    if (error) throw new AppError(error.message, 400, 'FOLDER_UPDATE_FAILED');
    if (!data) throw new AppError('Folder not found.', 404, 'FOLDER_NOT_FOUND');

    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

foldersRouter.post('/:id/move', async (req, res, next) => {
  try {
    const body = moveFolderSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data: allFolders, error: listErr } = await client
      .from('folders')
      .select('id, parent_id')
      .eq('user_id', req.user!.id)
      .is('deleted_at', null);

    if (listErr) throw new AppError(listErr.message, 500, 'FOLDERS_FETCH_FAILED');

    const folderList = allFolders ?? [];
    const exists = folderList.some((f) => f.id === req.params.id);
    if (!exists) throw new AppError('Folder not found.', 404, 'FOLDER_NOT_FOUND');

    if (
      body.destinationParentId &&
      !folderList.some((f) => f.id === body.destinationParentId)
    ) {
      throw new AppError('Destination folder not found.', 404, 'DESTINATION_NOT_FOUND');
    }

    if (wouldCreateFolderCycle(req.params.id, body.destinationParentId, folderList)) {
      throw new AppError(
        'Cannot move a folder inside itself or one of its subfolders.',
        400,
        'CIRCULAR_FOLDER_MOVE',
      );
    }

    const { data, error } = await client
      .from('folders')
      .update({ parent_id: body.destinationParentId })
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .select('id, user_id, parent_id, name, icon, colour, sort_order, is_favourite, created_at, updated_at')
      .single();

    if (error) throw new AppError(error.message, 400, 'FOLDER_MOVE_FAILED');

    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

foldersRouter.delete('/:id', async (req, res, next) => {
  try {
    const { strategy } = deleteFolderSchema.parse(req.body ?? {});
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data: target, error: targetErr } = await client
      .from('folders')
      .select('id, parent_id')
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .is('deleted_at', null)
      .maybeSingle();

    if (targetErr) throw new AppError(targetErr.message, 500, 'FOLDER_FETCH_FAILED');
    if (!target) throw new AppError('Folder not found.', 404, 'FOLDER_NOT_FOUND');

    const now = new Date().toISOString();

    if (strategy === 'move_contents_to_parent') {
      await client
        .from('folders')
        .update({ parent_id: target.parent_id })
        .eq('parent_id', target.id)
        .eq('user_id', req.user!.id);

      await client
        .from('notebooks')
        .update({ folder_id: target.parent_id })
        .eq('folder_id', target.id)
        .eq('user_id', req.user!.id);
    } else {
      await client
        .from('notebooks')
        .update({ deleted_at: now })
        .eq('folder_id', target.id)
        .eq('user_id', req.user!.id)
        .is('deleted_at', null);
    }

    const { error: delErr } = await client
      .from('folders')
      .update({ deleted_at: now })
      .eq('id', target.id)
      .eq('user_id', req.user!.id);

    if (delErr) throw new AppError(delErr.message, 400, 'FOLDER_DELETE_FAILED');

    sendSuccess(req, res, { deleted: true, id: target.id, strategy });
  } catch (err) {
    next(err);
  }
});
