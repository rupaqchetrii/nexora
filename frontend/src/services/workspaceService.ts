import type { EditorMode, Folder, FolderTreeNode, Notebook } from '../types/workspace';
import { apiRequest } from './api';
import { isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_KEY = 'nexora-local-preview-v1';

interface LocalWorkspaceState {
  folders: Folder[];
  notebooks: Notebook[];
}

function nowIso(): string {
  return new Date().toISOString();
}

function createSampleState(): LocalWorkspaceState {
  const now = nowIso();
  const folders: Folder[] = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      user_id: 'local-preview',
      parent_id: null,
      name: 'B.Tech CSE',
      icon: 'folder',
      colour: '#7464D8',
      sort_order: 0,
      is_favourite: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      user_id: 'local-preview',
      parent_id: '11111111-1111-4111-8111-111111111101',
      name: 'Semester 1',
      icon: 'folder',
      colour: '#2E9D70',
      sort_order: 0,
      is_favourite: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      user_id: 'local-preview',
      parent_id: '11111111-1111-4111-8111-111111111102',
      name: 'Mathematics',
      icon: 'folder',
      colour: '#C58A35',
      sort_order: 0,
      is_favourite: true,
      created_at: now,
      updated_at: now,
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      user_id: 'local-preview',
      parent_id: '11111111-1111-4111-8111-111111111103',
      name: 'Unit 1 — Calculus',
      icon: 'folder',
      colour: '#7464D8',
      sort_order: 0,
      is_favourite: false,
      created_at: now,
      updated_at: now,
    },
  ];

  const notebooks: Notebook[] = [
    {
      id: '22222222-2222-4222-8222-222222222201',
      user_id: 'local-preview',
      folder_id: '11111111-1111-4111-8111-111111111104',
      title: 'Limits and Continuity',
      description: 'Epsilon-delta definitions, continuity theorems, and solved examples.',
      cover_path: '#7464D8',
      editor_mode: 'document',
      is_favourite: true,
      is_archived: false,
      last_opened_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      user_id: 'local-preview',
      folder_id: '11111111-1111-4111-8111-111111111102',
      title: 'Data Structures Mind Map',
      description: 'Visual diagrams for arrays, linked lists, stacks, and trees.',
      cover_path: '#2E9D70',
      editor_mode: 'canvas',
      is_favourite: false,
      is_archived: false,
      last_opened_at: now,
      created_at: now,
      updated_at: now,
    },
  ];

  return { folders, notebooks };
}

function loadLocalState(): LocalWorkspaceState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as LocalWorkspaceState;
    }
  } catch {
    // ignore
  }
  const initial = createSampleState();
  saveLocalState(initial);
  return initial;
}

