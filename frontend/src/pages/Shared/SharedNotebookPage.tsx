import { Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { workspaceService } from '../../services/workspaceService';
import type { Notebook, Page } from '../../types/workspace';
import { tiptapToHtml } from '../../utils/exportUtils';

export function SharedNotebookPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<{ notebook: Notebook; pages: Page[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    workspaceService
      .getSharedNotebook(token)
      .then((res) => setData({ notebook: res.notebook, pages: res.pages }))
      .catch((err: Error) => setError(err.message));
  }, [token]);

  return (
    <div className="min-h-screen bg-bg text-text-primary flex flex-col">
      <header className="h-14 border-b border-border bg-surface px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo to="/" />
          <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent">
            <Lock className="h-3 w-3" aria-hidden="true" />
            View-only share
          </span>
        </div>
        <ThemeToggle />
      </header>

      <main className="flex-1 mx-auto w-full max-w-3xl p-6 space-y-6">
        {error ? (
          <div className="rounded-panel border border-danger/30 bg-surface p-8 text-center space-y-2">
            <h1 className="font-heading text-lg font-semibold text-text-primary">
              Shared notebook unavailable
            </h1>
            <p className="text-sm text-text-secondary">{error}</p>
          </div>
        ) : !data ? (
          <div className="py-16 text-center text-sm text-text-secondary">
            Loading shared notebook...
          </div>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="font-heading text-2xl font-semibold text-text-primary">
                {data.notebook.title}
              </h1>
              {data.notebook.description && (
                <p className="text-sm text-text-secondary">{data.notebook.description}</p>
              )}
            </div>

            {data.pages.map((page, idx) => (
              <section
                key={page.id}
                className="rounded-panel border border-border bg-surface p-6 space-y-3"
              >
                <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                  Page {idx + 1}
                </span>
                {(page.page_type ?? data.notebook.editor_mode) === 'canvas' ? (
                  <p className="text-sm text-text-secondary">
                    Creative Canvas page ({(page.content?.elements ?? []).length} objects)
                  </p>
                ) : (
                  <div
                    className="nexora-prose text-sm leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: tiptapToHtml(page.content) }}
                  />
                )}
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
