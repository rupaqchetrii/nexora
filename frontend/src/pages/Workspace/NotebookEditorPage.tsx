import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BookmarkPlus,
  BookOpen,
  BookTemplate,
  Check,
  ChevronRight,
  CloudOff,
  Download,
  History,
  Home,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  RefreshCw,
  Search,
  Settings,
  Share2,
  Star,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CreativeCanvas,
  type CreativeCanvasHandle,
} from '../../components/canvas/CreativeCanvas';
import {
  NotebookEditor,
  type PageBackground,
} from '../../components/editor/NotebookEditor';
import { FolderTree } from '../../components/folders/FolderTree';
import { ExportModal } from '../../components/shared/ExportModal';
import { GlobalSearchModal } from '../../components/shared/GlobalSearchModal';
import { SettingsModal } from '../../components/shared/SettingsModal';
import { ShareModal } from '../../components/shared/ShareModal';
import { VersionHistoryModal } from '../../components/shared/VersionHistoryModal';
import {
  CreativeAssetStudio,
  type StudioAssetTab,
} from '../../components/studio/CreativeAssetStudio';
import {
  FloatingGlassToolbar,
  type StudioCanvasTool,
} from '../../components/studio/FloatingGlassToolbar';
import { PageThumbnailStrip } from '../../components/studio/PageThumbnailStrip';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useNotebookPages } from '../../hooks/useNotebookPages';
import { useWorkspaceData } from '../../hooks/useWorkspaceData';
import { buildFolderTree, workspaceService } from '../../services/workspaceService';
import type { Asset, CanvasElement, EditorMode, NoteTemplate } from '../../types/workspace';

