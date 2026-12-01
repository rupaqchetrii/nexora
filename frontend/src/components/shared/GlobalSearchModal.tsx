import { BookOpen, Folder as FolderIcon, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { workspaceService } from '../../services/workspaceService';
import type { Folder, Notebook } from '../../types/workspace';

export function GlobalSearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ notebooks: Notebook[]; folders: Folder[] }>({
    notebooks: [],
    folders: [],
  });

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      workspaceService
        .globalSearch(query, session?.access_token)
        .then(setResults)
        .catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [open, query, session?.access_token]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 backdrop-blur-sm pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-panel border border-border bg-elevated shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-text-secondary" aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notebooks and folders..."
            className="flex-1 bg-transparent text-sm text-text-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {!query.trim() ? (
            <p className="py-8 text-center text-xs text-text-secondary">
              Type to search across all your notebooks and nested folders.
            </p>
          ) : results.notebooks.length === 0 && results.folders.length === 0 ? (
            <p className="py-8 text-center text-xs text-text-secondary">
              No matches found for "{query}".
            </p>
          ) : (
            <>
              {results.notebooks.length > 0 && (
                <div className="space-y-1">
                  <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
                    Notebooks
                  </span>
                  {results.notebooks.map((nb) => (
                    <button
                      key={nb.id}
                      type="button"
                      onClick={() => {
                        navigate(`/workspace/notebook/${nb.id}`);
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-sm hover:bg-bg transition-colors"
                    >
                      <BookOpen className="h-4 w-4 text-accent shrink-0" />
                      <span className="truncate font-medium text-text-primary">{nb.title}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.folders.length > 0 && (
                <div className="space-y-1">
                  <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-text-secondary">
                    Folders
                  </span>
                  {results.folders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => {
                        navigate(`/workspace/folders/${folder.id}`);
                        onClose();
                      }}
                      className="w-full flex items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-sm hover:bg-bg transition-colors"
                    >
                      <FolderIcon
                        className="h-4 w-4 shrink-0"
                        style={{ color: folder.colour }}
                      />
                      <span className="truncate font-medium text-text-primary">{folder.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
