import { History, Plus, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { workspaceService } from '../../services/workspaceService';
import type { Page, PageVersion } from '../../types/workspace';
import { Button } from '../ui/Button';

interface VersionHistoryModalProps {
  open: boolean;
  page: Page | null;
  onRestored: (restoredPage: Page) => void;
  onClose: () => void;
}

export function VersionHistoryModal({
  open,
  page,
  onRestored,
  onClose,
}: VersionHistoryModalProps) {
  const { session } = useAuth();
  const [versions, setVersions] = useState<PageVersion[]>([]);
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !page) return;
    setLoading(true);
    workspaceService
      .listPageVersions(page.id, session?.access_token)
      .then(setVersions)
      .catch((err: Error) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [open, page, session?.access_token]);

  if (!open || !page) return null;

  const handleSaveSnapshot = async () => {
    try {
      const created = await workspaceService.createPageVersion(
        page.id,
        label || undefined,
        session?.access_token,
      );
      setVersions((prev) => [created, ...prev]);
      setLabel('');
      toast.success(`Saved ${created.label}.`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to save snapshot.');
    }
  };

  const handleRestore = async (version: PageVersion) => {
    if (!window.confirm(`Restore Page ${page.page_number} to "${version.label}"?`)) return;
    try {
      const restored = await workspaceService.restorePageVersion(
        page.id,
        version.id,
        session?.access_token,
      );
      onRestored(restored);
      toast.success(`Restored to ${version.label}.`);
      onClose();
    } catch (err: any) {
      toast.error(err?.message ?? 'Failed to restore version.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Version history"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-lg rounded-panel border border-border bg-elevated p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-text-primary">
              Version History — Page {page.page_number}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="p-1 rounded-control text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Checkpoint label (optional)..."
            className="flex-1 h-9 rounded-control border border-border bg-bg px-3 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
          />
          <Button size="sm" onClick={handleSaveSnapshot}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Save snapshot
          </Button>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-border rounded-control border border-border bg-surface">
          {loading ? (
            <div className="p-6 text-center text-xs text-text-secondary">
              Loading snapshots...
            </div>
          ) : versions.length === 0 ? (
            <div className="p-6 text-center text-xs text-text-secondary">
              No snapshots saved yet. Create a checkpoint before major edits.
            </div>
          ) : (
            versions.map((v) => (
              <div key={v.id} className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{v.label}</p>
                  <p className="text-[11px] text-text-secondary">
                    v{v.version_number} · {v.page_type} ·{' '}
                    {new Date(v.created_at).toLocaleString()}
                  </p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => handleRestore(v)}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
