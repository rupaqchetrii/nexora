import { Copy, FilePlus, GripVertical, Palette, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { EditorMode, Page } from '../../types/workspace';

interface PageThumbnailStripProps {
  pages: Page[];
  activePageId: string | null;
  defaultMode: EditorMode;
  onSelectPage: (pageId: string) => void;
  onAddPage: (pageType: EditorMode) => void;
  onDuplicatePage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
  onReorderPage: (pageId: string, newPageNumber: number) => void;
}

export function PageThumbnailStrip({
  pages,
  activePageId,
  defaultMode,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onReorderPage,
}: PageThumbnailStripProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  return (
    <aside
      aria-label="Page thumbnails"
      className="w-40 shrink-0 border-r border-border bg-surface/70 flex flex-col p-2.5 gap-2.5 select-none"
    >
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          onClick={() => onAddPage('document')}
          title="Add document page"
          className="flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-control border border-border bg-bg text-[11px] font-medium text-text-primary hover:border-accent/60 transition-colors"
        >
          <FilePlus className="h-3 w-3 text-accent" aria-hidden="true" />
          + Doc
        </button>
        <button
          type="button"
          onClick={() => onAddPage('canvas')}
          title="Add creative canvas page"
          className="flex-1 inline-flex items-center justify-center gap-1 h-7 rounded-control border border-border bg-bg text-[11px] font-medium text-text-primary hover:border-accent/60 transition-colors"
        >
          <Palette className="h-3 w-3 text-accent" aria-hidden="true" />
          + Canvas
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5">
        {pages.map((page, idx) => {
          const isActive = page.id === activePageId;
          const pageType = page.page_type ?? defaultMode;
          const isDragOver = dragOverId === page.id && draggedId !== page.id;

          return (
            <div
              key={page.id}
              draggable
              onDragStart={() => setDraggedId(page.id)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(page.id);
              }}
              onDragLeave={() => setDragOverId(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverId(null);
                if (draggedId && draggedId !== page.id) {
                  onReorderPage(draggedId, idx + 1);
                }
                setDraggedId(null);
              }}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              className={`group relative rounded-panel border p-1.5 transition-all cursor-pointer ${
                isActive
                  ? 'border-accent ring-2 ring-accent/25 bg-accent/5'
                  : 'border-border bg-surface hover:border-accent/40'
              } ${isDragOver ? 'border-t-2 border-t-accent' : ''}`}
              onClick={() => onSelectPage(page.id)}
            >
              {/* Miniature Page Preview */}
              <div className="h-24 w-full rounded-control bg-bg/70 border border-border/60 p-2 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-text-secondary">
                    <GripVertical className="h-2.5 w-2.5 opacity-50" aria-hidden="true" />
                    {idx + 1}
                  </span>
                  <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface text-accent font-medium">
                    {pageType === 'canvas' ? 'Canvas' : 'Doc'}
                  </span>
                </div>
                <div className="space-y-1 opacity-40">
                  <div className="h-1.5 w-3/4 rounded bg-text-secondary/40" />
                  <div className="h-1.5 w-full rounded bg-text-secondary/30" />
                  <div className="h-1.5 w-2/3 rounded bg-text-secondary/30" />
                </div>
              </div>

              {/* Hover Quick Actions */}
              <div className="mt-1 flex items-center justify-between px-1">
                <span className="text-[11px] font-medium text-text-secondary">
                  Page {idx + 1}
                </span>
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicatePage(page.id);
                    }}
                    aria-label={`Duplicate page ${idx + 1}`}
                    title="Duplicate"
                    className="p-1 rounded hover:bg-bg text-text-secondary hover:text-text-primary"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePage(page.id);
                      }}
                      aria-label={`Delete page ${idx + 1}`}
                      title="Delete"
                      className="p-1 rounded hover:bg-bg text-text-secondary hover:text-danger"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