export function NotebookEditorPage() {
  const { notebookId } = useParams<{ notebookId: string }>();
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const { showAnimations } = useTheme();
  const { notebooks, folders, updateNotebook } = useWorkspaceData();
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
    movePage,
  } = useNotebookPages(notebookId);

  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [showWorkspaceRail, setShowWorkspaceRail] = useState(true);
  const [showPageStrip, setShowPageStrip] = useState(true);
  const [showAssetStudio, setShowAssetStudio] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'pages' | 'studio'>('none');
  const [studioTab, setStudioTab] = useState<StudioAssetTab>('stickers');

  const [exportOpen, setExportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [templates, setTemplates] = useState<NoteTemplate[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  // Canvas toolbar state
  const canvasRef = useRef<CreativeCanvasHandle | null>(null);
  const [canvasTool, setCanvasTool] = useState<StudioCanvasTool>('select');
  const [selectedElement, setSelectedElement] = useState<CanvasElement | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [zoom, setZoom] = useState(1);

  const notebook = notebooks.find((n) => n.id === notebookId) ?? null;
  const parentFolder = notebook?.folder_id
    ? folders.find((f) => f.id === notebook.folder_id) ?? null
    : null;
  const folderTree = buildFolderTree(folders);

  useEffect(() => {
    workspaceService.listTemplates(session?.access_token).then(setTemplates).catch(() => {});
    workspaceService.listAssets(session?.access_token).then(setAssets).catch(() => {});
  }, [session?.access_token]);

  useEffect(() => {
    if (pages.length > 0 && (!activePageId || !pages.some((p) => p.id === activePageId))) {
      setActivePageId(pages[0].id);
    }
  }, [pages, activePageId]);

  const activeIndex = pages.findIndex((p) => p.id === activePageId);
  const activePage = activeIndex >= 0 ? pages[activeIndex] : pages[0] ?? null;
  const activePageType: EditorMode =
    activePage?.page_type ?? notebook?.editor_mode ?? 'document';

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

  const handleDuplicatePage = async (pageId: string) => {
    const copy = await duplicatePage.mutateAsync(pageId);
    setActivePageId(copy.id);
  };

  const handleDeletePage = async (pageId: string) => {
    if (pages.length <= 1) return;
    await deletePage.mutateAsync(pageId);
  };

  const handleUploadImage = async (file: File): Promise<string> => {
    const asset = await workspaceService.uploadImageAsset(file, session?.access_token);
    setAssets((prev) => [asset, ...prev]);
    return asset.storage_path;
  };

  const handleDeleteAsset = async (assetId: string) => {
    await workspaceService.deleteAsset(assetId, session?.access_token);
    setAssets((prev) => prev.filter((a) => a.id !== assetId));
    toast.success('Asset removed.');
  };

  const handleSaveAsTemplate = async () => {
    if (!activePage) return;
    const defaultName = `${notebook?.title ?? 'Page'} Template`;
    const name = window.prompt('Save current page as a reusable template:', defaultName);
    if (!name || !name.trim()) return;
    try {
      const created = await workspaceService.createTemplate(
        {
          name: name.trim(),
          category: 'Personal',
          description: `Saved from ${notebook?.title ?? 'notebook'}`,
          pageType: activePageType,
          contentJson: activePage.content,
          settingsJson: activePage.settings ?? {},
        },
        session?.access_token,
      );
      setTemplates((prev) => [created, ...prev]);
      toast.success(`Saved template "${name.trim()}".`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to save template.');
    }
  };

  const handleApplyTemplate = async (tpl: NoteTemplate) => {
    if (!activePage) return;
    if (
      !window.confirm(
        `Apply "${tpl.name}" to Page ${activeIndex + 1}? This will replace the current page content.`,
      )
    ) {
      return;
    }
    await executeSave({
      pageId: activePage.id,
      content: tpl.content_json,
      settings: tpl.settings_json,
    });
    toast.success(`Applied "${tpl.name}".`);
  };

  const ensureCanvasThen = (fn: () => void) => {
    if (activePageType !== 'canvas') {
      toast.info('Switch to or add a Canvas page (+ Canvas) to insert visual objects.');
      return;
    }
    fn();
  };

  const motionDuration = showAnimations ? 0.2 : 0;

  return (
    <div className="h-screen bg-bg text-text-primary flex flex-col overflow-hidden">
      <a
        href="#studio-main-canvas"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 rounded-control bg-accent px-3 py-1.5 text-xs font-medium text-white"
      >
        Skip to editor
      </a>
      {/* Top Studio Navigation Bar */}
      {!focusMode && (
        <header className="h-14 border-b border-border bg-surface/90 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-3 shrink-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowWorkspaceRail((v) => !v)}
              aria-label="Toggle workspace sidebar"
              title="Toggle workspace sidebar"
              className="hidden lg:inline-flex p-1.5 rounded-control text-text-secondary hover:bg-bg hover:text-text-primary"
            >
              <PanelLeft className="h-4 w-4" />
            </button>

            <Link
              to={parentFolder ? `/workspace/folders/${parentFolder.id}` : '/workspace/library'}
              className="inline-flex items-center gap-1 text-xs sm:text-sm text-text-secondary hover:text-text-primary transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{parentFolder ? parentFolder.name : 'Library'}</span>
            </Link>

            <ChevronRight className="h-3.5 w-3.5 text-text-secondary/50 shrink-0" aria-hidden="true" />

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
              className="bg-transparent font-heading text-sm font-semibold text-text-primary focus:outline-none focus:ring-1 focus:ring-accent rounded-control px-1.5 py-0.5 truncate max-w-[180px] sm:max-w-[240px]"
            />

            {/* Autosave Status Pill */}
            <div className="hidden md:flex items-center text-xs ml-2" data-testid="top-save-status">
              {saveStatus === 'saving' && (
                <span className="inline-flex items-center gap-1 text-text-secondary">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving…
                </span>
              )}
              {saveStatus === 'saved' && (
                <span className="inline-flex items-center gap-1 text-success">
                  <Check className="h-3 w-3" />
                  Saved just now
                </span>
              )}
              {saveStatus === 'offline' && (
                <span className="inline-flex items-center gap-1 text-danger">
                  <CloudOff className="h-3 w-3" />
                  Offline
                </span>
              )}
              {saveStatus === 'error' && (
                <button
                  type="button"
                  onClick={retrySave}
                  className="inline-flex items-center gap-1 text-danger hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activePageType === 'canvas' && (
              <div className="hidden sm:flex items-center gap-0.5 border border-border rounded-control px-1 py-0.5 bg-bg">
                <button
                  type="button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
                  className="p-1 text-text-secondary hover:text-text-primary"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] px-1 text-text-secondary">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(1))))}
                  className="p-1 text-text-secondary hover:text-text-primary"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              title="Search workspace (Ctrl+K)"
              aria-label="Search workspace"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-control border border-border bg-bg text-xs text-text-secondary hover:text-text-primary"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="text-[10px] opacity-70">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              title="Version history"
              aria-label="Version history"
              className="hidden sm:inline-flex items-center gap-1 h-8 px-2.5 rounded-control border border-border bg-bg text-xs text-text-secondary hover:text-text-primary"
            >
              <History className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">History</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAsTemplate}
              title="Save page as template"
              aria-label="Save page as template"
              className="hidden xl:inline-flex items-center gap-1 h-8 px-2.5 rounded-control border border-border bg-bg text-xs text-text-secondary hover:text-text-primary"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Save template
            </button>

            <Button size="sm" onClick={() => setExportOpen(true)}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export</span>
            </Button>

            <Button size="sm" variant="secondary" onClick={() => setShareOpen(true)} className="hidden sm:inline-flex">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              Share
            </Button>

            <button
              type="button"
              onClick={() => setFocusMode(true)}
              title="Focus mode"
              aria-label="Focus mode"
              className="p-1.5 rounded-control border border-border bg-bg text-text-secondary hover:text-text-primary"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              aria-label="Settings"
              className="p-1.5 rounded-control border border-border bg-bg text-text-secondary hover:text-text-primary"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setShowAssetStudio((v) => !v)}
              title="Toggle Creative Asset Studio"
              aria-label="Toggle Creative Asset Studio"
              className="hidden md:inline-flex p-1.5 rounded-control border border-border bg-bg text-text-secondary hover:text-text-primary"
            >
              <PanelRight className="h-4 w-4" />
            </button>
          </div>
        </header>
      )}

      {/* Focus mode exit pill */}
      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed top-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 backdrop-blur-md px-3 py-1.5 text-xs font-medium text-text-primary shadow-md hover:border-accent"
        >
          <Minimize2 className="h-3.5 w-3.5" />
          Exit Focus
        </button>
      )}

      {/* 5-Region Studio Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Region A: Left Workspace Sidebar */}
        <AnimatePresence initial={false}>
          {!focusMode && showWorkspaceRail && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 224, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: motionDuration }}
              className="hidden lg:flex w-56 shrink-0 border-r border-border bg-surface flex-col overflow-hidden"
            >
              <div className="p-3 border-b border-border">
                <BrandLogo to="/workspace" />
              </div>
              <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
                <nav className="space-y-0.5 text-xs font-medium">
                  <Link
                    to="/workspace"
                    className="flex items-center gap-2 px-2.5 py-2 rounded-control text-text-secondary hover:bg-bg hover:text-text-primary"
                  >
                    <Home className="h-3.5 w-3.5" />
                    Home
                  </Link>
                  <Link
                    to="/workspace/library"
                    className="flex items-center gap-2 px-2.5 py-2 rounded-control text-text-secondary hover:bg-bg hover:text-text-primary"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    My Notebooks
                  </Link>
                  <Link
                    to="/workspace/templates"
                    className="flex items-center gap-2 px-2.5 py-2 rounded-control text-text-secondary hover:bg-bg hover:text-text-primary"
                  >
                    <BookTemplate className="h-3.5 w-3.5" />
                    Templates
                  </Link>
                  <Link
                    to="/workspace/favourites"
                    className="flex items-center gap-2 px-2.5 py-2 rounded-control text-text-secondary hover:bg-bg hover:text-text-primary"
                  >
                    <Star className="h-3.5 w-3.5" />
                    Favourites
                  </Link>
                  <Link
                    to="/workspace/trash"
                    className="flex items-center gap-2 px-2.5 py-2 rounded-control text-text-secondary hover:bg-bg hover:text-text-primary"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Trash
                  </Link>
                </nav>

                <div className="space-y-1">
                  <span className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
                    Workspace Folders
                  </span>
                  <FolderTree
                    nodes={folderTree}
                    activeFolderId={notebook?.folder_id ?? null}
                    onCreateSubfolder={() => {}}
                  />
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Region B: Page Thumbnail Strip */}
        {!focusMode && showPageStrip && (
          <div className="hidden sm:flex">
            <PageThumbnailStrip
              pages={pages}
              activePageId={activePage?.id ?? null}
              defaultMode={notebook?.editor_mode ?? 'document'}
              onSelectPage={setActivePageId}
              onAddPage={handleAddPage}
              onDuplicatePage={handleDuplicatePage}
              onDeletePage={handleDeletePage}
              onReorderPage={(pageId, newPageNumber) =>
                movePage.mutate({ pageId, newPageNumber })
              }
            />
          </div>
        )}

        {/* Region C & D: Central Canvas + Floating Glass Capsule Toolbar */}
        <main
          id="studio-main-canvas"
          className="flex-1 min-w-0 flex flex-col bg-bg/60 p-3 sm:p-5 overflow-hidden"
        >
          {!focusMode && (
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPageStrip((v) => !v)}
                className="hidden sm:inline-flex text-[11px] text-text-secondary hover:text-text-primary px-2 py-1 rounded-control border border-border bg-surface"
              >
                {showPageStrip ? 'Hide pages' : 'Show pages'}
              </button>

              {activePageType === 'canvas' && (
                <motion.div
                  initial={{ y: -8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: motionDuration }}
                  className="mx-auto"
                >
                  <FloatingGlassToolbar
                    tool={canvasTool}
                    selectedElement={selectedElement}
                    canUndo={canUndo}
                    canRedo={canRedo}
                    onSelectTool={(t) => canvasRef.current?.setTool(t)}
                    onAddText={() => canvasRef.current?.addTextBox()}
                    onAddStickyNote={() => canvasRef.current?.addStickyNote()}
                    onOpenStickers={() => {
                      setShowAssetStudio(true);
                      setStudioTab('stickers');
                    }}
                    onOpenShapes={() => {
                      setShowAssetStudio(true);
                      setStudioTab('shapes');
                    }}
                    onUploadImage={() => canvasRef.current?.triggerUpload()}
                    onUndo={() => canvasRef.current?.undo()}
                    onRedo={() => canvasRef.current?.redo()}
                    onUpdateSelected={(patch) => canvasRef.current?.updateSelected(patch)}
                    onBringForward={() => canvasRef.current?.bringForward()}
                    onSendBackward={() => canvasRef.current?.sendBackward()}
                    onDuplicateSelected={() => canvasRef.current?.duplicateSelected()}
                    onDeleteSelected={() => canvasRef.current?.deleteSelected()}
                  />
                </motion.div>
              )}

              <div className="w-16 hidden sm:block" />
            </div>
          )}

          {isLoading || !activePage ? (
            <div className="flex-1 flex items-center justify-center text-sm text-text-secondary">
              Loading notebook pages...
            </div>
          ) : (
            <motion.div
              key={activePage.id}
              initial={showAnimations ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: motionDuration }}
              className="mx-auto w-full max-w-4xl flex-1 flex flex-col min-h-0 shadow-sm rounded-panel"
            >
              {activePageType === 'canvas' ? (
                <CreativeCanvas
                  ref={canvasRef}
                  key={activePage.id}
                  pageId={activePage.id}
                  initialContent={activePage.content}
                  background={pageBackground}
                  saveStatus={saveStatus}
                  zoom={zoom}
                  hideBuiltInToolbar={true}
                  onRetrySave={retrySave}
                  onUploadImage={handleUploadImage}
                  onSelectionChange={setSelectedElement}
                  onToolChange={setCanvasTool}
                  onHistoryChange={(u, r) => {
                    setCanUndo(u);
                    setCanRedo(r);
                  }}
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
            </motion.div>
          )}
        </main>

        {/* Region E: Right-Side Creative Asset Studio */}
        <AnimatePresence initial={false}>
          {!focusMode && showAssetStudio && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 288, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: motionDuration }}
              className="hidden md:flex shrink-0 overflow-hidden"
            >
              <CreativeAssetStudio
                activeTab={studioTab}
                onTabChange={setStudioTab}
                background={pageBackground}
                onBackgroundChange={handleBackgroundChange}
                templates={templates}
                assets={assets}
                onInsertSticker={(emoji, label) =>
                  ensureCanvasThen(() => canvasRef.current?.addSticker(emoji, label))
                }
                onInsertStickyNote={(bg, colour) =>
                  ensureCanvasThen(() => canvasRef.current?.addStickyNote(bg, colour))
                }
                onInsertShape={(shapeKind) =>
                  ensureCanvasThen(() => canvasRef.current?.addShape(shapeKind))
                }
                onApplyTemplate={handleApplyTemplate}
                onUploadFile={async (file) => {
                  const url = await handleUploadImage(file);
                  if (activePageType === 'canvas') {
                    canvasRef.current?.addImageUrl(url);
                  } else {
                    toast.success('Image uploaded to your asset library.');
                  }
                }}
                onInsertAssetImage={(asset) =>
                  ensureCanvasThen(() =>
                    canvasRef.current?.addImageUrl(asset.storage_path, asset.id),
                  )
                }
                onDeleteAsset={handleDeleteAsset}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {notebook && (
        <>
          <ExportModal
            open={exportOpen}
            notebook={notebook}
            pages={pages}
            currentPage={activePage}
            onClose={() => setExportOpen(false)}
          />
          <ShareModal
            open={shareOpen}
            notebook={notebook}
            onClose={() => setShareOpen(false)}
          />
        </>
      )}

      <VersionHistoryModal
        open={historyOpen}
        page={activePage}
        onRestored={() => {
          queryClient.invalidateQueries({ queryKey: ['notebook-pages', notebookId] });
        }}
        onClose={() => setHistoryOpen(false)}
      />

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Mobile / Tablet Compact Bottom Bar */}
      {!focusMode && (
        <div className="md:hidden border-t border-border bg-surface px-4 py-2 flex items-center justify-around text-xs shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawer((d) => (d === 'pages' ? 'none' : 'pages'))}
            className={`px-3 py-1.5 rounded-control font-medium ${
              mobileDrawer === 'pages' ? 'bg-accent/15 text-accent' : 'text-text-secondary'
            }`}
          >
            Pages ({pages.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawer((d) => (d === 'studio' ? 'none' : 'studio'))}
            className={`px-3 py-1.5 rounded-control font-medium ${
              mobileDrawer === 'studio' ? 'bg-accent/15 text-accent' : 'text-text-secondary'
            }`}
          >
            Studio Assets
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="px-3 py-1.5 rounded-control font-medium text-text-secondary"
          >
            Export
          </button>
        </div>
      )}

      {/* Mobile Drawer Overlay */}
      {mobileDrawer !== 'none' && (
        <div
          className="fixed inset-0 z-40 bg-black/45 md:hidden flex justify-end"
          onClick={() => setMobileDrawer('none')}
        >
          <div
            className="h-full bg-surface border-l border-border flex"
            onClick={(e) => e.stopPropagation()}
          >
            {mobileDrawer === 'pages' ? (
              <PageThumbnailStrip
                pages={pages}
                activePageId={activePage?.id ?? null}
                defaultMode={notebook?.editor_mode ?? 'document'}
                onSelectPage={(id) => {
                  setActivePageId(id);
                  setMobileDrawer('none');
                }}
                onAddPage={handleAddPage}
                onDuplicatePage={handleDuplicatePage}
                onDeletePage={handleDeletePage}
                onReorderPage={(pageId, newPageNumber) =>
                  movePage.mutate({ pageId, newPageNumber })
                }
              />
            ) : (
              <CreativeAssetStudio
                activeTab={studioTab}
                onTabChange={setStudioTab}
                background={pageBackground}
                onBackgroundChange={handleBackgroundChange}
                templates={templates}
                assets={assets}
                onInsertSticker={(emoji, label) => {
                  ensureCanvasThen(() => canvasRef.current?.addSticker(emoji, label));
                  setMobileDrawer('none');
                }}
                onInsertStickyNote={(bg, colour) => {
                  ensureCanvasThen(() => canvasRef.current?.addStickyNote(bg, colour));
                  setMobileDrawer('none');
                }}
                onInsertShape={(shapeKind) => {
                  ensureCanvasThen(() => canvasRef.current?.addShape(shapeKind));
                  setMobileDrawer('none');
                }}
                onApplyTemplate={(tpl) => {
                  void handleApplyTemplate(tpl);
                  setMobileDrawer('none');
                }}
                onUploadFile={async (file) => {
                  const url = await handleUploadImage(file);
                  if (activePageType === 'canvas') {
                    canvasRef.current?.addImageUrl(url);
                  }
                  setMobileDrawer('none');
                }}
                onInsertAssetImage={(asset) => {
                  ensureCanvasThen(() =>
                    canvasRef.current?.addImageUrl(asset.storage_path, asset.id),
                  );
                  setMobileDrawer('none');
                }}
                onDeleteAsset={handleDeleteAsset}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
