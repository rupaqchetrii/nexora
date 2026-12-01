import type {
  Asset,
  EditorMode,
  Folder,
  FolderTreeNode,
  FocusSession,
  Notebook,
  NoteTemplate,
  Page,
  PageVersion,
  ShareLink,
  StudyReminder,
  StudyTask,
} from '../types/workspace';
import { SYSTEM_TEMPLATES } from '../utils/templateCatalog';
import { apiRequest } from './api';
import { isSupabaseConfigured } from './supabase';

const LOCAL_STORAGE_KEY = 'nexora-local-preview-v1';

interface LocalWorkspaceState {
  folders: Folder[];
  notebooks: Notebook[];
  pages?: Page[];
  assets?: Asset[];
  templates?: NoteTemplate[];
  versions?: PageVersion[];
  shares?: ShareLink[];
  tasks?: StudyTask[];
  reminders?: StudyReminder[];
  focusSessions?: FocusSession[];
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

  return {
    folders,
    notebooks,
    pages: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        notebook_id: '22222222-2222-4222-8222-222222222201',
        page_number: 1,
        content: {
          type: 'doc',
          content: [
            {
              type: 'heading',
              attrs: { level: 1 },
              content: [{ type: 'text', text: 'Limits and Continuity — Lecture 1' }],
            },
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'A function f(x) has a limit L as x approaches a if for every ε > 0 there exists δ > 0 such that 0 < |x - a| < δ implies |f(x) - L| < ε.',
                },
              ],
            },
            {
              type: 'taskList',
              content: [
                {
                  type: 'taskItem',
                  attrs: { checked: true },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Review ε-δ definition' }] }],
                },
                {
                  type: 'taskItem',
                  attrs: { checked: false },
                  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Solve Squeeze Theorem practice problems' }] }],
                },
              ],
            },
          ],
        },
        settings: { background: 'lined', pageSize: 'A4' },
        page_type: 'document',
        is_favourite: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: '33333333-3333-4333-8333-333333333302',
        notebook_id: '22222222-2222-4222-8222-222222222202',
        page_number: 1,
        page_type: 'canvas',
        content: {
          schemaVersion: 1,
          elements: [
            {
              id: 'el-1',
              type: 'sticky-note',
              x: 60,
              y: 60,
              width: 210,
              height: 150,
              rotation: -2,
              zIndex: 1,
              properties: {
                text: 'Arrays vs Linked Lists\n• O(1) random access\n• O(1) head insert',
                fontSize: 15,
                colour: '#202127',
                background: '#FEF3C7',
              },
            },
            {
              id: 'el-2',
              type: 'sticky-note',
              x: 320,
              y: 80,
              width: 210,
              height: 150,
              rotation: 1,
              zIndex: 2,
              properties: {
                text: 'Binary Trees\nIn-order, Pre-order, Post-order traversals',
                fontSize: 15,
                colour: '#202127',
                background: '#DBEAFE',
              },
            },
            {
              id: 'el-3',
              type: 'sticker',
              x: 560,
              y: 70,
              width: 90,
              height: 90,
              rotation: 0,
              zIndex: 3,
              properties: {
                stickerEmoji: '💡',
                stickerLabel: 'Key Idea',
                fontSize: 48,
              },
            },
          ],
        },
        settings: { background: 'dotted', pageSize: 'A4' },
        is_favourite: false,
        created_at: now,
        updated_at: now,
      },
    ],
    assets: [],
  };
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
    return loadLocalState().notebooks.filter((n) => !n.is_archived && !n.deleted_at);
  },

  async listTrashedNotebooks(token?: string): Promise<Notebook[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Notebook[]>('/api/v1/notebooks?archived=true', { token });
    }
    return loadLocalState().notebooks.filter((n) => Boolean(n.deleted_at));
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
    const nb = state.notebooks.find((n) => n.id === id);
    if (nb) {
      nb.deleted_at = nowIso();
      saveLocalState(state);
    }
  },

  async restoreNotebook(id: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/notebooks/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isArchived: false }),
      });
      return;
    }
    const state = loadLocalState();
    const nb = state.notebooks.find((n) => n.id === id);
    if (nb) {
      nb.deleted_at = null;
      nb.is_archived = false;
      nb.updated_at = nowIso();
      saveLocalState(state);
    }
  },

  async permanentlyDeleteNotebook(id: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/notebooks/${id}`, { method: 'DELETE', token });
      return;
    }
    const state = loadLocalState();
    state.notebooks = state.notebooks.filter((n) => n.id !== id);
    if (state.pages) {
      state.pages = state.pages.filter((p) => p.notebook_id !== id);
    }
    saveLocalState(state);
  },

  async listPages(notebookId: string, token?: string): Promise<Page[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Page[]>(`/api/v1/notebooks/${notebookId}/pages`, { token });
    }
    const state = loadLocalState();
    const pages = (state.pages ?? [])
      .filter((p) => p.notebook_id === notebookId)
      .sort((a, b) => a.page_number - b.page_number);

    if (pages.length === 0) {
      const created = await this.createPage(notebookId, { pageNumber: 1 }, token);
      return [created];
    }
    return pages;
  },

  async createPage(
    notebookId: string,
    input: {
      pageNumber?: number;
      pageType?: EditorMode;
      content?: Record<string, any>;
      settings?: Record<string, any>;
    } = {},
    token?: string,
  ): Promise<Page> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Page>(`/api/v1/notebooks/${notebookId}/pages`, {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const existing = (state.pages ?? []).filter((p) => p.notebook_id === notebookId);
    const nb = state.notebooks.find((n) => n.id === notebookId);
    const resolvedType = input.pageType ?? nb?.editor_mode ?? 'document';
    const maxNum = existing.reduce((max, p) => Math.max(max, p.page_number), 0);
    const now = nowIso();
    const page: Page = {
      id: crypto.randomUUID(),
      notebook_id: notebookId,
      page_number: input.pageNumber ?? maxNum + 1,
      page_type: resolvedType,
      content:
        input.content ??
        (resolvedType === 'canvas'
          ? { schemaVersion: 1, elements: [] }
          : { type: 'doc', content: [{ type: 'paragraph' }] }),
      settings: input.settings ?? { background: 'blank', pageSize: 'A4' },
      is_favourite: false,
      created_at: now,
      updated_at: now,
    };
    state.pages = [...(state.pages ?? []), page];
    saveLocalState(state);
    return page;
  },

  async updatePage(
    pageId: string,
    input: {
      pageNumber?: number;
      pageType?: EditorMode;
      content?: Record<string, any>;
      settings?: Record<string, any>;
      isFavourite?: boolean;
    },
    token?: string,
  ): Promise<Page> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Page>(`/api/v1/pages/${pageId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const pages = state.pages ?? [];
    const page = pages.find((p) => p.id === pageId);
    if (!page) throw new Error('Page not found.');
    if (input.pageNumber !== undefined) page.page_number = input.pageNumber;
    if (input.pageType !== undefined) page.page_type = input.pageType;
    if (input.content !== undefined) page.content = input.content;
    if (input.settings !== undefined) page.settings = input.settings;
    if (input.isFavourite !== undefined) page.is_favourite = input.isFavourite;
    page.updated_at = nowIso();
    saveLocalState(state);
    return page;
  },

  async deletePage(pageId: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/pages/${pageId}`, {
        method: 'DELETE',
        token,
      });
      return;
    }
    const state = loadLocalState();
    state.pages = (state.pages ?? []).filter((p) => p.id !== pageId);
    saveLocalState(state);
  },

  async duplicatePage(pageId: string, token?: string): Promise<Page> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Page>(`/api/v1/pages/${pageId}/duplicate`, {
        method: 'POST',
        token,
        body: JSON.stringify({}),
      });
    }
    const state = loadLocalState();
    const pages = state.pages ?? [];
    const src = pages.find((p) => p.id === pageId);
    if (!src) throw new Error('Source page not found.');
    const siblingMax = pages
      .filter((p) => p.notebook_id === src.notebook_id)
      .reduce((max, p) => Math.max(max, p.page_number), 0);
    const now = nowIso();
    const copy: Page = {
      ...src,
      id: crypto.randomUUID(),
      page_number: siblingMax + 1,
      content: JSON.parse(JSON.stringify(src.content)),
      settings: src.settings ? { ...src.settings } : {},
      created_at: now,
      updated_at: now,
    };
    state.pages = [...pages, copy];
    saveLocalState(state);
    return copy;
  },

  async movePage(pageId: string, newPageNumber: number, token?: string): Promise<Page> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Page>(`/api/v1/pages/${pageId}/move`, {
        method: 'POST',
        token,
        body: JSON.stringify({ newPageNumber }),
      });
    }
    const state = loadLocalState();
    const pages = state.pages ?? [];
    const page = pages.find((p) => p.id === pageId);
    if (!page) throw new Error('Page not found.');
    const oldNumber = page.page_number;
    if (oldNumber !== newPageNumber) {
      for (const p of pages) {
        if (p.notebook_id !== page.notebook_id || p.id === page.id) continue;
        if (newPageNumber > oldNumber && p.page_number > oldNumber && p.page_number <= newPageNumber) {
          p.page_number -= 1;
        } else if (newPageNumber < oldNumber && p.page_number >= newPageNumber && p.page_number < oldNumber) {
          p.page_number += 1;
        }
      }
      page.page_number = newPageNumber;
      page.updated_at = nowIso();
      saveLocalState(state);
    }
    return page;
  },

  async listAssets(token?: string): Promise<Asset[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Asset[]>('/api/v1/assets', { token });
    }
    const state = loadLocalState();
    return state.assets ?? [];
  },

  async uploadImageAsset(file: File, token?: string): Promise<Asset> {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];
    if (!allowed.includes(file.type)) {
      throw new Error('Unsupported image format. Use JPEG, PNG, WebP, or SVG.');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('Image exceeds the 10 MB limit.');
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });

    if (isSupabaseConfigured && token) {
      return apiRequest<Asset>('/api/v1/assets', {
        method: 'POST',
        token,
        body: JSON.stringify({
          originalName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          storagePath: dataUrl,
        }),
      });
    }

    const state = loadLocalState();
    const asset: Asset = {
      id: crypto.randomUUID(),
      user_id: 'local-preview',
      storage_path: dataUrl,
      original_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      created_at: nowIso(),
    };
    state.assets = [asset, ...(state.assets ?? [])];
    saveLocalState(state);
    return asset;
  },

  async deleteAsset(assetId: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/assets/${assetId}`, { method: 'DELETE', token });
      return;
    }
    const state = loadLocalState();
    state.assets = (state.assets ?? []).filter((a) => a.id !== assetId);
    saveLocalState(state);
  },

  async listTemplates(token?: string): Promise<NoteTemplate[]> {
    if (isSupabaseConfigured && token) {
      const remote = await apiRequest<NoteTemplate[]>('/api/v1/templates', { token });
      return [...remote, ...SYSTEM_TEMPLATES];
    }
    const state = loadLocalState();
    return [...(state.templates ?? []), ...SYSTEM_TEMPLATES];
  },

  async createTemplate(
    input: {
      name: string;
      category?: string;
      description?: string;
      pageType?: EditorMode;
      contentJson: Record<string, any>;
      settingsJson?: Record<string, any>;
    },
    token?: string,
  ): Promise<NoteTemplate> {
    if (isSupabaseConfigured && token) {
      return apiRequest<NoteTemplate>('/api/v1/templates', {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const template: NoteTemplate = {
      id: crypto.randomUUID(),
      user_id: 'local-preview',
      name: input.name.trim(),
      category: input.category ?? 'Personal',
      description: input.description?.trim() ?? '',
      page_type: input.pageType ?? 'document',
      content_json: input.contentJson,
      settings_json: input.settingsJson ?? {},
      is_system: false,
      created_at: nowIso(),
    };
    state.templates = [template, ...(state.templates ?? [])];
    saveLocalState(state);
    return template;
  },

  async deleteTemplate(templateId: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/templates/${templateId}`, { method: 'DELETE', token });
      return;
    }
    const state = loadLocalState();
    state.templates = (state.templates ?? []).filter((t) => t.id !== templateId);
    saveLocalState(state);
  },

  async listPageVersions(pageId: string, token?: string): Promise<PageVersion[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<PageVersion[]>(`/api/v1/pages/${pageId}/versions`, { token });
    }
    const state = loadLocalState();
    return (state.versions ?? [])
      .filter((v) => v.page_id === pageId)
      .sort((a, b) => b.version_number - a.version_number);
  },

  async createPageVersion(
    pageId: string,
    label?: string,
    token?: string,
  ): Promise<PageVersion> {
    if (isSupabaseConfigured && token) {
      return apiRequest<PageVersion>(`/api/v1/pages/${pageId}/versions`, {
        method: 'POST',
        token,
        body: JSON.stringify({ label }),
      });
    }
    const state = loadLocalState();
    const page = (state.pages ?? []).find((p) => p.id === pageId);
    if (!page) throw new Error('Page not found.');
    const existing = (state.versions ?? []).filter((v) => v.page_id === pageId);
    const nextNum = existing.reduce((m, v) => Math.max(m, v.version_number), 0) + 1;
    const version: PageVersion = {
      id: crypto.randomUUID(),
      page_id: pageId,
      version_number: nextNum,
      page_type: page.page_type ?? 'document',
      content_snapshot_json: JSON.parse(JSON.stringify(page.content ?? {})),
      settings_snapshot_json: JSON.parse(JSON.stringify(page.settings ?? {})),
      label: label?.trim() || `Snapshot v${nextNum}`,
      created_at: nowIso(),
    };
    state.versions = [version, ...(state.versions ?? [])];
    saveLocalState(state);
    return version;
  },

  async restorePageVersion(
    pageId: string,
    versionId: string,
    token?: string,
  ): Promise<Page> {
    if (isSupabaseConfigured && token) {
      return apiRequest<Page>(`/api/v1/pages/${pageId}/restore/${versionId}`, {
        method: 'POST',
        token,
      });
    }
    const state = loadLocalState();
    const version = (state.versions ?? []).find((v) => v.id === versionId && v.page_id === pageId);
    if (!version) throw new Error('Version snapshot not found.');
    const page = (state.pages ?? []).find((p) => p.id === pageId);
    if (!page) throw new Error('Page not found.');
    page.page_type = version.page_type;
    page.content = JSON.parse(JSON.stringify(version.content_snapshot_json));
    page.settings = JSON.parse(JSON.stringify(version.settings_snapshot_json));
    page.updated_at = nowIso();
    saveLocalState(state);
    return page;
  },

  async listShareLinks(resourceId: string, token?: string): Promise<ShareLink[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<ShareLink[]>(`/api/v1/shares?resourceId=${resourceId}`, { token });
    }
    const state = loadLocalState();
    return (state.shares ?? []).filter((s) => s.resource_id === resourceId && !s.revoked_at);
  },

  async createShareLink(
    resourceId: string,
    expiresInDays?: number,
    token?: string,
  ): Promise<ShareLink> {
    if (isSupabaseConfigured && token) {
      return apiRequest<ShareLink>('/api/v1/shares', {
        method: 'POST',
        token,
        body: JSON.stringify({
          resourceType: 'notebook',
          resourceId,
          permission: 'view',
          expiresInDays,
        }),
      });
    }
    const state = loadLocalState();
    const link: ShareLink = {
      id: crypto.randomUUID(),
      resource_type: 'notebook',
      resource_id: resourceId,
      permission: 'view',
      token: crypto.randomUUID().replace(/-/g, ''),
      expires_at: expiresInDays
        ? new Date(Date.now() + expiresInDays * 86_400_000).toISOString()
        : null,
      revoked_at: null,
      created_at: nowIso(),
    };
    state.shares = [link, ...(state.shares ?? [])];
    saveLocalState(state);
    return link;
  },

  async revokeShareLink(shareId: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/shares/${shareId}`, { method: 'DELETE', token });
      return;
    }
    const state = loadLocalState();
    const link = (state.shares ?? []).find((s) => s.id === shareId);
    if (link) {
      link.revoked_at = nowIso();
      saveLocalState(state);
    }
  },

  async getSharedNotebook(shareToken: string): Promise<{
    notebook: Notebook;
    pages: Page[];
    permission: 'view';
  }> {
    if (isSupabaseConfigured) {
      return apiRequest(`/api/v1/shared/${shareToken}`);
    }
    const state = loadLocalState();
    const link = (state.shares ?? []).find(
      (s) => s.token === shareToken && !s.revoked_at,
    );
    if (!link) throw new Error('Share link not found or revoked.');
    if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) {
      throw new Error('Share link has expired.');
    }
    const notebook = state.notebooks.find((n) => n.id === link.resource_id && !n.deleted_at);
    if (!notebook) throw new Error('Shared notebook not found.');
    const pages = (state.pages ?? [])
      .filter((p) => p.notebook_id === notebook.id)
      .sort((a, b) => a.page_number - b.page_number);
    return { notebook, pages, permission: 'view' };
  },

  async globalSearch(
    query: string,
    token?: string,
  ): Promise<{ notebooks: Notebook[]; folders: Folder[] }> {
    const q = query.trim().toLowerCase();
    if (!q) return { notebooks: [], folders: [] };
    if (isSupabaseConfigured && token) {
      return apiRequest(`/api/v1/search?q=${encodeURIComponent(q)}`, { token });
    }
    const state = loadLocalState();
    return {
      notebooks: state.notebooks.filter(
        (n) =>
          !n.deleted_at &&
          (n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q)),
      ),
      folders: state.folders.filter((f) => f.name.toLowerCase().includes(q)),
    };
  },

  async listTasks(token?: string): Promise<StudyTask[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<StudyTask[]>('/api/v1/tasks', { token });
    }
    return loadLocalState().tasks ?? [];
  },

  async createTask(
    input: {
      title: string;
      subject?: string;
      notebookId?: string | null;
      dueAt?: string | null;
      priority?: 'low' | 'medium' | 'high';
    },
    token?: string,
  ): Promise<StudyTask> {
    if (isSupabaseConfigured && token) {
      return apiRequest<StudyTask>('/api/v1/tasks', {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const task: StudyTask = {
      id: crypto.randomUUID(),
      user_id: 'local-preview',
      notebook_id: input.notebookId ?? null,
      title: input.title.trim(),
      subject: input.subject?.trim() ?? '',
      due_at: input.dueAt ?? null,
      priority: input.priority ?? 'medium',
      status: 'todo',
      completed_at: null,
      created_at: nowIso(),
    };
    state.tasks = [task, ...(state.tasks ?? [])];
    saveLocalState(state);
    return task;
  },

  async toggleTask(
    taskId: string,
    status: 'todo' | 'done',
    token?: string,
  ): Promise<StudyTask> {
    if (isSupabaseConfigured && token) {
      return apiRequest<StudyTask>(`/api/v1/tasks/${taskId}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
    }
    const state = loadLocalState();
    const task = (state.tasks ?? []).find((t) => t.id === taskId);
    if (!task) throw new Error('Task not found.');
    task.status = status;
    task.completed_at = status === 'done' ? nowIso() : null;
    saveLocalState(state);
    return task;
  },

  async deleteTask(taskId: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/tasks/${taskId}`, { method: 'DELETE', token });
      return;
    }
    const state = loadLocalState();
    state.tasks = (state.tasks ?? []).filter((t) => t.id !== taskId);
    saveLocalState(state);
  },

  async listReminders(token?: string): Promise<StudyReminder[]> {
    if (isSupabaseConfigured && token) {
      return apiRequest<StudyReminder[]>('/api/v1/reminders', { token });
    }
    return loadLocalState().reminders ?? [];
  },

  async createReminder(
    input: { title: string; remindAt: string; notebookId?: string | null },
    token?: string,
  ): Promise<StudyReminder> {
    if (isSupabaseConfigured && token) {
      return apiRequest<StudyReminder>('/api/v1/reminders', {
        method: 'POST',
        token,
        body: JSON.stringify(input),
      });
    }
    const state = loadLocalState();
    const reminder: StudyReminder = {
      id: crypto.randomUUID(),
      user_id: 'local-preview',
      notebook_id: input.notebookId ?? null,
      title: input.title.trim(),
      remind_at: input.remindAt,
      status: 'active',
      created_at: nowIso(),
    };
    state.reminders = [reminder, ...(state.reminders ?? [])];
    saveLocalState(state);
    return reminder;
  },

  async deleteReminder(reminderId: string, token?: string): Promise<void> {
    if (isSupabaseConfigured && token) {
      await apiRequest(`/api/v1/reminders/${reminderId}`, { method: 'DELETE', token });
      return;
    }
    const state = loadLocalState();
    state.reminders = (state.reminders ?? []).filter((r) => r.id !== reminderId);
    saveLocalState(state);
  },

  listFocusSessions(): FocusSession[] {
    return loadLocalState().focusSessions ?? [];
  },

  logFocusSession(label: string, durationMinutes: number): FocusSession {
    const state = loadLocalState();
    const entry: FocusSession = {
      id: crypto.randomUUID(),
      label: label.trim() || 'Focus session',
      durationMinutes,
      completedAt: nowIso(),
    };
    state.focusSessions = [entry, ...(state.focusSessions ?? [])].slice(0, 20);
    saveLocalState(state);
    return entry;
  },
};
