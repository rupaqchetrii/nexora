import { z } from 'zod';

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required.').max(200),
  subject: z.string().trim().max(80).default(''),
  notebookId: z.string().uuid().nullable().optional(),
  dueAt: z.string().datetime().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  subject: z.string().trim().max(80).optional(),
  dueAt: z.string().datetime().nullable().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['todo', 'done']).optional(),
});

export const createReminderSchema = z.object({
  title: z.string().trim().min(1, 'Reminder title is required.').max(200),
  notebookId: z.string().uuid().nullable().optional(),
  remindAt: z.string().datetime(),
});

export const updateReminderSchema = z.object({
  status: z.enum(['active', 'dismissed']),
});
