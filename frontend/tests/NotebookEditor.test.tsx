import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NotebookEditor } from '../src/components/editor/NotebookEditor';

describe('NotebookEditor', () => {
  it('renders toolbar, initial content, and accurate word count', () => {
    render(
      <NotebookEditor
        pageId="page-1"
        initialContent={{
          type: 'doc',
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Limits and continuity notes' }],
            },
          ],
        }}
        saveStatus="saved"
      />,
    );

    expect(screen.getByRole('toolbar', { name: 'Document formatting toolbar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bold' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Checklist' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Insert LaTeX equation' })).toBeInTheDocument();
    expect(screen.getByTestId('word-count')).toHaveTextContent('4 words');
    expect(screen.getByTestId('save-status')).toHaveTextContent('Saved');
  });

  it('displays Saving, Offline, and Retry save states properly', () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <NotebookEditor pageId="page-1" saveStatus="saving" onRetrySave={onRetry} />,
    );
    expect(screen.getByTestId('save-status')).toHaveTextContent('Saving…');

    rerender(<NotebookEditor pageId="page-1" saveStatus="offline" onRetrySave={onRetry} />);
    expect(screen.getByTestId('save-status')).toHaveTextContent('Offline');

    rerender(<NotebookEditor pageId="page-1" saveStatus="error" onRetrySave={onRetry} />);
    const retryBtn = screen.getByRole('button', { name: 'Retry' });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
