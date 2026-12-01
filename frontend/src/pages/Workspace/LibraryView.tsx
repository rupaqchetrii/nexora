import {
  ChevronRight,
  Copy,
  Edit3,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  LayoutGrid,
  List as ListIcon,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { getFolderBreadcrumbs } from '../../services/workspaceService';
import type { Folder, Notebook, SortOption, ViewMode } from '../../types/workspace';

interface LibraryViewProps {
  folders: Folder[];
  notebooks: Notebook[];
  currentFolderId: string | null;
  searchQuery: string;
  onNewFolder: (parentId: string | null) => void;
  onRenameFolder: (folder: Folder) => void;
  onMoveFolder: (folder: Folder) => void;
  onDeleteFolder: (folder: Folder) => void;
  onToggleFolderFavourite: (folder: Folder) => void;
  onNewNotebook: (folderId: string | null) => void;
  onEditNotebook: (notebook: Notebook) => void;
  onMoveNotebook: (notebook: Notebook) => void;
  onDuplicateNotebook: (notebook: Notebook) => void;
  onDeleteNotebook: (notebook: Notebook) => void;
  onToggleNotebookFavourite: (notebook: Notebook) => void;
}

export function LibraryView({
  folders,
  notebooks,
  currentFolderId,
  searchQuery,
  onNewFolder,
  onRenameFolder,
  onMoveFolder,
  onDeleteFolder,
  onToggleFolderFavourite,
  onNewNotebook,
  onEditNotebook,
  onMoveNotebook,
  onDuplicateNotebook,
  onDeleteNotebook,
  onToggleNotebookFavourite,
}: LibraryViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('updated_at');

  const breadcrumbs = getFolderBreadcrumbs(currentFolderId, folders);
  const currentFolder = currentFolderId
    ? folders.find((f) => f.id === currentFolderId) ?? null
    : null;

  const childFolders = folders
    .filter((f) => f.parent_id === currentFolderId)
    .filter((f) =>
      searchQuery.trim()
        ? f.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
        : true,
    )
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));

  const visibleNotebooks = notebooks
    .filter((n) => (currentFolderId ? n.folder_id === currentFolderId : true))
    .filter((n) =>
      searchQuery.trim()
        ? n.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
        : true,
    )
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'created_at') {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sortBy === 'last_opened_at') {
        return (
          new Date(b.last_opened_at ?? b.updated_at).getTime() -
          new Date(a.last_opened_at ?? a.updated_at).getTime()
        );
      }
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

  const folderMap = new Map(folders.map((f) => [f.id, f]));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="Folder breadcrumbs" className="flex items-center flex-wrap gap-1.5 text-sm">
        <Link
          to="/workspace/library"
          className={`hover:text-text-primary transition-colors ${
            !currentFolderId ? 'font-semibold text-text-primary' : 'text-text-secondary'
          }`}
        >
          Workspace
        </Link>
        {breadcrumbs.map((crumb, idx) => {
          const isLast = idx === breadcrumbs.length - 1;
          return (
            <span key={crumb.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-text-secondary" aria-hidden="true" />
              <Link
                to={`/workspace/folders/${crumb.id}`}
                className={`hover:text-text-primary transition-colors ${
                  isLast ? 'font-semibold text-text-primary' : 'text-text-secondary'
                }`}
              >
                {crumb.name}
              </Link>
            </span>
          );
        })}
      </nav>

      {/* Header & Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-text-primary">
            {currentFolder ? currentFolder.name : 'All Notebooks'}
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            {childFolders.length} folder{childFolders.length === 1 ? '' : 's'} ·{' '}
            {visibleNotebooks.length} notebook{visibleNotebooks.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Sort notebooks"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-9 rounded-control border border-border bg-surface px-2.5 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            <option value="updated_at">Last edited</option>
            <option value="last_opened_at">Recently opened</option>
            <option value="created_at">Date created</option>
            <option value="title">Name (A–Z)</option>
          </select>

          <div className="inline-flex rounded-control border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`p-1.5 rounded-lg ${
                viewMode === 'grid' ? 'bg-accent/15 text-accent' : 'text-text-secondary'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`p-1.5 rounded-lg ${
                viewMode === 'list' ? 'bg-accent/15 text-accent' : 'text-text-secondary'
              }`}
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onNewFolder(currentFolderId)}
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            Subfolder
          </Button>
          <Button size="sm" onClick={() => onNewNotebook(currentFolderId)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Notebook
          </Button>
        </div>
      </div>

      {/* Folders Section */}
      {childFolders.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Folders
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {childFolders.map((folder) => (
              <div
                key={folder.id}
                className="group rounded-panel border border-border bg-surface p-3.5 flex items-center justify-between gap-2 hover:border-accent/50 transition-colors"
              >
                <Link
                  to={`/workspace/folders/${folder.id}`}
                  className="flex items-center gap-2.5 min-w-0 flex-1"
                >
                  <FolderIcon
                    className="h-5 w-5 shrink-0"
                    style={{ color: folder.colour }}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-text-primary truncate">
                    {folder.name}
                  </span>
                </Link>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onToggleFolderFavourite(folder)}
                    aria-label={folder.is_favourite ? 'Unfavourite folder' : 'Favourite folder'}
                    className={`p-1.5 rounded-control ${
                      folder.is_favourite
                        ? 'text-warning'
                        : 'text-text-secondary/60 hover:text-text-primary'
                    }`}
                  >
                    <Star
                      className="h-3.5 w-3.5"
                      fill={folder.is_favourite ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRenameFolder(folder)}
                    aria-label={`Rename ${folder.name}`}
                    title="Rename"
                    className="p-1.5 rounded-control text-text-secondary/70 hover:text-text-primary"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveFolder(folder)}
                    aria-label={`Move ${folder.name}`}
                    title="Move"
                    className="p-1.5 rounded-control text-text-secondary/70 hover:text-text-primary"
                  >
                    <FolderInput className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(folder)}
                    aria-label={`Delete ${folder.name}`}
                    title="Delete"
                    className="p-1.5 rounded-control text-text-secondary/70 hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Notebooks Section */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Notebooks
        </h2>

        {visibleNotebooks.length === 0 ? (
          <div className="rounded-panel border border-dashed border-border bg-surface/50 p-10 text-center space-y-3">
            <p className="text-sm text-text-secondary">
              {searchQuery.trim()
                ? `No notebooks matching "${searchQuery}".`
                : 'No notebooks in this location yet.'}
            </p>
            <Button size="sm" onClick={() => onNewNotebook(currentFolderId)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create notebook here
            </Button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleNotebooks.map((nb) => (
              <div
                key={nb.id}
                className="rounded-panel border border-border bg-surface p-4 flex flex-col justify-between gap-4 hover:border-accent/50 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: nb.cover_path ?? '#7464D8' }}
                        aria-hidden="true"
                      />
                      <Link
                        to={`/workspace/notebook/${nb.id}`}
                        className="font-heading text-sm font-semibold text-text-primary hover:text-accent transition-colors truncate"
                      >
                        {nb.title}
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleNotebookFavourite(nb)}
                      aria-label={nb.is_favourite ? 'Unfavourite notebook' : 'Favourite notebook'}
                      className={`p-1 rounded-control ${
                        nb.is_favourite
                          ? 'text-warning'
                          : 'text-text-secondary/50 hover:text-text-primary'
                      }`}
                    >
                      <Star
                        className="h-4 w-4"
                        fill={nb.is_favourite ? 'currentColor' : 'none'}
                      />
                    </button>
                  </div>
                  {nb.description && (
                    <p className="text-xs text-text-secondary line-clamp-2">{nb.description}</p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/70">
                  <span className="text-[11px] text-text-secondary truncate">
                    {nb.folder_id ? folderMap.get(nb.folder_id)?.name ?? 'Folder' : 'Root'} ·{' '}
                    {nb.editor_mode}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onEditNotebook(nb)}
                      aria-label={`Edit ${nb.title}`}
                      title="Edit"
                      className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateNotebook(nb)}
                      aria-label={`Duplicate ${nb.title}`}
                      title="Duplicate"
                      className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveNotebook(nb)}
                      aria-label={`Move ${nb.title}`}
                      title="Move"
                      className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
                    >
                      <FolderInput className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNotebook(nb)}
                      aria-label={`Delete ${nb.title}`}
                      title="Delete"
                      className="p-1.5 rounded-control text-text-secondary hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-panel border border-border bg-surface divide-y divide-border overflow-hidden">
            {visibleNotebooks.map((nb) => (
              <div
                key={nb.id}
                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-bg/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: nb.cover_path ?? '#7464D8' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/workspace/notebook/${nb.id}`}
                      className="text-sm font-medium text-text-primary hover:text-accent transition-colors truncate block"
                    >
                      {nb.title}
                    </Link>
                    <p className="text-xs text-text-secondary truncate">
                      {nb.folder_id ? folderMap.get(nb.folder_id)?.name ?? 'Folder' : 'Root'} ·{' '}
                      {nb.editor_mode} · Updated{' '}
                      {new Date(nb.updated_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleNotebookFavourite(nb)}
                    aria-label={nb.is_favourite ? 'Unfavourite notebook' : 'Favourite notebook'}
                    className={`p-1.5 rounded-control ${
                      nb.is_favourite ? 'text-warning' : 'text-text-secondary hover:text-text-primary'
                    }`}
                  >
                    <Star
                      className="h-4 w-4"
                      fill={nb.is_favourite ? 'currentColor' : 'none'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditNotebook(nb)}
                    aria-label={`Edit ${nb.title}`}
                    className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateNotebook(nb)}
                    aria-label={`Duplicate ${nb.title}`}
                    className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveNotebook(nb)}
                    aria-label={`Move ${nb.title}`}
                    className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
                  >
                    <FolderInput className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNotebook(nb)}
                    aria-label={`Delete ${nb.title}`}
                    className="p-1.5 rounded-control text-text-secondary hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
