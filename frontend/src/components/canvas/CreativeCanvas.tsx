import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  CloudOff,
  Copy,
  Eraser,
  Highlighter,
  ImagePlus,
  Loader2,
  Lock,
  MousePointer2,
  Pen,
  Redo2,
  RefreshCw,
  Square,
  Sticker,
  StickyNote,
  Trash2,
  Type,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChangeEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  Stage,
  Text,
} from 'react-konva';
import type { SaveStatus } from '../../hooks/useNotebookPages';
import type { CanvasDocument, CanvasElement } from '../../types/workspace';
import type { PageBackground } from '../editor/NotebookEditor';
import { StickerPicker } from './StickerPicker';

type CanvasTool = 'select' | 'pen' | 'highlighter' | 'eraser';

const STROKE_COLOURS = ['#202127', '#7464D8', '#2E9D70', '#D45B62', '#C58A35', '#2563EB'];
const STICKY_COLOURS = ['#FEF3C7', '#DBEAFE', '#D1FAE5', '#FCE7F3', '#EDE9FE'];

function CanvasImageNode({
  element,
  isSelected,
  onSelect,
  onDragEnd,
}: {
  element: CanvasElement;
  isSelected: boolean;
  onSelect: () => void;
  onDragEnd: (x: number, y: number) => void;
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!element.properties.imageUrl) return;
    const image = new window.Image();
    image.src = element.properties.imageUrl;
    image.onload = () => setImg(image);
  }, [element.properties.imageUrl]);

  if (!img) return null;

  return (
    <KonvaImage
      image={img}
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      rotation={element.rotation}
      draggable={!element.locked}
      stroke={isSelected ? '#7464D8' : undefined}
      strokeWidth={isSelected ? 2 : 0}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => onDragEnd(e.target.x(), e.target.y())}
    />
  );
}

function ToolButton({
  active,
  disabled,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={`p-1.5 rounded-control transition-colors ${
        active
          ? 'bg-accent/15 text-accent'
          : 'text-text-secondary hover:bg-bg hover:text-text-primary'
      } disabled:opacity-40 disabled:pointer-events-none`}
    >
      {children}
    </button>
  );
}

export interface CreativeCanvasProps {
  pageId: string;
  initialContent?: Record<string, any>;
  background?: PageBackground;
  saveStatus?: SaveStatus;
  onRetrySave?: () => void;
  onUploadImage?: (file: File) => Promise<string>;
  onChange?: (doc: CanvasDocument) => void;
}

function parseCanvasElements(content?: Record<string, any>): CanvasElement[] {
  if (content && Array.isArray(content.elements)) {
    return content.elements as CanvasElement[];
  }
  return [];
}

