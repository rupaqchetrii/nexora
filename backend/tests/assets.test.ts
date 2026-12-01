import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createAssetMetadataSchema, MAX_ASSET_BYTES } from '../src/modules/assets/assets.validators.js';

const app = createApp();

describe('Assets Validators', () => {
  it('accepts valid image asset metadata', () => {
    const parsed = createAssetMetadataSchema.parse({
      originalName: 'diagram.png',
      mimeType: 'image/png',
      sizeBytes: 204800,
      storagePath: 'user-1/diagram.png',
      width: 800,
      height: 600,
    });
    expect(parsed.originalName).toBe('diagram.png');
    expect(parsed.mimeType).toBe('image/png');
  });

  it('rejects unsupported mime types and oversized files', () => {
    expect(() =>
      createAssetMetadataSchema.parse({
        originalName: 'script.exe',
        mimeType: 'application/octet-stream',
        sizeBytes: 1024,
        storagePath: 'user-1/script.exe',
      }),
    ).toThrow();

    expect(() =>
      createAssetMetadataSchema.parse({
        originalName: 'huge.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: MAX_ASSET_BYTES + 1,
        storagePath: 'user-1/huge.jpg',
      }),
    ).toThrow();
  });
});

describe('Assets API Auth Protection', () => {
  it('rejects unauthenticated GET /api/v1/assets', async () => {
    const res = await request(app).get('/api/v1/assets');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
