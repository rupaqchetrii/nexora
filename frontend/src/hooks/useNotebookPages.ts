import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { workspaceService } from '../services/workspaceService';
import type { EditorMode, Page } from '../types/workspace';

export type SaveStatus = 'saved' | 'saving' | 'offline' | 'error';

interface PendingSave {
  pageId: string;
  content?: Record<string, any>;
  settings?: Record<string, any>;
}

export function useNotebookPages(notebookId: string | undefined) {
  const { session } = useAuth();
  const token = session?.access_token;
  const queryClient = useQueryClient();

  const [saveStatus, setSaveStatus] = useState<SaveStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'saved',
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPendingRef = useRef<PendingSave | null>(null);

  useEffect(() => {
    const handleOnline = () => {
      setSaveStatus((prev) => (prev === 'offline' ? 'saved' : prev));
    };
    const handleOffline = () => {
      setSaveStatus('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const pagesQuery = useQuery({
    queryKey: ['notebook-pages', notebookId, token ?? 'local'],
    queryFn: () => workspaceService.listPages(notebookId!, token),
    enabled: Boolean(notebookId),
  });

  const invalidatePages = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['notebook-pages', notebookId] });
  }, [queryClient, notebookId]);

  const executeSave = useCallback(
    async (payload: PendingSave) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        lastPendingRef.current = payload;
        setSaveStatus('offline');
        return;
      }

      setSaveStatus('saving');
      try {
        const updated = await workspaceService.updatePage(
          payload.pageId,
          { content: payload.content, settings: payload.settings },
          token,
        );
        queryClient.setQueryData<Page[]>(
          ['notebook-pages', notebookId, token ?? 'local'],
          (old) => (old ? old.map((p) => (p.id === updated.id ? updated : p)) : old),
        );
        lastPendingRef.current = null;
        setSaveStatus('saved');
      } catch {
        lastPendingRef.current = payload;
        setSaveStatus('error');
      }
    },
    [notebookId, queryClient, token],
  );

  const scheduleAutosave = useCallback(
    (payload: PendingSave) => {
      lastPendingRef.current = payload;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSaveStatus('offline');
        return;
      }
      setSaveStatus('saving');
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void executeSave(payload);
      }, 600);
    },
    [executeSave],
  );

  const retrySave = useCallback(() => {
    if (lastPendingRef.current) {
      void executeSave(lastPendingRef.current);
    }
  }, [executeSave]);

  const createPage = useMutation({
    mutationFn: (input?: { pageType?: EditorMode; settings?: Record<string, any> }) =>
      workspaceService.createPage(notebookId!, input, token),
    onSuccess: () => {
      invalidatePages();
      toast.success('Page added.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const duplicatePage = useMutation({
    mutationFn: (pageId: string) => workspaceService.duplicatePage(pageId, token),
    onSuccess: () => {
      invalidatePages();
      toast.success('Page duplicated.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deletePage = useMutation({
    mutationFn: (pageId: string) => workspaceService.deletePage(pageId, token),
    onSuccess: () => {
      invalidatePages();
      toast.success('Page deleted.');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const movePage = useMutation({
    mutationFn: ({ pageId, newPageNumber }: { pageId: string; newPageNumber: number }) =>
      workspaceService.movePage(pageId, newPageNumber, token),
    onSuccess: () => {
      invalidatePages();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return {
    pages: pagesQuery.data ?? [],
    isLoading: pagesQuery.isLoading,
    saveStatus,
    scheduleAutosave,
    executeSave,
    retrySave,
    createPage,
    duplicatePage,
    deletePage,
    movePage,
  };
}
