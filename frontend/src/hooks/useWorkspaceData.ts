import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { workspaceService } from '../services/workspaceService';
import type { EditorMode } from '../types/workspace';

export function useWorkspaceData() {
  const { session } = useAuth();
  const token = session?.access_token;
  const queryClient = useQueryClient();

  const foldersQuery = useQuery({
    queryKey: ['folders', token ?? 'local'],
    queryFn: () => workspaceService.listFolders(token),
  });

  const notebooksQuery = useQuery({
    queryKey: ['notebooks', token ?? 'local'],
    queryFn: () => workspaceService.listNotebooks(token),
  });

  const trashedQuery = useQuery({
    queryKey: ['trashed-notebooks', token ?? 'local'],
    queryFn: () => workspaceService.listTrashedNotebooks(token),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['folders'] });
    queryClient.invalidateQueries({ queryKey: ['notebooks'] });
    queryClient.invalidateQueries({ queryKey: ['trashed-notebooks'] });
  };

  const createFolder = useMutation({
    mutationFn: (input: { name: string; parentId?: string | null; colour?: string }) =>
      workspaceService.createFolder(input, token),
    onSuccess: (folder) => {
      invalidate();
      toast.success(`Folder "${folder.name}" created.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateFolder = useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      name?: string;
      colour?: string;
      isFavourite?: boolean;
    }) => workspaceService.updateFolder(id, input, token),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  });

  const moveFolder = useMutation({
    mutationFn: ({ id, destinationParentId }: { id: string; destinationParentId: string | null }) =>
      workspaceService.moveFolder(id, destinationParentId, token),
    onSuccess: () => {
      invalidate();
      toast.success('Folder moved.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteFolder = useMutation({
    mutationFn: ({
      id,
      strategy,
    }: {
      id: string;
      strategy: 'trash_all' | 'move_contents_to_parent';
    }) => workspaceService.deleteFolder(id, strategy, token),
    onSuccess: () => {
      invalidate();
      toast.success('Folder removed.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const createNotebook = useMutation({
    mutationFn: (input: {
      title: string;
      description?: string;
      folderId?: string | null;
      editorMode?: EditorMode;
      coverPath?: string | null;
    }) => workspaceService.createNotebook(input, token),
    onSuccess: (nb) => {
      invalidate();
      toast.success(`Notebook "${nb.title}" created.`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateNotebook = useMutation({
    mutationFn: ({
      id,
      ...input
    }: {
      id: string;
      title?: string;
      description?: string;
      isFavourite?: boolean;
      editorMode?: EditorMode;
    }) => workspaceService.updateNotebook(id, input, token),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  });

  const moveNotebook = useMutation({
    mutationFn: ({ id, destinationFolderId }: { id: string; destinationFolderId: string | null }) =>
      workspaceService.moveNotebook(id, destinationFolderId, token),
    onSuccess: () => {
      invalidate();
      toast.success('Notebook moved.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const duplicateNotebook = useMutation({
    mutationFn: (id: string) => workspaceService.duplicateNotebook(id, token),
    onSuccess: (copy) => {
      invalidate();
      toast.success(`Created "${copy.title}".`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteNotebook = useMutation({
    mutationFn: (id: string) => workspaceService.deleteNotebook(id, token),
    onSuccess: () => {
      invalidate();
      toast.success('Notebook moved to trash.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const restoreNotebook = useMutation({
    mutationFn: (id: string) => workspaceService.restoreNotebook(id, token),
    onSuccess: () => {
      invalidate();
      toast.success('Notebook restored.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const permanentlyDeleteNotebook = useMutation({
    mutationFn: (id: string) => workspaceService.permanentlyDeleteNotebook(id, token),
    onSuccess: () => {
      invalidate();
      toast.success('Notebook permanently deleted.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    folders: foldersQuery.data ?? [],
    notebooks: notebooksQuery.data ?? [],
    trashedNotebooks: trashedQuery.data ?? [],
    isLoading: foldersQuery.isLoading || notebooksQuery.isLoading,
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
  };
}
