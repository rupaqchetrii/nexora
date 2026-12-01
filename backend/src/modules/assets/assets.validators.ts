import { z } from 'zod';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
] as const;

export const MAX_ASSET_BYTES = 10 * 1024 * 1024; // 10 MB

export const createAssetMetadataSchema = z.object({
  originalName: z.string().trim().min(1).max(255),
  mimeType: z.enum(ALLOWED_IMAGE_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_ASSET_BYTES, 'File exceeds 10 MB limit.'),
  storagePath: z.string().trim().min(1).max(500),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
});
