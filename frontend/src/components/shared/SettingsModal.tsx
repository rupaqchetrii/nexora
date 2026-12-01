import { Check, Palette, User, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ACCENT_PRESETS, useTheme, type ThemeMode } from '../../context/ThemeContext';
import { Button } from '../ui/Button';

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { theme, setTheme, accentColour, setAccentColour, showAnimations, setShowAnimations } =
    useTheme();
  const { user, isConfigured } = useAuth();
  const [tab, setTab] = useState<'appearance' | 'account'>('appearance');

  if (!open) return null;

  const themes: { id: ThemeMode; label: string; previewClass: string }[] = [
    { id: 'light', label: 'Light Mode', previewClass: 'bg-[#F7F7F5] border-[#E9E8E4]' },
    { id: 'dark', label: 'Dark Mode', previewClass: 'bg-[#101116] border-[#292A34]' },
    {
      id: 'system',
      label: 'System Preferences',
      previewClass: 'bg-gradient-to-r from-[#F7F7F5] 50% to-[#101116] 50% border-[#7464D8]/40',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Workspace settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-2xl rounded-panel border border-border bg-elevated shadow-2xl overflow-hidden flex flex-col sm:flex-row min-h-[420px]">
        {/* Left Settings Nav */}
        <aside className="w-full sm:w-48 border-b sm:border-b-0 sm:border-r border-border bg-surface p-4 space-y-2">
          <h2 className="font-heading text-base font-semibold text-text-primary px-2 pb-2">
            Settings
          </h2>
          <button
            type="button"
            onClick={() => setTab('appearance')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-control text-sm font-medium transition-colors ${
              tab === 'appearance'
                ? 'bg-accent/12 text-accent'
                : 'text-text-secondary hover:bg-bg hover:text-text-primary'
            }`}
          >
            <Palette className="h-4 w-4" aria-hidden="true" />
            Appearance
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-control text-sm font-medium transition-colors ${
              tab === 'account'
                ? 'bg-accent/12 text-accent'
                : 'text-text-secondary hover:bg-bg hover:text-text-primary'
            }`}
          >
            <User className="h-4 w-4" aria-hidden="true" />
            Account
          </button>
        </aside>

        {/* Right Content */}
        <div className="flex-1 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-heading text-base font-semibold text-text-primary">
                  {tab === 'appearance' ? 'Themes & Appearance' : 'Account & Workspace'}
                </h3>
                <p className="text-xs text-text-secondary">
                  {tab === 'appearance'
                    ? 'Choose your interface theme, accent colour, and motion preferences.'
                    : 'Manage your NEXORA profile and local/cloud workspace mode.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="p-1.5 rounded-control text-text-secondary hover:text-text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {tab === 'appearance' ? (
              <div className="space-y-6">
                {/* Theme Cards */}
                <div className="grid grid-cols-3 gap-3">
                  {themes.map((item) => {
                    const active = theme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTheme(item.id)}
                        className={`rounded-panel border p-2.5 text-left transition-all ${
                          active
                            ? 'border-accent ring-2 ring-accent/25 bg-accent/5'
                            : 'border-border hover:border-accent/40'
                        }`}
                      >
                        <div className={`h-16 w-full rounded-control border mb-2 ${item.previewClass}`} />
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-3.5 w-3.5 rounded-full flex items-center justify-center border ${
                              active ? 'bg-accent border-accent text-white' : 'border-border'
                            }`}
                          >
                            {active && <Check className="h-2.5 w-2.5" />}
                          </span>
                          <span className="text-xs font-medium text-text-primary truncate">
                            {item.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Accent Colors */}
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <div>
                    <p className="text-sm font-medium text-text-primary">Accent Colors</p>
                    <p className="text-xs text-text-secondary">
                      Used for active tools, focus outlines, and primary actions.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {ACCENT_PRESETS.map((preset) => {
                      const active = accentColour === preset.light;
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          title={preset.name}
                          aria-label={preset.name}
                          onClick={() => setAccentColour(preset.light)}
                          className={`h-6 w-6 rounded-full transition-transform ${
                            active ? 'ring-2 ring-accent ring-offset-2 scale-110' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: preset.light }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Show Animations Toggle */}
                <div className="flex items-center justify-between border-t border-border pt-4">
                  <div>
                    <p className="text-sm font-medium text-text-primary">Show Animations</p>
                    <p className="text-xs text-text-secondary">
                      Enable subtle 180–260ms transitions across panels and toolbars.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={showAnimations}
                    aria-label="Show Animations"
                    onClick={() => setShowAnimations(!showAnimations)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      showAnimations ? 'bg-accent' : 'bg-border'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        showAnimations ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-panel border border-border bg-surface p-4 space-y-2 text-sm">
                <p className="font-medium text-text-primary">
                  {user?.email ?? 'Local Preview Workspace'}
                </p>
                <p className="text-xs text-text-secondary">
                  Storage Mode:{' '}
                  {isConfigured && user
                    ? 'Connected to Supabase Cloud & PostgreSQL RLS'
                    : 'Local Browser Persistence (no cloud account required)'}
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
