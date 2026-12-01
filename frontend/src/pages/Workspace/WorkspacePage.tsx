import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../../components/layout/WorkspaceLayout';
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
import { TemplatesView } from './TemplatesView';

export function WorkspacePage({
  mode,
}: {
  mode: 'dashboard' | 'library' | 'folder' | 'templates';
}) {
  const { folderId } = useParams<{ folderId: string }>();
  const activeFolderId = mode === 'folder' ? folderId ?? null : null;

  const {
    folders,
    notebooks,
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
      ) : mode === 'templates' ? (
        <TemplatesView searchQuery={searchQuery} />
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