function saveLocalState(state: LocalWorkspaceState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function buildFolderTree(folders: Folder[]): FolderTreeNode[] {
  const map = new Map<string, FolderTreeNode>();
  const roots: FolderTreeNode[] = [];

  for (const folder of folders) {
    map.set(folder.id, { ...folder, children: [] });
  }

  for (const node of map.values()) {
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (nodes: FolderTreeNode[]) => {
    nodes.sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);

  return roots;
}

export function getFolderBreadcrumbs(folderId: string | null, folders: Folder[]): Folder[] {
  if (!folderId) return [];
  const byId = new Map(folders.map((f) => [f.id, f]));
  const chain: Folder[] = [];
  const visited = new Set<string>();
  let cursor: string | null = folderId;

  while (cursor && byId.has(cursor) && !visited.has(cursor)) {
    visited.add(cursor);
    const folder: Folder | undefined = byId.get(cursor);
    if (!folder) break;
    chain.unshift(folder);
    cursor = folder.parent_id;
  }

  return chain;
}

export function wouldCreateCycle(
  folderId: string,
  destinationParentId: string | null,
  folders: Folder[],
): boolean {
  if (!destinationParentId) return false;
  if (destinationParentId === folderId) return true;
  const byId = new Map(folders.map((f) => [f.id, f.parent_id]));
  const visited = new Set<string>();
  let cursor: string | null | undefined = destinationParentId;

  while (cursor) {
    if (cursor === folderId) return true;
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = byId.get(cursor) ?? null;
  }
  return false;
}

export const workspaceService = {
  async listFolders(token?: string): Promise<Folder[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Folder[]>('/api/v1/folders', { token });
    }
    return loadLocalState().folders;
  },

  async createFolder(
    input: { name: string; parentId?: string | null; colour?: string },
    token?: string,
  ): Promise<Folder> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Folder>('/api/v1/folders', {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const now = nowIso();
    const folder: Folder = {
      id: crypto.randomUUID(),
      user_id: 'local-preview',
      parent_id: input.parentId ?? null,
      name: input.name.trim(),
      icon: 'folder',
      colour: input.colour ?? '#7464D8',
      sort_order: state.folders.length,
      is_favourite: false,
      created_at: now,
      updated_at: now,
    };
    state.folders.push(folder);
    saveLocalState(state);
    return folder;
  },

  async updateFolder(
    id: string,
    input: { name?: string; colour?: string; isFavourite?: boolean },
    token?: string,
  ): Promise<Folder> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Folder>(`/api/v1/folders/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const folder = state.folders.find((f) => f.id === id);
    if (!folder) throw new Error('Folder not found.');
    if (input.name !== undefined) folder.name = input.name.trim();
    if (input.colour !== undefined) folder.colour = input.colour;
    if (input.isFavourite !== undefined) folder.is_favourite = input.isFavourite;
    folder.updated_at = nowIso();
    saveLocalState(state);
    return folder;
  },

  async moveFolder(
    id: string,
    destinationParentId: string | null,
    token?: string,
  ): Promise<Folder> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Folder>(`/api/v1/folders/${id}/move`, {
        method: 'POST',
        token,
        body: JSON.stringify({ destinationParentId }),
      });
    }
    const state = loadLocalState();
    if (wouldCreateCycle(id, destinationParentId, state.folders)) {
      throw new Error('Cannot move a folder inside itself or one of its subfolders.');
    }
    const folder = state.folders.find((f) => f.id === id);
    if (!folder) throw new Error('Folder not found.');
    folder.parent_id = destinationParentId;
    folder.updated_at = nowIso();
    saveLocalState(state);
    return folder;
  },

  async deleteFolder(
    id: string,
    strategy: 'trash_all' | 'move_contents_to_parent',
    token?: string,
  ): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/folders/${id}`, {
        method: 'DELETE',
        token,
        body: JSON.stringify({ strategy }),
      });
      return;
    }
    const state = loadLocalState();
    const target = state.folders.find((f) => f.id === id);
    if (!target) return;

    if (strategy === 'move_contents_to_parent') {
      state.folders.forEach((f) => {
        if (f.parent_id === id) f.parent_id = target.parent_id;
      });
      state.notebooks.forEach((n) => {
        if (n.folder_id === id) n.folder_id = target.parent_id;
      });
      state.folders = state.folders.filter((f) => f.id !== id);
    } else {
      const toRemove = new Set<string>([id]);
      let added = true;
      while (added) {
        added = false;
        for (const f of state.folders) {
          if (f.parent_id && toRemove.has(f.parent_id) && !toRemove.has(f.id)) {
            toRemove.add(f.id);
            added = true;
          }
        }
      }
      state.folders = state.folders.filter((f) => !toRemove.has(f.id));
      state.notebooks = state.notebooks.filter((n) => !n.folder_id || !toRemove.has(n.folder_id));
    }

    saveLocalState(state);
  },

  async listNotebooks(token?: string): Promise<Notebook[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Notebook[]>('/api/v1/notebooks', { token });
    }
    return loadLocalState().notebooks.filter((n) => !n.is_archived);
  },

  async createNotebook(
    input: {
      title: string;
      description?: string;
      folderId?: string | null;
      editorMode?: EditorMode;
      coverPath?: string | null;
    },
    token?: string,
  ): Promise<Notebook> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Notebook>('/api/v1/notebooks', {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const now = nowIso();
    const notebook: Notebook = {
      id: crypto.randomUUID(),
      user_id: 'local-preview',
      folder_id: input.folderId ?? null,
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      cover_path: input.coverPath ?? '#7464D8',
      editor_mode: input.editorMode ?? 'document',
      is_favourite: false,
      is_archived: false,
      last_opened_at: now,
      created_at: now,
      updated_at: now,
    };
    state.notebooks.unshift(notebook);
    saveLocalState(state);
    return notebook;
  },

  async updateNotebook(
    id: string,
    input: { title?: string; description?: string; isFavourite?: boolean; editorMode?: EditorMode },
    token?: string,
  ): Promise<Notebook> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Notebook>(`/api/v1/notebooks/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const nb = state.notebooks.find((n) => n.id === id);
    if (!nb) throw new Error('Notebook not found.');
    if (input.title !== undefined) nb.title = input.title.trim();
    if (input.description !== undefined) nb.description = input.description.trim();
    if (input.isFavourite !== undefined) nb.is_favourite = input.isFavourite;
    if (input.editorMode !== undefined) nb.editor_mode = input.editorMode;
    nb.updated_at = nowIso();
    saveLocalState(state);
    return nb;
  },

  async moveNotebook(
    id: string,
    destinationFolderId: string | null,
    token?: string,
  ): Promise<Notebook> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Notebook>(`/api/v1/notebooks/${id}/move`, {
        method: 'POST',
        token,
        body: JSON.stringify({ destinationFolderId }),
      });
    }
    const state = loadLocalState();
    const nb = state.notebooks.find((n) => n.id === id);
    if (!nb) throw new Error('Notebook not found.');
    nb.folder_id = destinationFolderId;
    nb.updated_at = nowIso();
    saveLocalState(state);
    return nb;
  },

  async duplicateNotebook(id: string, token?: string): Promise<Notebook> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Notebook>(`/api/v1/notebooks/${id}/duplicate`, {
        method: 'POST',
        token,
      });
    }
    const state = loadLocalState();
    const source = state.notebooks.find((n) => n.id === id);
    if (!source) throw new Error('Notebook not found.');
    const now = nowIso();
    const copy: Notebook = {
      ...source,
      id: crypto.randomUUID(),
      title: `${source.title} (Copy)`,
      is_favourite: false,
      last_opened_at: now,
      created_at: now,
      updated_at: now,
    };
    state.notebooks.unshift(copy);
    saveLocalState(state);
    return copy;
  },

  async deleteNotebook(id: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/notebooks/${id}`, {
        method: 'DELETE',
        token,
      });
      return;
    }
    const state = loadLocalState();
    state.notebooks = state.notebooks.filter((n) => n.id !== id);
    saveLocalState(state);
  },
};
