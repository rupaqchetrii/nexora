import { Download, FileText, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Notebook, Page } from '../../types/workspace';
import {
  buildMarkdownExport,
  runNotebookExport,
  type ExportFormat,
  type ExportOptions,
} from '../../utils/exportUtils';
import { Button } from '../ui/Button';

interface ExportModalProps {
  open: boolean;
  notebook: Notebook;
  pages: Page[];
  currentPage: Page | null;
  onClose: () => void;
}

const FORMATS: { value: ExportFormat; label: string; hint: string }[] = [
  { value: 'pdf', label: 'PDF (Print-ready)', hint: 'Uses print layout with chosen page size.' },
  { value: 'markdown', label: 'Markdown (.md)', hint: 'Portable headings, lists, code, and math.' },
  { value: 'html', label: 'HTML (.html)', hint: 'Formatted standalone web document.' },
  { value: 'txt', label: 'Plain Text (.txt)', hint: 'Clean unformatted text fallback.' },
  { value: 'json', label: 'JSON Backup (.json)', hint: 'Full structured notebook + pages backup.' },
];

export function ExportModal({
  open,
  notebook,
  pages,
  currentPage,
  onClose,
}: ExportModalProps) {
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [options, setOptions] = useState<ExportOptions>({
    format: 'pdf',
    pageSize: 'A4',
    orientation: 'portrait',
    includeBackground: true,
    includePageNumbers: true,
    cleanAssignmentMode: false,
  });

  if (!open) return null;

  const targetPages = scope === 'current' && currentPage ? [currentPage] : pages;
  const hasCanvasPages = targetPages.some(
    (p) => (p.page_type ?? notebook.editor_mode) === 'canvas',
  );

  const previewText =
    options.format === 'json'
      ? JSON.stringify({ schemaVersion: 1, notebook: notebook.title, pageCount: targetPages.length }, null, 2)
      : buildMarkdownExport(notebook, targetPages).slice(0, 420);

  const handleExport = () => {
    try {
      runNotebookExport(notebook, targetPages, options);
      toast.success(`Exported "${notebook.title}" as ${options.format.toUpperCase()}.`);
      onClose();
    } catch (err: any) {
      toast.error(err?.message ?? 'Export failed.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export notebook"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-lg rounded-panel border border-border bg-elevated p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-text-primary">
              Export Notebook
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="p-1 rounded-control text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Format
            </label>
            <select
              aria-label="Export format"
              value={options.format}
              onChange={(e) =>
                setOptions((o) => ({ ...o, format: e.target.value as ExportFormat }))
              }
              className="w-full h-9 rounded-control border border-border bg-bg px-2.5 text-sm text-text-primary"
            >
              {FORMATS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Pages
            </label>
            <select
              aria-label="Export scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as 'all' | 'current')}
              className="w-full h-9 rounded-control border border-border bg-bg px-2.5 text-sm text-text-primary"
            >
              <option value="all">Entire notebook ({pages.length} pages)</option>
              {currentPage && <option value="current">Current page only</option>}
            </select>
          </div>

          {(options.format === 'pdf' || options.format === 'html') && (
            <>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Page size
                </label>
                <select
                  aria-label="Page size"
                  value={options.pageSize}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      pageSize: e.target.value as 'A4' | 'A5' | 'Letter',
                    }))
                  }
                  className="w-full h-9 rounded-control border border-border bg-bg px-2.5 text-sm text-text-primary"
                >
                  <option value="A4">A4</option>
                  <option value="A5">A5</option>
                  <option value="Letter">Letter</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Orientation
                </label>
                <select
                  aria-label="Orientation"
                  value={options.orientation}
                  onChange={(e) =>
                    setOptions((o) => ({
                      ...o,
                      orientation: e.target.value as 'portrait' | 'landscape',
                    }))
                  }
                  className="w-full h-9 rounded-control border border-border bg-bg px-2.5 text-sm text-text-primary"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-text-primary">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.includePageNumbers}
              onChange={(e) =>
                setOptions((o) => ({ ...o, includePageNumbers: e.target.checked }))
              }
            />
            Include page numbers
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.cleanAssignmentMode}
              onChange={(e) =>
                setOptions((o) => ({ ...o, cleanAssignmentMode: e.target.checked }))
              }
            />
            Clean assignment layout
          </label>
        </div>

        {hasCanvasPages && (options.format === 'markdown' || options.format === 'txt') && (
          <p className="rounded-control border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
            Canvas drawings and freeform positioning cannot be represented in{' '}
            {options.format.toUpperCase()} and will be exported as a text summary.
          </p>
        )}

        <div>
          <span className="block text-xs font-medium text-text-secondary mb-1">Preview</span>
          <pre className="max-h-32 overflow-y-auto rounded-control border border-border bg-bg p-3 text-xs text-text-secondary whitespace-pre-wrap">
            {previewText}
          </pre>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleExport}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Export {options.format.toUpperCase()}
          </Button>
        </div>
      </div>
    </div>
  );
}
