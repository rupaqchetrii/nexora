import { Check, Copy, Link2, ShieldAlert, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { workspaceService } from '../../services/workspaceService';
import type { Notebook, ShareLink } from '../../types/workspace';
import { Button } from '../ui/Button';

interface ShareModalProps {
  open: boolean;
  notebook: Notebook;
  onClose: () => void;
}

export function ShareModal({ open, notebook, onClose }: ShareModalProps) {
  const { session } = useAuth();
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [expiresInDays, setExpiresInDays] = useState<string>('7');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    workspaceService
      .listShareLinks(notebook.id, session?.access_token)
      .then(setLinks)
      .catch((err: Error) => toast.error(err.message));
  }, [open, notebook.id, session?.access_token]);

  if (!open) return null;

  const handleCreate = async () => {
    try {
      const days = expiresInDays === 'never' ? undefined : Number(expiresInDays);
      const created = await workspaceService.createShareLink(
        notebook.id,
        days,
        session?.access_token,
      );
      setLinks((prev) => [created, ...prev]);
      if (created.token) {
        const shareUrl = `${window.location.origin}/shared/${created.token}`;
        await navigator.clipboard?.writeText(shareUrl).catch(() => {});
        setCopiedId(created.id);
        toast.success('View-only share link created and copied.');
      }
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to create share link.');
    }
  };

  const handleRevoke = async (id: string) => {
    await workspaceService.revokeShareLink(id, session?.access_token);
    setLinks((prev) => prev.filter((l) => l.id !== id));
    toast.success('Share link revoked.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Share notebook"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-panel border border-border bg-elevated p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-text-primary">
              Share "{notebook.title}"
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="p-1 rounded-control text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-control border border-accent/25 bg-accent/5 p-3 flex items-start gap-2.5 text-xs text-text-secondary">
          <ShieldAlert className="h-4 w-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Notebooks are private by default. Creating a public link grants{' '}
            <strong className="text-text-primary">view-only</strong> access to anyone with the
            link until revoked or expired.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Link expiration"
            value={expiresInDays}
            onChange={(e) => setExpiresInDays(e.target.value)}
            className="h-9 rounded-control border border-border bg-bg px-3 text-sm text-text-primary"
          >
            <option value="1">Expires in 1 day</option>
            <option value="7">Expires in 7 days</option>
            <option value="30">Expires in 30 days</option>
            <option value="never">No expiration</option>
          </select>
          <Button onClick={handleCreate}>Create view-only link</Button>
        </div>

        <div className="space-y-2 max-h-56 overflow-y-auto">
          {links.length === 0 ? (
            <p className="text-xs text-text-secondary py-4 text-center">
              No active share links. This notebook is completely private.
            </p>
          ) : (
            links.map((link) => {
              const url = link.token ? `${window.location.origin}/shared/${link.token}` : null;
              return (
                <div
                  key={link.id}
                  className="rounded-control border border-border bg-surface px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-text-primary truncate">
                      {url ?? `View-only link (${link.id.slice(0, 8)}…)`}
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      {link.expires_at
                        ? `Expires ${new Date(link.expires_at).toLocaleDateString()}`
                        : 'Never expires'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {url && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          navigator.clipboard?.writeText(url);
                          setCopiedId(link.id);
                          toast.success('Copied link.');
                        }}
                      >
                        {copiedId === link.id ? (
                          <Check className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRevoke(link.id)}
                      aria-label="Revoke share link"
                      title="Revoke"
                      className="p-1.5 rounded-control text-text-secondary hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
