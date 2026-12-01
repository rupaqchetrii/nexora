import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CreativeCanvas } from '../src/components/canvas/CreativeCanvas';

vi.mock('react-konva', () => ({
  Stage: ({ children }: { children: React.ReactNode }) => <div data-testid="konva-stage">{children}</div>,
  Layer: ({ children }: { children: React.ReactNode }) => <div data-testid="konva-layer">{children}</div>,
  Group: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Rect: () => <div data-testid="konva-rect" />,
  Ellipse: () => <div data-testid="konva-ellipse" />,
  RegularPolygon: () => <div data-testid="konva-triangle" />,
  Star: () => <div data-testid="konva-star" />,
  Arrow: () => <div data-testid="konva-arrow" />,
  Line: () => <div data-testid="konva-line" />,
  Text: ({ text }: { text?: string }) => <span>{text}</span>,
  Image: () => <div data-testid="konva-image" />,
  Transformer: () => <div data-testid="konva-transformer" />,
}));

describe('CreativeCanvas', () => {
  it('renders canvas toolbar, initial objects, and adds sticky notes & stickers', () => {
    const onChange = vi.fn();
    render(
      <CreativeCanvas
        pageId="canvas-1"
        initialContent={{
          schemaVersion: 1,
          elements: [
            {
              id: 'n1',
              type: 'sticky-note',
              x: 40,
              y: 40,
              width: 200,
              height: 150,
              rotation: 0,
              zIndex: 1,
              properties: { text: 'Initial note', background: '#FEF3C7' },
            },
          ],
        }}
        onChange={onChange}
      />,
    );

    expect(screen.getByRole('toolbar', { name: 'Creative canvas toolbar' })).toBeInTheDocument();
    expect(screen.getByTestId('canvas-object-count')).toHaveTextContent('1 object on canvas');

    fireEvent.click(screen.getByRole('button', { name: 'Add sticky note' }));
    expect(screen.getByTestId('canvas-object-count')).toHaveTextContent('2 objects on canvas');
    expect(onChange).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Stickers' }));
    expect(screen.getByRole('dialog', { name: 'Sticker library' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Key Idea/i }));
    expect(screen.getByTestId('canvas-object-count')).toHaveTextContent('3 objects on canvas');

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('canvas-object-count')).toHaveTextContent('2 objects on canvas');
  });
});
