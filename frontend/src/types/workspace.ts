export type EditorMode = 'document' | 'canvas';
export type ViewMode = 'grid' | 'list';
export type SortOption = 'updated_at' | 'title' | 'created_at' | 'last_opened_at';

export interface Folder {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  icon: string;
  colour: string;
  sort_order: number;
  is_favourite: boolean;
  created_at: string;
  updated_at: string;
}

export interface FolderTreeNode extends Folder {
  children: FolderTreeNode[];
}

export interface Notebook {
  id: string;
  user_id: string;
  folder_id: string | null;
  title: string;
  description: string;
  cover_path: string | null;
  editor_mode: EditorMode;
  is_favourite: boolean;
  is_archived: boolean;
  deleted_at?: string | null;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Page {
  id: string;
  notebook_id: string;
  page_number: number;
  page_type?: EditorMode;
  content: Record<string, any>;
  settings?: Record<string, any>;
  is_favourite?: boolean;
  created_at: string;
  updated_at: string;
}

export type CanvasElementType =
  | 'text'
  | 'image'
  | 'sticker'
  | 'sticky-note'
  | 'shape'
  | 'drawing';

export interface CanvasElement {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  locked?: boolean;
  assetId?: string | null;
  properties: {
    text?: string;
    fontSize?: number;
    colour?: string;
    background?: string;
    shapeKind?: 'rect' | 'ellipse' | 'line' | 'triangle' | 'star' | 'arrow';
    strokeWidth?: number;
    opacity?: number;
    points?: number[];
    stickerEmoji?: string;
    stickerLabel?: string;
    imageUrl?: string;
  };
}

export interface CanvasDocument {
  schemaVersion: 1;
  elements: CanvasElement[];
}

export interface Asset {
  id: string;
  user_id: string;
  storage_path: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  width?: number | null;
  height?: number | null;
  created_at: string;
}

export interface NoteTemplate {
  id: string;
  user_id: string | null;
  name: string;
  category: string;
  description: string;
  page_type: EditorMode;
  content_json: Record<string, any>;
  settings_json: Record<string, any>;
  is_system: boolean;
  created_at: string;
}

export interface PageVersion {
  id: string;
  page_id: string;
  version_number: number;
  page_type: EditorMode;
  content_snapshot_json: Record<string, any>;
  settings_snapshot_json: Record<string, any>;
  label: string;
  created_at: string;
}

export interface ShareLink {
  id: string;
  resource_type: 'notebook' | 'page';
  resource_id: string;
  permission: 'view';
  token?: string;
  expires_at: string | null;
  revoked_at?: string | null;
  created_at: string;
}

export interface StudyTask {
  id: string;
  user_id: string;
  notebook_id: string | null;
  title: string;
  subject: string;
  due_at: string | null;
  priority: 'low' | 'medium' | 'high';
  status: 'todo' | 'done';
  completed_at: string | null;
  created_at: string;
}

export interface StudyReminder {
  id: string;
  user_id: string;
  notebook_id: string | null;
  title: string;
  remind_at: string;
  status: 'active' | 'dismissed';
  created_at: string;
}

export interface FocusSession {
  id: string;
  label: string;
  durationMinutes: number;
  completedAt: string;
}
