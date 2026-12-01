import { z } from 'zod';

// Schema for creating a new page within a notebook
export const createPageSchema = z.object({
  // pageNumber is optional; if omitted we will set it to the next index on the server
  pageNumber: z.number().int().positive().optional(),
  pageType: z.enum(['document', 'canvas']).default('document'),
  content: z.record(z.unknown()).optional(),
  settings: z.record(z.unknown()).optional(),
});

// Schema for updating an existing page (partial)
export const updatePageSchema = z.object({
  pageNumber: z.number().int().positive().optional(),
  pageType: z.enum(['document', 'canvas']).optional(),
  content: z.record(z.unknown()).optional(),
  settings: z.record(z.unknown()).optional(),
  isFavourite: z.boolean().optional(),
});

// Schema for moving/reordering a page – just the new index
export const movePageSchema = z.object({
  newPageNumber: z.number().int().positive(),
});

// Schema for duplicating a page – optional target index
export const duplicatePageSchema = z.object({
  targetPageNumber: z.number().int().positive().optional(),
});