export function CreativeCanvas({
  pageId,
  initialContent,
  background = 'blank',
  saveStatus = 'saved',
  onRetrySave,
  onUploadImage,
  onChange,
}: CreativeCanvasProps) {
  const [elements, setElements] = useState<CanvasElement[]>(() =>
    parseCanvasElements(initialContent),
  );
  const [history, setHistory] = useState<CanvasElement[][]>([]);
  const [redoStack, setRedoStack] = useState<CanvasElement[][]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<CanvasTool>('select');
  const [strokeColour, setStrokeColour] = useState(STROKE_COLOURS[0]);
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [zoom, setZoom] = useState(1);
  const [showStickers, setShowStickers] = useState(false);

  const isDrawingRef = useRef(false);
  const currentLineIdRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setElements(parseCanvasElements(initialContent));
    setSelectedId(null);
    setHistory([]);
    setRedoStack([]);
  }, [pageId]);

  const commitElements = (next: CanvasElement[], pushHistory = true) => {
    if (pushHistory) {
      setHistory((prev) => [...prev.slice(-29), elements]);
      setRedoStack([]);
    }
    setElements(next);
    if (onChange) {
      onChange({ schemaVersion: 1, elements: next });
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, elements]);
    setElements(prev);
    onChange?.({ schemaVersion: 1, elements: prev });
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, elements]);
    setElements(next);
    onChange?.({ schemaVersion: 1, elements: next });
  };

  const maxZ = elements.reduce((m, el) => Math.max(m, el.zIndex), 0);

  const addElement = (el: Omit<CanvasElement, 'id' | 'zIndex'>) => {
    const created: CanvasElement = {
      ...el,
      id: crypto.randomUUID(),
      zIndex: maxZ + 1,
    };
    commitElements([...elements, created]);
    setSelectedId(created.id);
    setTool('select');
  };

  const addTextBox = () => {
    addElement({
      type: 'text',
      x: 100,
      y: 100,
      width: 220,
      height: 60,
      rotation: 0,
      properties: {
        text: 'Double-click to edit text',
        fontSize: 18,
        colour: '#202127',
      },
    });
  };

  const addStickyNote = () => {
    const bg = STICKY_COLOURS[elements.length % STICKY_COLOURS.length];
    addElement({
      type: 'sticky-note',
      x: 120 + (elements.length % 4) * 24,
      y: 120 + (elements.length % 4) * 24,
      width: 200,
      height: 150,
      rotation: 0,
      properties: {
        text: 'Sticky note…',
        fontSize: 15,
        colour: '#202127',
        background: bg,
      },
    });
  };

  const addShape = (shapeKind: 'rect' | 'ellipse') => {
    addElement({
      type: 'shape',
      x: 160,
      y: 140,
      width: 140,
      height: 100,
      rotation: 0,
      properties: {
        shapeKind,
        colour: strokeColour,
        strokeWidth: 2,
        background: 'rgba(116, 100, 216, 0.08)',
      },
    });
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    let imageUrl: string;
    if (onUploadImage) {
      imageUrl = await onUploadImage(file);
    } else {
      imageUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(file);
      });
    }

    addElement({
      type: 'image',
      x: 140,
      y: 120,
      width: 240,
      height: 180,
      rotation: 0,
      properties: { imageUrl },
    });
  };

  const updateElement = (id: string, patch: Partial<CanvasElement>) => {
    const next = elements.map((el) => (el.id === id ? { ...el, ...patch } : el));
    commitElements(next);
  };

  const editElementText = (el: CanvasElement) => {
    if (el.locked) return;
    const nextText = window.prompt('Edit text:', el.properties.text ?? '');
    if (nextText !== null) {
      updateElement(el.id, {
        properties: { ...el.properties, text: nextText },
      });
    }
  };

  const selectedElement = elements.find((el) => el.id === selectedId) ?? null;

  const handleStageMouseDown = (e: any) => {
    if (tool === 'select') {
      if (e.target === e.target.getStage()) {
        setSelectedId(null);
      }
      return;
    }

    if (tool === 'eraser') return;

    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    if (!pos) return;
    const x = pos.x / zoom;
    const y = pos.y / zoom;

    isDrawingRef.current = true;
    const id = crypto.randomUUID();
    currentLineIdRef.current = id;
    const newLine: CanvasElement = {
      id,
      type: 'drawing',
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      rotation: 0,
      zIndex: maxZ + 1,
      properties: {
        points: [x, y],
        colour: strokeColour,
        strokeWidth: tool === 'highlighter' ? 14 : strokeWidth,
        opacity: tool === 'highlighter' ? 0.35 : 1,
      },
    };
    setElements((prev) => [...prev, newLine]);
  };

  const handleStageMouseMove = (e: any) => {
    if (!isDrawingRef.current || !currentLineIdRef.current) return;
    const stage = e.target.getStage();
    const pos = stage.getPointerPosition();
    if (!pos) return;
    const x = pos.x / zoom;
    const y = pos.y / zoom;

    setElements((prev) =>
      prev.map((el) =>
        el.id === currentLineIdRef.current
          ? {
              ...el,
              properties: {
                ...el.properties,
                points: [...(el.properties.points ?? []), x, y],
              },
            }
          : el,
      ),
    );
  };

  const handleStageMouseUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    currentLineIdRef.current = null;
    commitElements(elements, true);
  };

  const sortedElements = [...elements].sort((a, b) => a.zIndex - b.zIndex);

  const bgClass =
    background === 'dotted'
      ? 'bg-[radial-gradient(rgba(128,128,128,0.22)_1px,transparent_1px)] bg-[length:20px_20px]'
      : background === 'grid'
        ? 'bg-[linear-gradient(to_right,rgba(128,128,128,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(128,128,128,0.1)_1px,transparent_1px)] bg-[length:24px_24px]'
        : background === 'lined'
          ? 'bg-[linear-gradient(to_bottom,transparent_31px,var(--nexora-border,#E9E8E4)_32px)] bg-[length:100%_32px]'
          : '';

  return (
    <div className="flex flex-col h-full relative">
      {/* Canvas Toolbar */}
      <div
        role="toolbar"
        aria-label="Creative canvas toolbar"
        className="flex flex-wrap items-center gap-1 rounded-t-panel border border-border bg-surface px-3 py-2 shadow-sm"
      >
        <ToolButton
          title="Undo"
          onClick={handleUndo}
          disabled={history.length === 0}
        >
          <Undo2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          title="Redo"
          onClick={handleRedo}
          disabled={redoStack.length === 0}
        >
          <Redo2 className="h-4 w-4" />
        </ToolButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolButton
          title="Select & move"
          active={tool === 'select'}
          onClick={() => setTool('select')}
        >
          <MousePointer2 className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          title="Pen"
          active={tool === 'pen'}
          onClick={() => setTool('pen')}
        >
          <Pen className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          title="Highlighter"
          active={tool === 'highlighter'}
          onClick={() => setTool('highlighter')}
        >
          <Highlighter className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          title="Eraser"
          active={tool === 'eraser'}
          onClick={() => setTool('eraser')}
        >
          <Eraser className="h-4 w-4" />
        </ToolButton>

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        <ToolButton title="Add text box" onClick={addTextBox}>
          <Type className="h-4 w-4" />
        </ToolButton>
        <ToolButton title="Add sticky note" onClick={addStickyNote}>
          <StickyNote className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          title="Stickers"
          active={showStickers}
          onClick={() => setShowStickers((v) => !v)}
        >
          <Sticker className="h-4 w-4" />
        </ToolButton>
        <ToolButton title="Rectangle" onClick={() => addShape('rect')}>
          <Square className="h-4 w-4" />
        </ToolButton>
        <ToolButton title="Ellipse" onClick={() => addShape('ellipse')}>
          <Circle className="h-4 w-4" />
        </ToolButton>
        <ToolButton
          title="Upload image"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="h-4 w-4" />
        </ToolButton>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleImageFileChange}
        />

        <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

        {/* Colour Swatches */}
        <div className="flex items-center gap-1 px-1">
          {STROKE_COLOURS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Select colour ${c}`}
              onClick={() => setStrokeColour(c)}
              className={`h-4 w-4 rounded-full border ${
                strokeColour === c ? 'ring-2 ring-accent ring-offset-1' : 'border-border'
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <select
          aria-label="Stroke width"
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="h-7 rounded-control border border-border bg-bg px-1.5 text-[11px] text-text-primary focus:outline-none"
        >
          <option value={2}>Thin</option>
          <option value={4}>Medium</option>
          <option value={8}>Thick</option>
        </select>

        {/* Selected Element Controls */}
        {selectedElement && (
          <>
            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
            <ToolButton
              title="Bring forward"
              onClick={() =>
                updateElement(selectedElement.id, { zIndex: maxZ + 1 })
              }
            >
              <ArrowUp className="h-4 w-4" />
            </ToolButton>
            <ToolButton
              title="Send backward"
              onClick={() =>
                updateElement(selectedElement.id, {
                  zIndex: Math.max(0, selectedElement.zIndex - 1),
                })
              }
            >
              <ArrowDown className="h-4 w-4" />
            </ToolButton>
            <ToolButton
              title={selectedElement.locked ? 'Unlock' : 'Lock'}
              onClick={() =>
                updateElement(selectedElement.id, { locked: !selectedElement.locked })
              }
            >
              {selectedElement.locked ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Unlock className="h-4 w-4" />
              )}
            </ToolButton>
            <ToolButton
              title="Duplicate object"
              onClick={() =>
                addElement({
                  ...selectedElement,
                  x: selectedElement.x + 24,
                  y: selectedElement.y + 24,
                })
              }
            >
              <Copy className="h-4 w-4" />
            </ToolButton>
            <ToolButton
              title="Delete object"
              onClick={() => {
                commitElements(elements.filter((el) => el.id !== selectedElement.id));
                setSelectedId(null);
              }}
            >
              <Trash2 className="h-4 w-4 text-danger" />
            </ToolButton>
          </>
        )}

        <div className="flex-1" />

        <ToolButton
          title="Zoom out"
          onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
        >
          <ZoomOut className="h-4 w-4" />
        </ToolButton>
        <span className="text-xs text-text-secondary px-1">{Math.round(zoom * 100)}%</span>
        <ToolButton
          title="Zoom in"
          onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(1))))}
        >
          <ZoomIn className="h-4 w-4" />
        </ToolButton>
      </div>

      {/* Sticker Picker Popover */}
      {showStickers && (
        <div className="absolute left-4 top-14 z-20">
          <StickerPicker
            onSelect={(sticker) => {
              addElement({
                type: 'sticker',
                x: 180,
                y: 160,
                width: 80,
                height: 80,
                rotation: 0,
                properties: {
                  stickerEmoji: sticker.emoji,
                  stickerLabel: sticker.label,
                  fontSize: 48,
                },
              });
              setShowStickers(false);
            }}
            onClose={() => setShowStickers(false)}
          />
        </div>
      )}

      {/* Konva Canvas Stage */}
      <div
        className={`flex-1 overflow-auto border-x border-border bg-surface ${bgClass}`}
      >
        <Stage
          width={900}
          height={640}
          scaleX={zoom}
          scaleY={zoom}
          onMouseDown={handleStageMouseDown}
          onMouseMove={handleStageMouseMove}
          onMouseUp={handleStageMouseUp}
          onTouchStart={handleStageMouseDown}
          onTouchMove={handleStageMouseMove}
          onTouchEnd={handleStageMouseUp}
        >
          <Layer>
            {sortedElements.map((el) => {
              const isSelected = el.id === selectedId;
              const selectOrErase = () => {
                if (tool === 'eraser' && el.type === 'drawing') {
                  commitElements(elements.filter((item) => item.id !== el.id));
                  return;
                }
                setSelectedId(el.id);
              };

              if (el.type === 'drawing') {
                return (
                  <Line
                    key={el.id}
                    points={el.properties.points ?? []}
                    stroke={el.properties.colour ?? '#202127'}
                    strokeWidth={el.properties.strokeWidth ?? 3}
                    opacity={el.properties.opacity ?? 1}
                    tension={0.4}
                    lineCap="round"
                    lineJoin="round"
                    onClick={selectOrErase}
                    onTap={selectOrErase}
                  />
                );
              }

              if (el.type === 'sticky-note') {
                return (
                  <Group
                    key={el.id}
                    x={el.x}
                    y={el.y}
                    rotation={el.rotation}
                    draggable={tool === 'select' && !el.locked}
                    onClick={selectOrErase}
                    onTap={selectOrErase}
                    onDblClick={() => editElementText(el)}
                    onDragEnd={(e) =>
                      updateElement(el.id, { x: e.target.x(), y: e.target.y() })
                    }
                  >
                    <Rect
                      width={el.width}
                      height={el.height}
                      fill={el.properties.background ?? '#FEF3C7'}
                      cornerRadius={8}
                      shadowColor="rgba(0,0,0,0.12)"
                      shadowBlur={8}
                      shadowOffsetY={3}
                      stroke={isSelected ? '#7464D8' : 'rgba(0,0,0,0.08)'}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <Text
                      x={12}
                      y={12}
                      width={el.width - 24}
                      height={el.height - 24}
                      text={el.properties.text ?? ''}
                      fontSize={el.properties.fontSize ?? 15}
                      fill={el.properties.colour ?? '#202127'}
                    />
                  </Group>
                );
              }

              if (el.type === 'text') {
                return (
                  <Text
                    key={el.id}
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    text={el.properties.text ?? ''}
                    fontSize={el.properties.fontSize ?? 18}
                    fill={el.properties.colour ?? '#202127'}
                    draggable={tool === 'select' && !el.locked}
                    onClick={selectOrErase}
                    onTap={selectOrErase}
                    onDblClick={() => editElementText(el)}
                    onDragEnd={(e) =>
                      updateElement(el.id, { x: e.target.x(), y: e.target.y() })
                    }
                  />
                );
              }

              if (el.type === 'sticker') {
                return (
                  <Text
                    key={el.id}
                    x={el.x}
                    y={el.y}
                    text={el.properties.stickerEmoji ?? '⭐'}
                    fontSize={el.properties.fontSize ?? 48}
                    draggable={tool === 'select' && !el.locked}
                    onClick={selectOrErase}
                    onTap={selectOrErase}
                    onDragEnd={(e) =>
                      updateElement(el.id, { x: e.target.x(), y: e.target.y() })
                    }
                  />
                );
              }

              if (el.type === 'shape') {
                if (el.properties.shapeKind === 'ellipse') {
                  return (
                    <Ellipse
                      key={el.id}
                      x={el.x + el.width / 2}
                      y={el.y + el.height / 2}
                      radiusX={el.width / 2}
                      radiusY={el.height / 2}
                      fill={el.properties.background ?? 'transparent'}
                      stroke={isSelected ? '#7464D8' : el.properties.colour ?? '#202127'}
                      strokeWidth={el.properties.strokeWidth ?? 2}
                      draggable={tool === 'select' && !el.locked}
                      onClick={selectOrErase}
                      onTap={selectOrErase}
                      onDragEnd={(e) =>
                        updateElement(el.id, {
                          x: e.target.x() - el.width / 2,
                          y: e.target.y() - el.height / 2,
                        })
                      }
                    />
                  );
                }
                return (
                  <Rect
                    key={el.id}
                    x={el.x}
                    y={el.y}
                    width={el.width}
                    height={el.height}
                    fill={el.properties.background ?? 'transparent'}
                    stroke={isSelected ? '#7464D8' : el.properties.colour ?? '#202127'}
                    strokeWidth={el.properties.strokeWidth ?? 2}
                    cornerRadius={6}
                    draggable={tool === 'select' && !el.locked}
                    onClick={selectOrErase}
                    onTap={selectOrErase}
                    onDragEnd={(e) =>
                      updateElement(el.id, { x: e.target.x(), y: e.target.y() })
                    }
                  />
                );
              }

              if (el.type === 'image') {
                return (
                  <CanvasImageNode
                    key={el.id}
                    element={el}
                    isSelected={isSelected}
                    onSelect={selectOrErase}
                    onDragEnd={(x, y) => updateElement(el.id, { x, y })}
                  />
                );
              }

              return null;
            })}
          </Layer>
        </Stage>
      </div>

      {/* Footer Status Bar */}
      <div className="flex items-center justify-between rounded-b-panel border border-border bg-surface px-4 py-2 text-xs text-text-secondary">
        <span data-testid="canvas-object-count">
          {elements.length} {elements.length === 1 ? 'object' : 'objects'} on canvas
        </span>
        <div className="flex items-center gap-2" data-testid="save-status">
          {saveStatus === 'saving' && (
            <span className="inline-flex items-center gap-1.5 text-text-secondary">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Saving…
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="inline-flex items-center gap-1.5 text-success">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Saved
            </span>
          )}
          {saveStatus === 'offline' && (
            <span className="inline-flex items-center gap-1.5 text-danger">
              <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
              Offline
            </span>
          )}
          {saveStatus === 'error' && (
            <button
              type="button"
              onClick={onRetrySave}
              className="inline-flex items-center gap-1.5 text-danger hover:underline font-medium"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
