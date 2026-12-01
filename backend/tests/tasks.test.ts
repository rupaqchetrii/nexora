import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { createReminderSchema, createTaskSchema } from '../src/modules/tasks/tasks.validators.js';

const app = createApp();

describe('Study Tasks & Reminders Validators', () => {
  it('validates createTaskSchema', () => {
    const parsed = createTaskSchema.parse({
      title: 'Solve Calculus Problem Set 3',
      subject: 'Mathematics',
      priority: 'high',
    });
    expect(parsed.title).toBe('Solve Calculus Problem Set 3');
    expect(parsed.priority).toBe('high');
  });

  it('rejects empty task or invalid reminder date', () => {
    expect(() => createTaskSchema.parse({ title: '  ' })).toThrow();
    expect(() =>
      createReminderSchema.parse({ title: 'Lab submission', remindAt: 'not-a-date' }),
    ).toThrow();
  });
});

describe('Study Utilities Auth Protection', () => {
  it('rejects unauthenticated GET /api/v1/tasks and /api/v1/reminders', async () => {
    const tasksRes = await request(app).get('/api/v1/tasks');
    expect(tasksRes.status).toBe(401);

    const remRes = await request(app).get('/api/v1/reminders');
    expect(remRes.status).toBe(401);
  });
});
