import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ExportModal } from '../src/components/shared/ExportModal';
import type { Notebook, Page } from '../src/types/workspace';

const nb: Notebook = {
  id: 'nb-1',
  user_id: 'u-1',
  folder_id: null,
  title: 'Physics Lab',
  description: '',
  cover_path: '#7464D8',
  editor_mode: 'canvas',
  is_favourite: false,
  is_archived: false,
  last_opened_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const canvasPage: Page = {
  id: 'pg-1',
  notebook_id: 'nb-1',
  page_number: 1,
  page_type: 'canvas',
  content: { schemaVersion: 1, elements: [] },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('ExportModal', () => {
  it('renders format selector and warns when exporting canvas pages as Markdown', () => {
    const onClose = vi.fn();
    render(
      <ExportModal
        open={true}
        notebook={nb}
        pages={[canvasPage]}
        currentPage={canvasPage}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('dialog', { name: 'Export notebook' })).toBeInTheDocument();

    const formatSelect = screen.getByLabelText('Export format');
    fireEvent.change(formatSelect, { target: { value: 'markdown' } });

    expect(
      screen.getByText(/Canvas drawings and freeform positioning cannot be represented/i),
    ).toBeInTheDocument();
  });
});
