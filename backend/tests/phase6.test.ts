import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createShareSchema } from '../src/modules/shares/shares.validators.js';

const app = createApp();

describe('Sharing Validators', () => {
  it('validates view-only share link creation', () => {
    const parsed = createShareSchema.parse({
      resourceType: 'notebook',
      resourceId: '00000000-0000-4000-8000-000000000001',
      permission: 'view',
      expiresInDays: 7,
    });
    expect(parsed.permission).toBe('view');
    expect(parsed.expiresInDays).toBe(7);
  });

  it('rejects invalid resource UUID or expiry', () => {
    expect(() =>
      createShareSchema.parse({
        resourceId: 'not-a-uuid',
      }),
    ).toThrow();
    expect(() =>
      createShareSchema.parse({
        resourceId: '00000000-0000-4000-8000-000000000001',
        expiresInDays: 0,
      }),
    ).toThrow();
  });
});

describe('Phase 6 API Auth Protection', () => {
  it('rejects unauthenticated GET /api/v1/pages/:id/versions', async () => {
    const res = await request(app).get('/api/v1/pages/00000000-0000-4000-8000-000000000001/versions');
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated GET /api/v1/shares', async () => {
    const res = await request(app).get('/api/v1/shares');
    expect(res.status).toBe(401);
  });

  it('rejects unauthenticated GET /api/v1/search', async () => {
    const res = await request(app).get('/api/v1/search?q=calculus');
    expect(res.status).toBe(401);
  });
});
