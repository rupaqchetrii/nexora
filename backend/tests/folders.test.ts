import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { wouldCreateFolderCycle } from '../src/modules/folders/folders.utils.js';

const app = createApp();

describe('Folder Cycle Detection', () => {
  const tree = [
    { id: 'f1', parent_id: null }, // B.Tech CSE
    { id: 'f2', parent_id: 'f1' }, // Semester 1
    { id: 'f3', parent_id: 'f2' }, // Mathematics
    { id: 'f4', parent_id: 'f3' }, // Unit 1
    { id: 'f5', parent_id: null }, // Personal
  ];

  it('prevents moving a folder into itself', () => {
    expect(wouldCreateFolderCycle('f1', 'f1', tree)).toBe(true);
  });

  it('prevents moving a folder into one of its descendants', () => {
    expect(wouldCreateFolderCycle('f1', 'f4', tree)).toBe(true);
    expect(wouldCreateFolderCycle('f2', 'f3', tree)).toBe(true);
  });

  it('allows moving a folder to root or to an unrelated branch', () => {
    expect(wouldCreateFolderCycle('f3', null, tree)).toBe(false);
    expect(wouldCreateFolderCycle('f3', 'f5', tree)).toBe(false);
  });
});

describe('Folders & Notebooks API Auth Protection', () => {
  it('rejects unauthenticated GET /api/v1/folders', async () => {
    const res = await request(app).get('/api/v1/folders');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects unauthenticated GET /api/v1/notebooks', async () => {
    const res = await request(app).get('/api/v1/notebooks');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });
});
