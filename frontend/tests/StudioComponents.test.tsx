import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SettingsModal } from '../src/components/shared/SettingsModal';
import { FloatingGlassToolbar } from '../src/components/studio/FloatingGlassToolbar';
import { AuthProvider } from '../src/context/AuthContext';
import { ThemeProvider } from '../src/context/ThemeContext';

describe('FloatingGlassToolbar', () => {
  it('renders default tools and contextual controls when an element is selected', () => {
    const onSelectTool = vi.fn();
    const onDelete = vi.fn();

    const { rerender } = render(
      <FloatingGlassToolbar
        tool="select"
        selectedElement={null}
        canUndo={true}
        canRedo={false}
        onSelectTool={onSelectTool}
        onAddText={vi.fn()}
        onAddStickyNote={vi.fn()}
        onOpenStickers={vi.fn()}
        onOpenShapes={vi.fn()}
        onUploadImage={vi.fn()}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onUpdateSelected={vi.fn()}
        onBringForward={vi.fn()}
        onSendBackward={vi.fn()}
        onDuplicateSelected={vi.fn()}
        onDeleteSelected={onDelete}
      />,
    );

    expect(screen.getByRole('toolbar', { name: 'Floating studio toolbar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();

    rerender(
      <FloatingGlassToolbar
        tool="select"
        selectedElement={{
          id: 'el-1',
          type: 'sticky-note',
          x: 0,
          y: 0,
          width: 200,
          height: 150,
          rotation: 0,
          zIndex: 1,
          properties: { text: 'Hello' },
        }}
        canUndo={true}
        canRedo={false}
        onSelectTool={onSelectTool}
        onAddText={vi.fn()}
        onAddStickyNote={vi.fn()}
        onOpenStickers={vi.fn()}
        onOpenShapes={vi.fn()}
        onUploadImage={vi.fn()}
        onUndo={vi.fn()}
        onRedo={vi.fn()}
        onUpdateSelected={vi.fn()}
        onBringForward={vi.fn()}
        onSendBackward={vi.fn()}
        onDuplicateSelected={vi.fn()}
        onDeleteSelected={onDelete}
      />,
    );

    const deleteBtn = screen.getByRole('button', { name: 'Delete' });
    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});

describe('SettingsModal', () => {
  it('allows switching theme mode and toggling animations', () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <SettingsModal open={true} onClose={vi.fn()} />
        </AuthProvider>
      </ThemeProvider>,
    );

    expect(screen.getByRole('dialog', { name: 'Workspace settings' })).toBeInTheDocument();
    expect(screen.getByText('Light Mode')).toBeInTheDocument();
    expect(screen.getByText('Dark Mode')).toBeInTheDocument();

    const animSwitch = screen.getByRole('switch', { name: 'Show Animations' });
    fireEvent.click(animSwitch);
    expect(animSwitch).toHaveAttribute('aria-checked', 'false');
  });
});
