import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import {
  createPageSchema,
  duplicatePageSchema,
  movePageSchema,
  updatePageSchema,
} from '../src/modules/pages/pages.validators.js';

const app = createApp();

describe('Pages Validators', () => {
  it('accepts valid createPageSchema payload and preserves ProseMirror content', () => {
    const payload = {
      pageNumber: 1,
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello' }] }] },
      settings: { background: 'lined', pageSize: 'A4' },
    };
    const parsed = createPageSchema.parse(payload);
    expect(parsed.pageNumber).toBe(1);
    expect(parsed.content).toEqual(payload.content);
    expect(parsed.settings).toEqual(payload.settings);
  });

  it('validates updatePageSchema partial fields', () => {
    const parsed = updatePageSchema.parse({ isFavourite: true, content: { type: 'doc' } });
    expect(parsed.isFavourite).toBe(true);
    expect(parsed.content).toEqual({ type: 'doc' });
  });

  it('rejects non-positive page numbers in movePageSchema and duplicatePageSchema', () => {
    expect(() => movePageSchema.parse({ newPageNumber: 0 })).toThrow();
    expect(() => duplicatePageSchema.parse({ targetPageNumber: -1 })).toThrow();
  });
});

describe('Pages API Auth Protection', () => {
  it('rejects unauthenticated GET /api/v1/notebooks/:id/pages', async () => {
    const res = await request(app).get('/api/v1/notebooks/00000000-0000-4000-8000-000000000001/pages');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects unauthenticated PATCH /api/v1/pages/:id', async () => {
    const res = await request(app)
      .patch('/api/v1/pages/00000000-0000-4000-8000-000000000001')
      .send({ content: {} });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects unauthenticated POST /api/v1/pages/:id/move', async () => {
    const res = await request(app)
      .post('/api/v1/pages/00000000-0000-4000-8000-000000000001/move')
      .send({ newPageNumber: 2 });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
