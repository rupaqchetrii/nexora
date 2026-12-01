import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

export const ACCENT_PRESETS = [
  { name: 'Violet (Default)', light: '#7464D8', dark: '#A99AFF' },
  { name: 'Indigo', light: '#4F46E5', dark: '#818CF8' },
  { name: 'Emerald', light: '#2E9D70', dark: '#48C995' },
  { name: 'Ocean', light: '#2563EB', dark: '#60A5FA' },
  { name: 'Rose', light: '#D45B62', dark: '#F07880' },
] as const;

interface ThemeContextValue {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  setTheme: (mode: ThemeMode) => void;
  accentColour: string;
  setAccentColour: (hex: string) => void;
  showAnimations: boolean;
  setShowAnimations: (enabled: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const STORAGE_KEY = 'nexora-theme';
const ACCENT_KEY = 'nexora-accent';
const ANIM_KEY = 'nexora-animations';

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore storage errors
    }
    return 'system';
  });

  const [accentColour, setAccentState] = useState<string>(() => {
    try {
      return localStorage.getItem(ACCENT_KEY) || '#7464D8';
    } catch {
      return '#7464D8';
    }
  });

  const [showAnimations, setAnimationsState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(ANIM_KEY);
      if (saved === 'false') return false;
      if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        return false;
      }
    } catch {
      // ignore
    }
    return true;
  });

  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setSystemTheme(media.matches ? 'dark' : 'light');
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Apply accent colour token
    const preset = ACCENT_PRESETS.find((p) => p.light === accentColour || p.dark === accentColour);
    const effectiveAccent = preset
      ? resolvedTheme === 'dark'
        ? preset.dark
        : preset.light
      : accentColour;
    root.style.setProperty('--accent', effectiveAccent);
  }, [resolvedTheme, accentColour]);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
  };

  const setAccentColour = (hex: string) => {
    setAccentState(hex);
    try {
      localStorage.setItem(ACCENT_KEY, hex);
    } catch {
      // ignore
    }
  };

  const setShowAnimations = (enabled: boolean) => {
    setAnimationsState(enabled);
    try {
      localStorage.setItem(ANIM_KEY, String(enabled));
    } catch {
      // ignore
    }
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        accentColour,
        setAccentColour,
        showAnimations,
        setShowAnimations,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
