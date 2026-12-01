import { z } from 'zod';

export const createFolderSchema = z.object({
  name: z.string().trim().min(1, 'Folder name is required.').max(100),
  parentId: z.string().uuid().nullable().optional(),
  icon: z.string().trim().max(40).optional(),
  colour: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex colour.').optional(),
});

export const updateFolderSchema = z.object({
  name: z.string().trim().min(1, 'Folder name cannot be empty.').max(100).optional(),
  icon: z.string().trim().max(40).optional(),
  colour: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex colour.').optional(),
  isFavourite: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export const moveFolderSchema = z.object({
  destinationParentId: z.string().uuid().nullable(),
});

export const deleteFolderSchema = z.object({
  strategy: z.enum(['trash_all', 'move_contents_to_parent']).default('move_contents_to_parent'),
});
