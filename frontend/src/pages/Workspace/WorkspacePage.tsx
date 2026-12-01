import { RotateCcw, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
import { Button } from '../../components/ui/Button';
import {
  DeleteFolderModal,
  FolderModal,
  MoveModal,
  NotebookModal,
} from '../../components/shared/WorkspaceModals';
import { useWorkspaceData } from '../../hooks/useWorkspaceData';
import type { Folder, Notebook } from '../../types/workspace';
import { DashboardView } from './DashboardView';
import { LibraryView } from './LibraryView';
import { StudyUtilitiesView } from './StudyUtilitiesView';
import { TemplatesView } from './TemplatesView';

export function WorkspacePage({
  mode,
}: {
  mode: 'dashboard' | 'library' | 'folder' | 'templates' | 'favourites' | 'trash' | 'study';
}) {
  const { folderId } = useParams<{ folderId: string }>();
  const activeFolderId = mode === 'folder' ? folderId ?? null : null;

  const {
    folders,
    notebooks,
    trashedNotebooks,
    isLoading,
    createFolder,
    updateFolder,
    moveFolder,
    deleteFolder,
    createNotebook,
    updateNotebook,
    moveNotebook,
    duplicateNotebook,
    deleteNotebook,
    restoreNotebook,
    permanentlyDeleteNotebook,
  } = useWorkspaceData();

  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [folderModal, setFolderModal] = useState<{
    open: boolean;
    folder?: Folder | null;
    parentId?: string | null;
  }>({ open: false });

  const [notebookModal, setNotebookModal] = useState<{
    open: boolean;
    notebook?: Notebook | null;
    defaultFolderId?: string | null;
  }>({ open: false });

  const [moveModal, setMoveModal] = useState<{
    open: boolean;
    itemType: 'folder' | 'notebook';
    itemId: string;
    itemName: string;
    currentParentId: string | null;
  } | null>(null);

  const [deleteFolderTarget, setDeleteFolderTarget] = useState<Folder | null>(null);

  const folderHasContents = (targetId: string) =>
    folders.some((f) => f.parent_id === targetId) ||
    notebooks.some((n) => n.folder_id === targetId);

  return (
    <WorkspaceLayout
      folders={folders}
      activeFolderId={activeFolderId}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onNewFolder={(parentId = null) => setFolderModal({ open: true, parentId })}
      onNewNotebook={(defaultFolderId = null) =>
        setNotebookModal({ open: true, defaultFolderId })
      }
    >
      {isLoading ? (
        <div className="mx-auto max-w-5xl py-16 text-center text-sm text-text-secondary">
          Loading workspace...
        </div>
      ) : mode === 'study' ? (
        <StudyUtilitiesView />
      ) : mode === 'templates' ? (
        <TemplatesView searchQuery={searchQuery} />
      ) : mode === 'favourites' ? (
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-text-primary">Favourites</h1>
            <p className="text-sm text-text-secondary">
              Your starred notebooks for quick access.
            </p>
          </div>
          {notebooks.filter((n) => n.is_favourite).length === 0 ? (
            <div className="rounded-panel border border-border bg-surface p-10 text-center text-sm text-text-secondary">
              No favourite notebooks yet. Star any notebook to pin it here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {notebooks
                .filter((n) => n.is_favourite)
                .map((nb) => (
                  <div
                    key={nb.id}
                    className="rounded-panel border border-border bg-surface p-4 flex items-center justify-between gap-3 hover:border-accent/50 transition-colors"
                  >
                    <Link
                      to={`/workspace/notebook/${nb.id}`}
                      className="font-heading text-sm font-semibold text-text-primary hover:text-accent truncate"
                    >
                      {nb.title}
                    </Link>
                    <button
                      type="button"
                      onClick={() => updateNotebook.mutate({ id: nb.id, isFavourite: false })}
                      aria-label="Remove from favourites"
                      className="text-warning p-1"
                    >
                      <Star className="h-4 w-4" fill="currentColor" />
                    </button>
                  </div>
                ))}
            </div>
          )}
        </div>
      ) : mode === 'trash' ? (
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <h1 className="font-heading text-2xl font-semibold text-text-primary">Trash</h1>
            <p className="text-sm text-text-secondary">
              Restore deleted notebooks or remove them permanently.
            </p>
          </div>
          {trashedNotebooks.length === 0 ? (
            <div className="rounded-panel border border-border bg-surface p-10 text-center text-sm text-text-secondary">
              Trash is empty.
            </div>
          ) : (
            <div className="rounded-panel border border-border bg-surface divide-y divide-border">
              {trashedNotebooks.map((nb) => (
                <div key={nb.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">{nb.title}</p>
                    <p className="text-xs text-text-secondary">
                      Deleted {nb.deleted_at ? new Date(nb.deleted_at).toLocaleDateString() : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => restoreNotebook.mutate(nb.id)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Restore
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => permanentlyDeleteNotebook.mutate(nb.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : mode === 'dashboard' ? (
        <DashboardView
          folders={folders}
          notebooks={notebooks}
          searchQuery={searchQuery}
          onNewFolder={() => setFolderModal({ open: true, parentId: null })}
          onNewNotebook={() => setNotebookModal({ open: true, defaultFolderId: null })}
          onToggleNotebookFavourite={(nb) =>
            updateNotebook.mutate({ id: nb.id, isFavourite: !nb.is_favourite })
          }
        />
      ) : (
        <LibraryView
          folders={folders}
          notebooks={notebooks}
          currentFolderId={activeFolderId}
          searchQuery={searchQuery}
          onNewFolder={(parentId) => setFolderModal({ open: true, parentId })}
          onRenameFolder={(folder) => setFolderModal({ open: true, folder })}
          onMoveFolder={(folder) =>
            setMoveModal({
              open: true,
              itemType: 'folder',
              itemId: folder.id,
              itemName: folder.name,
              currentParentId: folder.parent_id,
            })
          }
          onDeleteFolder={(folder) => setDeleteFolderTarget(folder)}
          onToggleFolderFavourite={(folder) =>
            updateFolder.mutate({ id: folder.id, isFavourite: !folder.is_favourite })
          }
          onNewNotebook={(fId) => setNotebookModal({ open: true, defaultFolderId: fId })}
          onEditNotebook={(nb) => setNotebookModal({ open: true, notebook: nb })}
          onMoveNotebook={(nb) =>
            setMoveModal({
              open: true,
              itemType: 'notebook',
              itemId: nb.id,
              itemName: nb.title,
              currentParentId: nb.folder_id,
            })
          }
          onDuplicateNotebook={(nb) => duplicateNotebook.mutate(nb.id)}
          onDeleteNotebook={(nb) => deleteNotebook.mutate(nb.id)}
          onToggleNotebookFavourite={(nb) =>
            updateNotebook.mutate({ id: nb.id, isFavourite: !nb.is_favourite })
          }
        />
      )}

      <FolderModal
        open={folderModal.open}
        initialFolder={folderModal.folder}
        parentId={folderModal.parentId}
        folders={folders}
        onClose={() => setFolderModal({ open: false })}
        onSubmit={(data) => {
          if (folderModal.folder) {
            updateFolder.mutate({
              id: folderModal.folder.id,
              name: data.name,
              colour: data.colour,
            });
          } else {
            createFolder.mutate(data);
          }
        }}
      />

      <NotebookModal
        open={notebookModal.open}
        initialNotebook={notebookModal.notebook}
        defaultFolderId={notebookModal.defaultFolderId}
        folders={folders}
        onClose={() => setNotebookModal({ open: false })}
        onSubmit={(data) => {
          if (notebookModal.notebook) {
            updateNotebook.mutate({
              id: notebookModal.notebook.id,
              title: data.title,
              description: data.description,
            });
          } else {
            createNotebook.mutate(data);
          }
        }}
      />

      {moveModal && (
        <MoveModal
          open={moveModal.open}
          itemType={moveModal.itemType}
          itemId={moveModal.itemId}
          itemName={moveModal.itemName}
          currentParentId={moveModal.currentParentId}
          folders={folders}
          onClose={() => setMoveModal(null)}
          onMove={(destinationId) => {
            if (moveModal.itemType === 'folder') {
              moveFolder.mutate({ id: moveModal.itemId, destinationParentId: destinationId });
            } else {
              moveNotebook.mutate({ id: moveModal.itemId, destinationFolderId: destinationId });
            }
          }}
        />
      )}

      <DeleteFolderModal
        open={Boolean(deleteFolderTarget)}
        folder={deleteFolderTarget}
        hasContents={deleteFolderTarget ? folderHasContents(deleteFolderTarget.id) : false}
        onClose={() => setDeleteFolderTarget(null)}
        onConfirm={(strategy) => {
          if (deleteFolderTarget) {
            deleteFolder.mutate({ id: deleteFolderTarget.id, strategy });
          }
        }}
      />
    </WorkspaceLayout>
  );
}
