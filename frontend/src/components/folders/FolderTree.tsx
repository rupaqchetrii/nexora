import { ChevronRight, Folder as FolderIcon, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { FolderTreeNode } from '../../types/workspace';

interface FolderTreeProps {
  nodes: FolderTreeNode[];
  activeFolderId?: string | null;
  onCreateSubfolder: (parentId: string) => void;
  onNavigate?: () => void;
  depth?: number;
}

const EXPANDED_STORAGE_KEY = 'nexora-expanded-folders';

function getInitialExpanded(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(EXPANDED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function FolderTree({
  nodes,
  activeFolderId,
  onCreateSubfolder,
  onNavigate,
  depth = 0,
}: FolderTreeProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(getInitialExpanded);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(EXPANDED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  if (nodes.length === 0 && depth === 0) {
    return (
      <p className="px-3 py-2 text-xs text-text-secondary">
        No folders yet. Create one to organise subjects.
      </p>
    );
  }

  return (
    <ul className="space-y-0.5" role={depth === 0 ? 'tree' : 'group'}>
      {nodes.map((node) => {
        const hasChildren = node.children.length > 0;
        const isOpen = Boolean(expanded[node.id]);
        const isActive = activeFolderId === node.id;

        return (
          <li key={node.id} role="treeitem" aria-expanded={hasChildren ? isOpen : undefined}>
            <div
              className={`group flex items-center gap-1 rounded-control pr-1.5 py-1 text-sm transition-colors ${
                isActive
                  ? 'bg-accent/12 text-accent font-medium'
                  : 'text-text-secondary hover:bg-bg hover:text-text-primary'
              }`}
              style={{ paddingLeft: `${depth * 14 + 6}px` }}
            >
              <button
                type="button"
                onClick={() => hasChildren && toggleExpand(node.id)}
                aria-label={isOpen ? `Collapse ${node.name}` : `Expand ${node.name}`}
                className={`p-0.5 rounded transition-transform duration-150 ${
                  hasChildren ? 'opacity-80 hover:opacity-100' : 'opacity-0 pointer-events-none'
                } ${isOpen ? 'rotate-90' : ''}`}
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <Link
                to={`/workspace/folders/${node.id}`}
                onClick={onNavigate}
                className="flex-1 min-w-0 flex items-center gap-2 py-0.5"
              >
                <FolderIcon
                  className="h-4 w-4 shrink-0"
                  style={{ color: node.colour }}
                  aria-hidden="true"
                />
                <span className="truncate">{node.name}</span>
              </Link>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateSubfolder(node.id);
                }}
                title={`New subfolder inside ${node.name}`}
                aria-label={`New subfolder inside ${node.name}`}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded hover:bg-surface text-text-secondary hover:text-text-primary transition-opacity"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {hasChildren && isOpen && (
              <FolderTree
                nodes={node.children}
                activeFolderId={activeFolderId}
                onCreateSubfolder={onCreateSubfolder}
                onNavigate={onNavigate}
                depth={depth + 1}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
