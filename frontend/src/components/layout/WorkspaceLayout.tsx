import {
  BookOpen,
  BookTemplate,
  FolderPlus,
  FolderTree as FolderTreeIcon,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Star,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { buildFolderTree } from '../../services/workspaceService';
import type { Folder } from '../../types/workspace';
import { FolderTree } from '../folders/FolderTree';
import { SettingsModal } from '../shared/SettingsModal';
import { BrandLogo } from '../ui/BrandLogo';
import { Button } from '../ui/Button';
import { ThemeToggle } from '../ui/ThemeToggle';

interface WorkspaceLayoutProps {
  folders: Folder[];
  activeFolderId?: string | null;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  onNewFolder: (parentId?: string | null) => void;
  onNewNotebook: (folderId?: string | null) => void;
  children: ReactNode;
}

export function WorkspaceLayout({
  folders,
  activeFolderId,
  searchQuery = '',
  onSearchChange,
  onNewFolder,
  onNewNotebook,
  children,
}: WorkspaceLayoutProps) {
  const { user, signOut, isConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const tree = buildFolderTree(folders);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { label: 'Home', to: '/workspace', icon: Home, active: location.pathname === '/workspace' },
    {
      label: 'My Notebooks',
      to: '/workspace/library',
      icon: BookOpen,
      active: location.pathname === '/workspace/library',
    },
    {
      label: 'Templates',
      to: '/workspace/templates',
      icon: BookTemplate,
      active: location.pathname === '/workspace/templates',
    },
    {
      label: 'Favourites',
      to: '/workspace/favourites',
      icon: Star,
      active: location.pathname === '/workspace/favourites',
    },
    {
      label: 'Study Tools',
      to: '/workspace/study',
      icon: Timer,
      active: location.pathname === '/workspace/study',
    },
    {
      label: 'Trash',
      to: '/workspace/trash',
      icon: Trash2,
      active: location.pathname === '/workspace/trash',
    },
  ];

  return (
    <div className="min-h-screen bg-bg text-text-primary flex">
      <a
        href="#workspace-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 rounded-control bg-accent px-3 py-1.5 text-xs font-medium text-white"
      >
        Skip to content
      </a>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 border-r border-border bg-surface flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-border flex items-center justify-between shrink-0">
          <BrandLogo to="/workspace" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-control text-text-secondary hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-5">
          <nav className="space-y-1" aria-label="Workspace navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-control text-sm font-medium transition-colors ${
                    item.active
                      ? 'bg-accent/12 text-accent'
                      : 'text-text-secondary hover:bg-bg hover:text-text-primary'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                <FolderTreeIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Folders
              </span>
              <button
                type="button"
                onClick={() => onNewFolder(null)}
                aria-label="Create root folder"
                title="New folder"
                className="p-1 rounded-control text-text-secondary hover:text-text-primary hover:bg-bg"
              >
                <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <FolderTree
              nodes={tree}
              activeFolderId={activeFolderId}
              onCreateSubfolder={(parentId) => onNewFolder(parentId)}
              onNavigate={() => setSidebarOpen(false)}
            />
          </div>
        </div>

        <div className="p-3 border-t border-border space-y-2 shrink-0">
          {!isConfigured && (
            <div className="rounded-control bg-accent/10 px-2.5 py-1.5 text-[11px] text-accent">
              Local Preview Mode (saved in browser)
            </div>
          )}
          <div className="px-2 py-1">
            <p className="text-xs font-medium text-text-primary truncate">
              {user?.user_metadata?.display_name || user?.email || 'Student Workspace'}
            </p>
            <p className="text-xs text-text-secondary truncate">
              {user?.email ?? 'Demo Session'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
            Settings
          </Button>
          {user && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          )}
        </div>
      </aside>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-surface px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-control text-text-secondary hover:text-text-primary border border-border"
            >
              <Menu className="h-4 w-4" />
            </button>

            {onSearchChange && (
              <div className="relative max-w-sm w-full hidden sm:block">
                <Search
                  className="h-4 w-4 text-text-secondary absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search notebooks..."
                  aria-label="Search notebooks"
                  className="w-full h-9 rounded-control border border-border bg-bg pl-9 pr-3 text-sm text-text-primary placeholder:text-text-secondary/70 focus:outline-none focus:ring-2 focus:ring-accent/40 focus:border-accent"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNewFolder(activeFolderId ?? null)}
              className="hidden sm:inline-flex"
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              New folder
            </Button>
            <Button size="sm" onClick={() => onNewNotebook(activeFolderId ?? null)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New notebook
            </Button>
            <ThemeToggle />
          </div>
        </header>

        <main id="workspace-main" className="flex-1 overflow-y-auto p-4 sm:p-8">{children}</main>
      </div>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
