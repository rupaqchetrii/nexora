import { ArrowRight, BookOpen, Folder as FolderIcon, FolderPlus, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { Folder, Notebook } from '../../types/workspace';
import { Button } from '../../components/ui/Button';

interface DashboardViewProps {
  folders: Folder[];
  notebooks: Notebook[];
  searchQuery: string;
  onNewFolder: () => void;
  onNewNotebook: () => void;
  onToggleNotebookFavourite: (nb: Notebook) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView({
  folders,
  notebooks,
  searchQuery,
  onNewFolder,
  onNewNotebook,
  onToggleNotebookFavourite,
}: DashboardViewProps) {
  const { user } = useAuth();
  const displayName = user?.user_metadata?.display_name || 'Scholar';

  const filteredNotebooks = searchQuery.trim()
    ? notebooks.filter((n) =>
        n.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
    : notebooks;

  const favouriteFolders = folders.filter((f) => f.is_favourite);
  const pinnedNotebooks = filteredNotebooks.filter((n) => n.is_favourite);
  const recentNotebooks = [...filteredNotebooks]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 6);

  const folderMap = new Map(folders.map((f) => [f.id, f]));

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Greeting & Quick Actions */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-text-primary">
            {getGreeting()}, {displayName}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Pick up where you left off or organise a new subject.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="secondary" onClick={onNewFolder}>
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            New folder
          </Button>
          <Button onClick={onNewNotebook}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New notebook
          </Button>
        </div>
      </section>

      {notebooks.length === 0 && folders.length === 0 ? (
        <section className="rounded-panel border border-border bg-surface p-10 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-panel bg-accent/10 text-accent flex items-center justify-center">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-lg font-semibold text-text-primary">
            Create your first notebook
          </h2>
          <p className="mx-auto max-w-md text-sm text-text-secondary">
            Organise your semesters and subjects with nested folders, or jump straight into a
            fresh notebook.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <Button variant="secondary" onClick={onNewFolder}>
              Create folder
            </Button>
            <Button onClick={onNewNotebook}>Create notebook</Button>
          </div>
        </section>
      ) : (
        <>
          {/* Favourite Folders */}
          {favouriteFolders.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-text-secondary">
                  Favourite folders
                </h2>
                <Link
                  to="/workspace/library"
                  className="text-xs text-accent hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {favouriteFolders.map((folder) => (
                  <Link
                    key={folder.id}
                    to={`/workspace/folders/${folder.id}`}
                    className="flex items-center gap-3 rounded-panel border border-border bg-surface p-4 hover:border-accent/50 transition-colors"
                  >
                    <FolderIcon
                      className="h-5 w-5 shrink-0"
                      style={{ color: folder.colour }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-sm text-text-primary truncate">
                      {folder.name}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Pinned Notebooks */}
          {pinnedNotebooks.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-text-secondary">
                Pinned notebooks
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {pinnedNotebooks.map((nb) => (
                  <NotebookCard
                    key={nb.id}
                    notebook={nb}
                    folderName={nb.folder_id ? folderMap.get(nb.folder_id)?.name : undefined}
                    onToggleFavourite={() => onToggleNotebookFavourite(nb)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Recently Edited */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-text-secondary">
                Recent notebooks
              </h2>
              <Link
                to="/workspace/library"
                className="text-xs text-accent hover:underline inline-flex items-center gap-1"
              >
                Open library <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {recentNotebooks.length === 0 ? (
              <p className="text-sm text-text-secondary py-6">
                No notebooks match "{searchQuery}".
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {recentNotebooks.map((nb) => (
                  <NotebookCard
                    key={nb.id}
                    notebook={nb}
                    folderName={nb.folder_id ? folderMap.get(nb.folder_id)?.name : undefined}
                    onToggleFavourite={() => onToggleNotebookFavourite(nb)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function NotebookCard({
  notebook,
  folderName,
  onToggleFavourite,
}: {
  notebook: Notebook;
  folderName?: string;
  onToggleFavourite: () => void;
}) {
  return (
    <div className="group rounded-panel border border-border bg-surface p-4 flex flex-col justify-between gap-4 hover:border-accent/50 transition-colors">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: notebook.cover_path ?? '#7464D8' }}
              aria-hidden="true"
            />
            <Link
              to={`/workspace/notebook/${notebook.id}`}
              className="font-heading text-sm font-semibold text-text-primary hover:text-accent transition-colors truncate"
            >
              {notebook.title}
            </Link>
          </div>
          <button
            type="button"
            onClick={onToggleFavourite}
            aria-label={notebook.is_favourite ? 'Remove from favourites' : 'Add to favourites'}
            className={`p-1 rounded-control transition-colors ${
              notebook.is_favourite
                ? 'text-warning'
                : 'text-text-secondary/50 hover:text-text-primary'
            }`}
          >
            <Star
              className="h-4 w-4"
              fill={notebook.is_favourite ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        {notebook.description && (
          <p className="text-xs text-text-secondary line-clamp-2">{notebook.description}</p>
        )}
      </div>

      <div className="flex items-center justify-between text-[11px] text-text-secondary pt-2 border-t border-border/70">
        <span className="truncate">{folderName ?? 'Workspace Root'}</span>
        <span className="uppercase tracking-wider font-medium text-accent">
          {notebook.editor_mode}
        </span>
      </div>
    </div>
  );
}
