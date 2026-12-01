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
export interface Page {
  id: string;
  notebook_id: string;
  page_number: number;
  content: Record<string, any>;
  settings?: Record<string, any>;
  is_favourite?: boolean;
  created_at: string;
  updated_at: string;
}


export interface FolderTreeNode extends Folder {
  children: FolderTreeNode[];
}
export interface Page {
  id: string;
  notebook_id: string;
  page_number: number;
  content: Record<string, any>;
  settings?: Record<string, any>;
  is_favourite?: boolean;
  created_at: string;
  updated_at: string;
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
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}
export interface Page {
  id: string;
  notebook_id: string;
  page_number: number;
  content: Record<string, any>;
  settings?: Record<string, any>;
  is_favourite?: boolean;
  created_at: string;
  updated_at: string;
}

