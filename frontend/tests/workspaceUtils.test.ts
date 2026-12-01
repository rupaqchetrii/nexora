import { describe, expect, it } from 'vitest';
import {
  buildFolderTree,
  getFolderBreadcrumbs,
  wouldCreateCycle,
} from '../src/services/workspaceService';
import type { Folder } from '../src/types/workspace';

const sampleFolders: Folder[] = [
  {
    id: 'f1',
    user_id: 'u1',
    parent_id: null,
    name: 'B.Tech CSE',
    icon: 'folder',
    colour: '#7464D8',
    sort_order: 0,
    is_favourite: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'f2',
    user_id: 'u1',
    parent_id: 'f1',
    name: 'Semester 1',
    icon: 'folder',
    colour: '#2E9D70',
    sort_order: 0,
    is_favourite: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'f3',
    user_id: 'u1',
    parent_id: 'f2',
    name: 'Mathematics',
    icon: 'folder',
    colour: '#C58A35',
    sort_order: 0,
    is_favourite: false,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

describe('workspaceService tree helpers', () => {
  it('builds a nested folder tree from flat records', () => {
    const tree = buildFolderTree(sampleFolders);
    expect(tree).toHaveLength(1);
    expect(tree[0].name).toBe('B.Tech CSE');
    expect(tree[0].children[0].name).toBe('Semester 1');
    expect(tree[0].children[0].children[0].name).toBe('Mathematics');
  });

  it('computes breadcrumb chains from root to active folder', () => {
    const crumbs = getFolderBreadcrumbs('f3', sampleFolders);
    expect(crumbs.map((c) => c.name)).toEqual(['B.Tech CSE', 'Semester 1', 'Mathematics']);
  });

  it('prevents circular folder moves', () => {
    expect(wouldCreateCycle('f1', 'f3', sampleFolders)).toBe(true);
    expect(wouldCreateCycle('f2', 'f2', sampleFolders)).toBe(true);
    expect(wouldCreateCycle('f3', null, sampleFolders)).toBe(false);
  });
});
