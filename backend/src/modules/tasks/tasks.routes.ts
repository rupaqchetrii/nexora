import { Router } from 'express';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { authGuard } from '../../middleware/authGuard.js';
import { AppError } from '../../middleware/errorHandler.js';
import { sendSuccess } from '../../utils/response.js';
import {
  createReminderSchema,
  createTaskSchema,
  updateReminderSchema,
  updateTaskSchema,
} from './tasks.validators.js';

export const tasksRouter = Router();

tasksRouter.get('/tasks', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('tasks')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(error.message, 500, 'TASKS_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

tasksRouter.post('/tasks', authGuard, async (req, res, next) => {
  try {
    const body = createTaskSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('tasks')
      .insert({
        user_id: req.user!.id,
        notebook_id: body.notebookId ?? null,
        title: body.title,
        subject: body.subject,
        due_at: body.dueAt ?? null,
        priority: body.priority,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'TASK_CREATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

tasksRouter.patch('/tasks/:id', authGuard, async (req, res, next) => {
  try {
    const body = updateTaskSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.title !== undefined) updates.title = body.title;
    if (body.subject !== undefined) updates.subject = body.subject;
    if (body.dueAt !== undefined) updates.due_at = body.dueAt;
    if (body.priority !== undefined) updates.priority = body.priority;
    if (body.status !== undefined) {
      updates.status = body.status;
      updates.completed_at = body.status === 'done' ? new Date().toISOString() : null;
    }

    const { data, error } = await client
      .from('tasks')
      .update(updates)
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .select('*')
      .maybeSingle();

    if (error) throw new AppError(error.message, 400, 'TASK_UPDATE_FAILED');
    if (!data) throw new AppError('Task not found.', 404, 'TASK_NOT_FOUND');
    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

tasksRouter.delete('/tasks/:id', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { error } = await client
      .from('tasks')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id);

    if (error) throw new AppError(error.message, 400, 'TASK_DELETE_FAILED');
    sendSuccess(req, res, null, 204);
  } catch (err) {
    next(err);
  }
});

tasksRouter.get('/reminders', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('reminders')
      .select('*')
      .eq('user_id', req.user!.id)
      .order('remind_at', { ascending: true });

    if (error) throw new AppError(error.message, 500, 'REMINDERS_FETCH_FAILED');
    sendSuccess(req, res, data ?? []);
  } catch (err) {
    next(err);
  }
});

tasksRouter.post('/reminders', authGuard, async (req, res, next) => {
  try {
    const body = createReminderSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('reminders')
      .insert({
        user_id: req.user!.id,
        notebook_id: body.notebookId ?? null,
        title: body.title,
        remind_at: body.remindAt,
      })
      .select('*')
      .single();

    if (error) throw new AppError(error.message, 400, 'REMINDER_CREATE_FAILED');
    sendSuccess(req, res, data, 201);
  } catch (err) {
    next(err);
  }
});

tasksRouter.patch('/reminders/:id', authGuard, async (req, res, next) => {
  try {
    const body = updateReminderSchema.parse(req.body);
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { data, error } = await client
      .from('reminders')
      .update({ status: body.status })
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id)
      .select('*')
      .maybeSingle();

    if (error) throw new AppError(error.message, 400, 'REMINDER_UPDATE_FAILED');
    if (!data) throw new AppError('Reminder not found.', 404, 'REMINDER_NOT_FOUND');
    sendSuccess(req, res, data);
  } catch (err) {
    next(err);
  }
});

tasksRouter.delete('/reminders/:id', authGuard, async (req, res, next) => {
  try {
    const client = createUserSupabaseClient(req.accessToken!);
    if (!client) throw new AppError('Supabase client unavailable.', 503, 'SERVICE_UNAVAILABLE');

    const { error } = await client
      .from('reminders')
      .delete()
      .eq('id', req.params.id)
      .eq('user_id', req.user!.id);

    if (error) throw new AppError(error.message, 400, 'REMINDER_DELETE_FAILED');
    sendSuccess(req, res, null, 204);
  } catch (err) {
    next(err);
  }
});
