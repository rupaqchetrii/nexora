import { z } from 'zod';

export const createNotebookSchema = z.object({
  title: z.string().trim().min(1, 'Notebook title is required.').max(150),
  description: z.string().trim().max(500).optional(),
  folderId: z.string().uuid().nullable().optional(),
  editorMode: z.enum(['document', 'canvas']).default('document'),
  coverPath: z.string().max(255).nullable().optional(),
  defaultSettings: z
    .object({
      pageSize: z.enum(['A4', 'A5', 'Letter']).default('A4'),
      orientation: z.enum(['portrait', 'landscape']).default('portrait'),
      background: z.string().max(40).default('blank'),
      accentColour: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    })
    .optional(),
});

export const updateNotebookSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  description: z.string().trim().max(500).optional(),
  coverPath: z.string().max(255).nullable().optional(),
  editorMode: z.enum(['document', 'canvas']).optional(),
  isFavourite: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  lastOpenedAt: z.string().datetime().optional(),
});

export const moveNotebookSchema = z.object({
  destinationFolderId: z.string().uuid().nullable(),
});
