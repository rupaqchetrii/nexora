import { BookOpen, FolderTree, Home, LogOut, Menu, Settings, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { label: 'Home', icon: Home, active: true },
  { label: 'My Notebooks', icon: BookOpen, active: false },
  { label: 'Folders', icon: FolderTree, active: false },
  { label: 'Trash', icon: Trash2, active: false },
  { label: 'Settings', icon: Settings, active: false },
];

export function WorkspacePage() {
  const { user, signOut, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-bg text-text-primary flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-surface flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-border flex items-center justify-between">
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

        <nav className="flex-1 p-3 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-control text-sm font-medium ${
                  item.active
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-secondary'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <div className="px-2 py-1">
            <p className="text-xs font-medium text-text-primary truncate">
              {user?.user_metadata?.display_name || user?.email || 'Local Preview'}
            </p>
            <p className="text-xs text-text-secondary truncate">
              {user?.email ?? (isConfigured ? 'Authenticated' : 'Supabase not configured')}
            </p>
          </div>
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-surface px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-control text-text-secondary hover:text-text-primary border border-border"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-heading text-lg font-semibold text-text-primary">Workspace</h1>
          </div>
          <ThemeToggle />
        </header>

        <main className="flex-1 p-6 sm:p-10 flex items-center justify-center">
          <div className="max-w-md w-full rounded-panel border border-border bg-surface p-8 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-panel bg-accent/10 text-accent flex items-center justify-center">
              <BookOpen className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="font-heading text-xl font-semibold text-text-primary">
              Your workspace is ready
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              Phase 1 (Foundation) is active. Nested folders, notebooks, and the rich document
              editor will be unlocked in the next milestone.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
