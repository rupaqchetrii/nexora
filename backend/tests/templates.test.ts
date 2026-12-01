import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createTemplateSchema } from '../src/modules/templates/templates.validators.js';

const app = createApp();

describe('Templates Validators', () => {
  it('accepts valid template creation payload', () => {
    const parsed = createTemplateSchema.parse({
      name: 'Organic Chemistry Lab',
      category: 'Lab / practical',
      description: 'Standard lab report structure',
      pageType: 'document',
      contentJson: { type: 'doc', content: [] },
      settingsJson: { background: 'lined' },
    });
    expect(parsed.name).toBe('Organic Chemistry Lab');
    expect(parsed.pageType).toBe('document');
  });

  it('rejects empty template name', () => {
    expect(() =>
      createTemplateSchema.parse({
        name: '   ',
        contentJson: { type: 'doc' },
      }),
    ).toThrow();
  });
});

describe('Templates API Auth Protection', () => {
  it('rejects unauthenticated GET /api/v1/templates', async () => {
    const res = await request(app).get('/api/v1/templates');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
