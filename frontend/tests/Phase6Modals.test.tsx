import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { GlobalSearchModal } from '../src/components/shared/GlobalSearchModal';
import { ShareModal } from '../src/components/shared/ShareModal';
import { VersionHistoryModal } from '../src/components/shared/VersionHistoryModal';
import { AuthProvider } from '../src/context/AuthContext';
import type { Notebook, Page } from '../src/types/workspace';

const nb: Notebook = {
  id: 'nb-1',
  user_id: 'u-1',
  folder_id: null,
  title: 'Organic Chemistry',
  description: '',
  cover_path: '#7464D8',
  editor_mode: 'document',
  is_favourite: false,
  is_archived: false,
  last_opened_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const page: Page = {
  id: 'pg-1',
  notebook_id: 'nb-1',
  page_number: 1,
  page_type: 'document',
  content: { type: 'doc', content: [] },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('Phase 6 Modals', () => {
  it('renders ShareModal with private-by-default disclosure', () => {
    render(
      <AuthProvider>
        <ShareModal open={true} notebook={nb} onClose={vi.fn()} />
      </AuthProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Share notebook' })).toBeInTheDocument();
    expect(screen.getByText(/Notebooks are private by default/i)).toBeInTheDocument();
  });

  it('renders VersionHistoryModal for a page', () => {
    render(
      <AuthProvider>
        <VersionHistoryModal open={true} page={page} onRestored={vi.fn()} onClose={vi.fn()} />
      </AuthProvider>,
    );
    expect(screen.getByRole('dialog', { name: 'Version history' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save snapshot' })).toBeInTheDocument();
  });

  it('renders GlobalSearchModal', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <GlobalSearchModal open={true} onClose={vi.fn()} />
        </AuthProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('dialog', { name: 'Global search' })).toBeInTheDocument();
  });
});
