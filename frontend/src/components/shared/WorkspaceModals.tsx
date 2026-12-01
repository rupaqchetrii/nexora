import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { wouldCreateCycle } from '../../services/workspaceService';
import type { EditorMode, Folder, Notebook } from '../../types/workspace';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

const FOLDER_COLOURS = ['#7464D8', '#2E9D70', '#C58A35', '#D45B62', '#3B82F6', '#EC4899'];

function ModalShell({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-md rounded-panel border border-border bg-surface p-6 shadow-lg space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-text-primary">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 rounded-control text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FolderModal({
  open,
  initialFolder,
  parentId,
  folders,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initialFolder?: Folder | null;
  parentId?: string | null;
  folders: Folder[];
  onClose: () => void;
  onSubmit: (data: { name: string; colour: string; parentId?: string | null }) => void;
}) {
  const [name, setName] = useState('');
  const [colour, setColour] = useState(FOLDER_COLOURS[0]);

  useEffect(() => {
    if (open) {
      setName(initialFolder?.name ?? '');
      setColour(initialFolder?.colour ?? FOLDER_COLOURS[0]);
    }
  }, [open, initialFolder]);

  const parentFolder = parentId ? folders.find((f) => f.id === parentId) : null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({ name: name.trim(), colour, parentId });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={initialFolder ? 'Rename folder' : parentFolder ? `New folder in "${parentFolder.name}"` : 'New folder'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Folder name"
          placeholder="e.g. Semester 1 or Mathematics"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
        />

        <div className="space-y-1.5">
          <span className="block text-sm font-medium text-text-primary">Colour</span>
          <div className="flex items-center gap-2">
            {FOLDER_COLOURS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColour(hex)}
                aria-label={`Select colour ${hex}`}
                className={`h-7 w-7 rounded-full border-2 transition-transform ${
                  colour === hex ? 'border-text-primary scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{initialFolder ? 'Save changes' : 'Create folder'}</Button>
        </div>
      </form>
    </ModalShell>
  );
}

export function NotebookModal({
  open,
  initialNotebook,
  defaultFolderId,
  folders,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initialNotebook?: Notebook | null;
  defaultFolderId?: string | null;
  folders: Folder[];
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description: string;
    folderId: string | null;
    editorMode: EditorMode;
  }) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [folderId, setFolderId] = useState<string>('');
  const [editorMode, setEditorMode] = useState<EditorMode>('document');

  useEffect(() => {
    if (open) {
      setTitle(initialNotebook?.title ?? '');
      setDescription(initialNotebook?.description ?? '');
      setFolderId(initialNotebook?.folder_id ?? defaultFolderId ?? '');
      setEditorMode(initialNotebook?.editor_mode ?? 'document');
    }
  }, [open, initialNotebook, defaultFolderId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      folderId: folderId || null,
      editorMode,
    });
    onClose();
  };

  return (
    <ModalShell
      open={open}
      title={initialNotebook ? 'Edit notebook' : 'New notebook'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Notebook title"
          placeholder="e.g. Limits and Continuity"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          autoFocus
          required
        />

        <div className="space-y-1.5">
          <label htmlFor="nb-desc" className="block text-sm font-medium text-text-primary">
            Description (optional)
          </label>
          <textarea
            id="nb-desc"
            rows={2}
            placeholder="Brief topic or course description..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-control border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-secondary/70 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
          />
        </div>

        {!initialNotebook && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="nb-folder" className="block text-sm font-medium text-text-primary">
                Folder
              </label>
              <select
                id="nb-folder"
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="w-full h-10 rounded-control border border-border bg-surface px-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
              >
                <option value="">Workspace Root</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="nb-mode" className="block text-sm font-medium text-text-primary">
                Default mode
              </label>
              <select
                id="nb-mode"
                value={editorMode}
                onChange={(e) => setEditorMode(e.target.value as EditorMode)}
                className="w-full h-10 rounded-control border border-border bg-surface px-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
              >
                <option value="document">Document Editor</option>
                <option value="canvas">Creative Canvas</option>
              </select>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{initialNotebook ? 'Save changes' : 'Create notebook'}</Button>
        </div>
      </form>
    </ModalShell>
  );
}

export function MoveModal({
  open,
  itemType,
  itemId,
  itemName,
  currentParentId,
  folders,
  onClose,
  onMove,
}: {
  open: boolean;
  itemType: 'folder' | 'notebook';
  itemId: string;
  itemName: string;
  currentParentId: string | null;
  folders: Folder[];
  onClose: () => void;
  onMove: (destinationId: string | null) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (open) setSelectedId(currentParentId ?? '');
  }, [open, currentParentId]);

  const validFolders = folders.filter((f) => {
    if (itemType === 'notebook') return true;
    return !wouldCreateCycle(itemId, f.id, folders);
  });

  return (
    <ModalShell open={open} title={`Move "${itemName}"`} onClose={onClose}>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="move-dest" className="block text-sm font-medium text-text-primary">
            Destination folder
          </label>
          <select
            id="move-dest"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full h-10 rounded-control border border-border bg-surface px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/40"
          >
            <option value="">Workspace Root</option>
            {validFolders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => {
              onMove(selectedId || null);
              onClose();
            }}
          >
            Move here
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}

export function DeleteFolderModal({
  open,
  folder,
  hasContents,
  onClose,
  onConfirm,
}: {
  open: boolean;
  folder: Folder | null;
  hasContents: boolean;
  onClose: () => void;
  onConfirm: (strategy: 'move_contents_to_parent' | 'trash_all') => void;
}) {
  if (!folder) return null;

  return (
    <ModalShell open={open} title={`Delete "${folder.name}"?`} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-text-secondary leading-relaxed">
          {hasContents
            ? 'This folder contains subfolders or notebooks. Choose what should happen to its contents:'
            : 'Are you sure you want to move this empty folder to trash?'}
        </p>

        <div className="flex flex-col gap-2 pt-1">
          {hasContents ? (
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  onConfirm('move_contents_to_parent');
                  onClose();
                }}
              >
                Move contents to parent folder & delete
              </Button>
              <Button
                type="button"
                className="bg-danger text-white hover:opacity-90"
                onClick={() => {
                  onConfirm('trash_all');
                  onClose();
                }}
              >
                Move folder and all contents to Trash
              </Button>
            </>
          ) : (
            <Button
              type="button"
              className="bg-danger text-white hover:opacity-90"
              onClick={() => {
                onConfirm('trash_all');
                onClose();
              }}
            >
              Delete folder
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </ModalShell>
  );
}
