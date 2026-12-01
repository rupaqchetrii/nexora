import {
  ArrowLeft,
  BookmarkPlus,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FilePlus,
  Moon,
  Palette,
  Sun,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CreativeCanvas } from '../../components/canvas/CreativeCanvas';
import {
  NotebookEditor,
  type PageBackground,
} from '../../components/editor/NotebookEditor';
import { ExportModal } from '../../components/shared/ExportModal';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotebookPages } from '../../hooks/useNotebookPages';
import { useWorkspaceData } from '../../hooks/useWorkspaceData';
import { workspaceService } from '../../services/workspaceService';
import type { EditorMode } from '../../types/workspace';

const BACKGROUNDS: { value: PageBackground; label: string }[] = [
  { value: 'blank', label: 'Blank' },
  { value: 'lined', label: 'Lined' },
  { value: 'grid', label: 'Grid' },
  { value: 'dotted', label: 'Dotted' },
];

export function NotebookEditorPage() {
  const { notebookId } = useParams<{ notebookId: string }>();
  const { session } = useAuth();
  const { notebooks, folders, updateNotebook } = useWorkspaceData();
  const { resolvedTheme, setTheme } = useTheme();
  const {
    pages,
    isLoading,
    saveStatus,
    scheduleAutosave,
    executeSave,
    retrySave,
    createPage,
    duplicatePage,
    deletePage,
  } = useNotebookPages(notebookId);

  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const notebook = notebooks.find((n) => n.id === notebookId) ?? null;
  const parentFolder = notebook?.folder_id
    ? folders.find((f) => f.id === notebook.folder_id) ?? null
    : null;

  useEffect(() => {
    if (pages.length > 0 && (!activePageId || !pages.some((p) => p.id === activePageId))) {
      setActivePageId(pages[0].id);
    }
  }, [pages, activePageId]);

  const activeIndex = pages.findIndex((p) => p.id === activePageId);
  const activePage = activeIndex >= 0 ? pages[activeIndex] : pages[0] ?? null;

  const pageBackground = ((activePage?.settings?.background as PageBackground | undefined) ??
    'blank') as PageBackground;

  const handleBackgroundChange = (bg: PageBackground) => {
    if (!activePage) return;
    void executeSave({
      pageId: activePage.id,
      settings: { ...(activePage.settings ?? {}), background: bg },
    });
  };

  const handleAddPage = async (pageType: EditorMode = 'document') => {
    const created = await createPage.mutateAsync({
      pageType,
      settings: { background: pageType === 'canvas' ? 'dotted' : pageBackground },
    });
    setActivePageId(created.id);
  };

  const handleUploadImage = async (file: File): Promise<string> => {
    const asset = await workspaceService.uploadImageAsset(file, session?.access_token);
    return asset.storage_path;
  };

  const handleSaveAsTemplate = async () => {
    if (!activePage) return;
    const defaultName = `${notebook?.title ?? 'Page'} Template`;
    const name = window.prompt('Save current page as a reusable template:', defaultName);
    if (!name || !name.trim()) return;
    try {
      await workspaceService.createTemplate(
        {
          name: name.trim(),
          category: 'Personal',
          description: `Saved from ${notebook?.title ?? 'notebook'}`,
          pageType: activePage.page_type ?? notebook?.editor_mode ?? 'document',
          contentJson: activePage.content,
          settingsJson: activePage.settings ?? {},
        },
        session?.access_token,
      );
      toast.success(`Saved template "${name.trim()}".`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to save template.');
    }
  };

  const handleDuplicatePage = async (pageId: string) => {
    const copy = await duplicatePage.mutateAsync(pageId);
    setActivePageId(copy.id);
  };

  const handleDeletePage = async (pageId: string) => {
    if (pages.length <= 1) return;
    await deletePage.mutateAsync(pageId);
  };

  return (
    <div className="min-h-screen bg-bg text-text-primary flex flex-col">
      {/* Top Header */}
      {!focusMode && (
        <header className="h-14 border-b border-border bg-surface px-4 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={parentFolder ? `/workspace/folders/${parentFolder.id}` : '/workspace/library'}
              className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{parentFolder ? parentFolder.name : 'Library'}</span>
            </Link>

            <span className="text-border" aria-hidden="true">
              /
            </span>

            <input
              type="text"
              aria-label="Notebook title"
              defaultValue={notebook?.title ?? 'Untitled Notebook'}
              key={notebook?.id ?? 'untitled'}
              onBlur={(e) => {
                const next = e.target.value.trim();
                if (notebook && next && next !== notebook.title) {
                  updateNotebook.mutate({ id: notebook.id, title: next });
                }
              }}
              className="bg-transparent font-heading text-sm sm:text-base font-semibold text-text-primary focus:outline-none focus:ring-1 focus:ring-accent rounded-control px-1.5 py-0.5 truncate max-w-[260px]"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Page Background Selector */}
            <label className="sr-only" htmlFor="page-background-select">
              Page background
            </label>
            <select
              id="page-background-select"
              value={pageBackground}
              onChange={(e) => handleBackgroundChange(e.target.value as PageBackground)}
              className="h-8 rounded-control border border-border bg-bg px-2.5 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
            >
              {BACKGROUNDS.map((bg) => (
                <option key={bg.value} value={bg.value}>
                  {bg.label} paper
                </option>
              ))}
            </select>

            {/* Prev / Next Page */}
            <div className="hidden sm:flex items-center gap-1 border border-border rounded-control px-1 py-0.5 bg-bg">
              <button
                type="button"
                aria-label="Previous page"
                disabled={activeIndex <= 0}
                onClick={() => activeIndex > 0 && setActivePageId(pages[activeIndex - 1].id)}
                className="p-1 text-text-secondary hover:text-text-primary disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-xs px-1.5 text-text-secondary">
                {pages.length > 0 ? `${activeIndex + 1} / ${pages.length}` : '0 / 0'}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={activeIndex < 0 || activeIndex >= pages.length - 1}
                onClick={() =>
                  activeIndex < pages.length - 1 && setActivePageId(pages[activeIndex + 1].id)
                }
                className="p-1 text-text-secondary hover:text-text-primary disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleSaveAsTemplate}
              title="Save page as template"
              aria-label="Save page as template"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-control border border-border bg-bg text-xs text-text-secondary hover:text-text-primary transition-colors"
            >
              <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Save template
            </button>

            <Button size="sm" variant="secondary" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export
            </Button>

            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle theme"
              className="p-2 rounded-control border border-border bg-bg text-text-secondary hover:text-text-primary transition-colors"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Main Editor Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Page Strip Sidebar */}
        {!focusMode && (
          <aside className="hidden md:flex w-56 shrink-0 border-r border-border bg-surface flex-col p-3 gap-3">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                Pages
              </span>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="secondary"
                  title="Add document page"
                  onClick={() => handleAddPage('document')}
                >
                  <FilePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  Doc
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  title="Add creative canvas page"
                  onClick={() => handleAddPage('canvas')}
                >
                  <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                  Canvas
                </Button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5">
              {pages.map((page, idx) => {
                const isActive = page.id === activePage?.id;
                const pageType = page.page_type ?? notebook?.editor_mode ?? 'document';
                return (
                  <div
                    key={page.id}
                    className={`group flex items-center justify-between rounded-control px-2.5 py-2 text-xs transition-colors ${
                      isActive
                        ? 'bg-accent/10 text-accent font-medium'
                        : 'text-text-secondary hover:bg-bg hover:text-text-primary'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActivePageId(page.id)}
                      className="flex-1 text-left truncate flex items-center gap-1.5"
                    >
                      <span>Page {idx + 1}</span>
                      <span className="text-[10px] uppercase opacity-60">
                        {pageType === 'canvas' ? 'canvas' : 'doc'}
                      </span>
                    </button>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleDuplicatePage(page.id)}
                        aria-label={`Duplicate page ${idx + 1}`}
                        title="Duplicate page"
                        className="p-1 hover:text-text-primary"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      {pages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeletePage(page.id)}
                          aria-label={`Delete page ${idx + 1}`}
                          title="Delete page"
                          className="p-1 hover:text-danger"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Editor Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 flex flex-col">
          {isLoading || !activePage ? (
            <div className="flex-1 flex items-center justify-center text-sm text-text-secondary">
              Loading notebook pages...
            </div>
          ) : (
            <div className="mx-auto w-full max-w-4xl flex-1 flex flex-col min-h-0">
              {(activePage.page_type ?? notebook?.editor_mode ?? 'document') === 'canvas' ? (
                <CreativeCanvas
                  key={activePage.id}
                  pageId={activePage.id}
                  initialContent={activePage.content}
                  background={pageBackground}
                  saveStatus={saveStatus}
                  onRetrySave={retrySave}
                  onUploadImage={handleUploadImage}
                  onChange={(doc) =>
                    scheduleAutosave({
                      pageId: activePage.id,
                      content: doc,
                    })
                  }
                />
              ) : (
                <NotebookEditor
                  key={activePage.id}
                  pageId={activePage.id}
                  initialContent={activePage.content}
                  background={pageBackground}
                  saveStatus={saveStatus}
                  focusMode={focusMode}
                  onToggleFocusMode={() => setFocusMode((v) => !v)}
                  onRetrySave={retrySave}
                  onChange={(content) =>
                    scheduleAutosave({
                      pageId: activePage.id,
                      content,
                    })
                  }
                />
              )}
            </div>
          )}
        </main>
      </div>

      {notebook && (
        <ExportModal
          open={exportOpen}
          notebook={notebook}
          pages={pages}
          currentPage={activePage}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}
