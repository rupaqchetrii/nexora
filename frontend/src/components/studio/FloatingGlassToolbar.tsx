import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eraser,
  Highlighter,
  ImagePlus,
  Lock,
  MousePointer2,
  Pen,
  Redo2,
  RotateCw,
  Shapes,
  Sticker,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Unlock,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { CanvasElement } from '../../types/workspace';

export type StudioCanvasTool = 'select' | 'pen' | 'highlighter' | 'eraser';

interface CapsuleButtonProps {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: ReactNode;
}

function CapsuleButton({
  active = false,
  disabled = false,
  title,
  onClick,
  children,
}: CapsuleButtonProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`p-2 rounded-full transition-all duration-150 ${
        active
          ? 'bg-accent text-white shadow-[0_0_12px_rgba(116,100,216,0.45)]'
          : 'text-text-secondary hover:bg-accent/10 hover:text-text-primary'
      } disabled:opacity-35 disabled:pointer-events-none`}
    >
      {children}
    </button>
  );
}

export interface FloatingGlassToolbarProps {
  tool: StudioCanvasTool;
  selectedElement: CanvasElement | null;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: StudioCanvasTool) => void;
  onAddText: () => void;
  onAddStickyNote: () => void;
  onOpenStickers: () => void;
  onOpenShapes: () => void;
  onUploadImage: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onUpdateSelected: (patch: Partial<CanvasElement>) => void;
  onBringForward: () => void;
  onSendBackward: () => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
}

const CONTEXT_COLOURS = ['#202127', '#7464D8', '#2E9D70', '#D45B62', '#C58A35', '#2563EB'];

export function FloatingGlassToolbar({
  tool,
  selectedElement,
  canUndo,
  canRedo,
  onSelectTool,
  onAddText,
  onAddStickyNote,
  onOpenStickers,
  onOpenShapes,
  onUploadImage,
  onUndo,
  onRedo,
  onUpdateSelected,
  onBringForward,
  onSendBackward,
  onDuplicateSelected,
  onDeleteSelected,
}: FloatingGlassToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Floating studio toolbar"
      className="mx-auto inline-flex flex-wrap items-center gap-1 rounded-full border border-border/80 bg-surface/85 dark:bg-[#1A1B23]/85 backdrop-blur-xl px-3 py-1.5 shadow-[0_8px_32px_rgba(116,100,216,0.16)] transition-all"
    >
      <CapsuleButton title="Select & move" active={tool === 'select'} onClick={() => onSelectTool('select')}>
        <MousePointer2 className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Add text box" onClick={onAddText}>
        <Type className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Pen" active={tool === 'pen'} onClick={() => onSelectTool('pen')}>
        <Pen className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton
        title="Highlighter"
        active={tool === 'highlighter'}
        onClick={() => onSelectTool('highlighter')}
      >
        <Highlighter className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Eraser" active={tool === 'eraser'} onClick={() => onSelectTool('eraser')}>
        <Eraser className="h-4 w-4" />
      </CapsuleButton>

      <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

      <CapsuleButton title="Insert image" onClick={onUploadImage}>
        <ImagePlus className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Insert shape" onClick={onOpenShapes}>
        <Shapes className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Insert sticker" onClick={onOpenStickers}>
        <Sticker className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Insert sticky note" onClick={onAddStickyNote}>
        <StickyNote className="h-4 w-4" />
      </CapsuleButton>

      {/* Contextual Controls for Selected Element */}
      {selectedElement && (
        <>
          <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

          {(selectedElement.type === 'text' ||
            selectedElement.type === 'sticky-note' ||
            selectedElement.type === 'shape') && (
            <div className="flex items-center gap-1 px-1">
              {CONTEXT_COLOURS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Set colour ${c}`}
                  onClick={() =>
                    onUpdateSelected({
                      properties: { ...selectedElement.properties, colour: c },
                    })
                  }
                  className="h-4 w-4 rounded-full border border-border hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          )}

          {selectedElement.type === 'image' && (
            <CapsuleButton
              title="Rotate 90°"
              onClick={() =>
                onUpdateSelected({ rotation: (selectedElement.rotation + 90) % 360 })
              }
            >
              <RotateCw className="h-4 w-4" />
            </CapsuleButton>
          )}

          <CapsuleButton title="Bring forward" onClick={onBringForward}>
            <ArrowUp className="h-4 w-4" />
          </CapsuleButton>
          <CapsuleButton title="Send backward" onClick={onSendBackward}>
            <ArrowDown className="h-4 w-4" />
          </CapsuleButton>
          <CapsuleButton
            title={selectedElement.locked ? 'Unlock' : 'Lock'}
            onClick={() => onUpdateSelected({ locked: !selectedElement.locked })}
          >
            {selectedElement.locked ? (
              <Lock className="h-4 w-4" />
            ) : (
              <Unlock className="h-4 w-4" />
            )}
          </CapsuleButton>
          <CapsuleButton title="Duplicate" onClick={onDuplicateSelected}>
            <Copy className="h-4 w-4" />
          </CapsuleButton>
          <CapsuleButton title="Delete" onClick={onDeleteSelected}>
            <Trash2 className="h-4 w-4 text-danger" />
          </CapsuleButton>
        </>
      )}

      <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

      <CapsuleButton title="Undo" disabled={!canUndo} onClick={onUndo}>
        <Undo2 className="h-4 w-4" />
      </CapsuleButton>
      <CapsuleButton title="Redo" disabled={!canRedo} onClick={onRedo}>
        <Redo2 className="h-4 w-4" />
      </CapsuleButton>
    </div>
  );
}
