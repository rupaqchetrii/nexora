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
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Arrow,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  RegularPolygon,
  Stage,
  Star,
  Text,
  Transformer,
} from 'react-konva';
import type { SaveStatus } from '../../hooks/useNotebookPages';
import type { CanvasDocument, CanvasElement } from '../../types/workspace';
import type { PageBackground } from '../editor/NotebookEditor';
import { StickerPicker } from './StickerPicker';

type CanvasTool = 'select' | 'pen' | 'highlighter' | 'eraser';

const STROKE_COLOURS = ['#202127', '#7464D8', '#2E9D70', '#D45B62', '#C58A35', '#2563EB'];
const STICKY_COLOURS = ['#FEF3C7', '#DBEAFE', '#D1FAE5', '#FCE7F3', '#EDE9FE'];

export interface CreativeCanvasHandle {
  setTool: (tool: CanvasTool) => void;
  addTextBox: (x?: number, y?: number) => void;
  addStickyNote: (bg?: string, colour?: string, x?: number, y?: number) => void;
  addSticker: (emoji: string, label: string, x?: number, y?: number) => void;
  addShape: (
    shapeKind: 'rect' | 'ellipse' | 'triangle' | 'star' | 'arrow' | 'line',
    x?: number,
    y?: number,
  ) => void;
  addImageUrl: (imageUrl: string, assetId?: string, x?: number, y?: number) => void;
  triggerUpload: () => void;
  undo: () => void;
  redo: () => void;
  updateSelected: (patch: Partial<CanvasElement>) => void;
  bringForward: () => void;
  sendBackward: () => void;
  duplicateSelected: () => void;
  deleteSelected: () => void;
}

function CanvasImageNode({
  element,
  onSelect,
  onDragEnd,
  registerRef,
}: {
  element: CanvasElement;
  onSelect: () => void;
  onDragEnd: (x: number, y: number) => void;
  registerRef: (id: string, node: any) => void;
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
      ref={(node) => registerRef(element.id, node)}
      image={img}
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      rotation={element.rotation}
      opacity={element.properties.opacity ?? 1}
      draggable={!element.locked}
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
  zoom?: number;
  hideBuiltInToolbar?: boolean;
  onRetrySave?: () => void;
  onUploadImage?: (file: File) => Promise<string>;
  onChange?: (doc: CanvasDocument) => void;
  onSelectionChange?: (element: CanvasElement | null) => void;
  onToolChange?: (tool: CanvasTool) => void;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
}

function parseCanvasElements(content?: Record<string, any>): CanvasElement[] {
  if (content && Array.isArray(content.elements)) {
    return content.elements as CanvasElement[];
  }
  return [];
}

export const CreativeCanvas = forwardRef<CreativeCanvasHandle, CreativeCanvasProps>(
  function CreativeCanvas(
    {
      pageId,
      initialContent,
      background = 'blank',
      saveStatus = 'saved',
      zoom: externalZoom,
      hideBuiltInToolbar = false,
      onRetrySave,
      onUploadImage,
      onChange,
      onSelectionChange,
      onToolChange,
      onHistoryChange,
    },
    ref,
  ) {
    const [elements, setElements] = useState<CanvasElement[]>(() =>
      parseCanvasElements(initialContent),
    );
    const [history, setHistory] = useState<CanvasElement[][]>([]);
    const [redoStack, setRedoStack] = useState<CanvasElement[][]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingText, setEditingText] = useState('');
    const [tool, setToolState] = useState<CanvasTool>('select');
    const [strokeColour, setStrokeColour] = useState(STROKE_COLOURS[0]);
    const [strokeWidth, setStrokeWidth] = useState(3);
    const [internalZoom, setInternalZoom] = useState(1);
    const [showStickers, setShowStickers] = useState(false);

    const zoom = externalZoom ?? internalZoom;

    const isDrawingRef = useRef(false);
    const currentLineIdRef = useRef<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const transformerRef = useRef<any>(null);
    const nodeRefs = useRef<Map<string, any>>(new Map());
    const containerRef = useRef<HTMLDivElement | null>(null);

    const registerRef = (id: string, node: any) => {
      if (node) nodeRefs.current.set(id, node);
      else nodeRefs.current.delete(id);
    };

    useEffect(() => {
      setElements(parseCanvasElements(initialContent));
      setSelectedId(null);
      setEditingId(null);
      setHistory([]);
      setRedoStack([]);
    }, [pageId]);

    const selectedElement = elements.find((el) => el.id === selectedId) ?? null;

    useEffect(() => {
      onSelectionChange?.(selectedElement);
    }, [selectedElement, onSelectionChange]);

    useEffect(() => {
      onHistoryChange?.(history.length > 0, redoStack.length > 0);
    }, [history.length, redoStack.length, onHistoryChange]);

    useEffect(() => {
      const tr = transformerRef.current;
      if (!tr) return;
      const node = selectedId ? nodeRefs.current.get(selectedId) : null;
      if (node && selectedElement && !selectedElement.locked && selectedElement.type !== 'drawing') {
        tr.nodes([node]);
      } else {
        tr.nodes([]);
      }
      tr.getLayer()?.batchDraw();
    }, [selectedId, selectedElement, elements]);

    const setTool = (next: CanvasTool) => {
      setToolState(next);
      onToolChange?.(next);
    };

    const commitElements = (next: CanvasElement[], pushHistory = true) => {
      if (pushHistory) {
        setHistory((prev) => [...prev.slice(-29), elements]);
        setRedoStack([]);
      }
      setElements(next);
      onChange?.({ schemaVersion: 1, elements: next });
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

    const addTextBox = (x = 120, y = 120) => {
      addElement({
        type: 'text',
        x,
        y,
        width: 240,
        height: 60,
        rotation: 0,
        properties: {
          text: 'Double-click to edit text',
          fontSize: 18,
          colour: '#202127',
        },
      });
    };

    const addStickyNote = (bg?: string, colour = '#202127', x?: number, y?: number) => {
      const resolvedBg = bg ?? STICKY_COLOURS[elements.length % STICKY_COLOURS.length];
      addElement({
        type: 'sticky-note',
        x: x ?? 120 + (elements.length % 4) * 24,
        y: y ?? 120 + (elements.length % 4) * 24,
        width: 200,
        height: 150,
        rotation: 0,
        properties: {
          text: 'Sticky note…',
          fontSize: 15,
          colour,
          background: resolvedBg,
        },
      });
    };

    const addSticker = (emoji: string, label: string, x = 180, y = 160) => {
      addElement({
        type: 'sticker',
        x,
        y,
        width: 80,
        height: 80,
        rotation: 0,
        properties: {
          stickerEmoji: emoji,
          stickerLabel: label,
          fontSize: 48,
        },
      });
    };

    const addShape = (
      shapeKind: 'rect' | 'ellipse' | 'triangle' | 'star' | 'arrow' | 'line',
      x = 160,
      y = 140,
    ) => {
      addElement({
        type: 'shape',
        x,
        y,
        width: shapeKind === 'line' || shapeKind === 'arrow' ? 160 : 130,
        height: shapeKind === 'line' || shapeKind === 'arrow' ? 24 : 100,
        rotation: 0,
        properties: {
          shapeKind,
          colour: strokeColour,
          strokeWidth: 2,
          background: 'rgba(116, 100, 216, 0.12)',
        },
      });
    };

    const addImageUrl = (imageUrl: string, assetId?: string, x = 140, y = 120) => {
      addElement({
        type: 'image',
        x,
        y,
        width: 240,
        height: 180,
        rotation: 0,
        assetId: assetId ?? null,
        properties: { imageUrl, opacity: 1 },
      });
    };

    const updateElement = (id: string, patch: Partial<CanvasElement>) => {
      const next = elements.map((el) => (el.id === id ? { ...el, ...patch } : el));
      commitElements(next);
    };

    useImperativeHandle(ref, () => ({
      setTool,
      addTextBox,
      addStickyNote,
      addSticker,
      addShape,
      addImageUrl,
      triggerUpload: () => fileInputRef.current?.click(),
      undo: handleUndo,
      redo: handleRedo,
      updateSelected: (patch) => {
        if (selectedId) updateElement(selectedId, patch);
      },
      bringForward: () => {
        if (selectedElement) updateElement(selectedElement.id, { zIndex: maxZ + 1 });
      },
      sendBackward: () => {
        if (selectedElement) {
          updateElement(selectedElement.id, { zIndex: Math.max(0, selectedElement.zIndex - 1) });
        }
      },
      duplicateSelected: () => {
        if (selectedElement) {
          addElement({
            ...selectedElement,
            x: selectedElement.x + 24,
            y: selectedElement.y + 24,
          });
        }
      },
      deleteSelected: () => {
        if (selectedElement) {
          commitElements(elements.filter((el) => el.id !== selectedElement.id));
          setSelectedId(null);
        }
      },
    }));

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
      addImageUrl(imageUrl);
    };

    const startInlineEdit = (el: CanvasElement) => {
      if (el.locked) return;
      setEditingId(el.id);
      setEditingText(el.properties.text ?? '');
    };

    const commitInlineEdit = () => {
      if (!editingId) return;
      const target = elements.find((el) => el.id === editingId);
      if (target) {
        updateElement(editingId, {
          properties: { ...target.properties, text: editingText },
        });
      }
      setEditingId(null);
    };

    const handleDropAsset = (e: React.DragEvent) => {
      const raw = e.dataTransfer.getData('application/x-nexora-asset');
      if (!raw) return;
      e.preventDefault();
      const rect = containerRef.current?.getBoundingClientRect();
      const x = rect ? Math.max(20, (e.clientX - rect.left) / zoom - 60) : 140;
      const y = rect ? Math.max(20, (e.clientY - rect.top) / zoom - 40) : 140;

      try {
        const payload = JSON.parse(raw);
        if (payload.kind === 'sticker') {
          addSticker(payload.emoji, payload.label, x, y);
        } else if (payload.kind === 'sticky-note') {
          addStickyNote(payload.bg, payload.colour, x, y);
        } else if (payload.kind === 'shape') {
          addShape(payload.shapeKind, x, y);
        } else if (payload.kind === 'image') {
          addImageUrl(payload.imageUrl, payload.assetId, x, y);
        }
      } catch {
        // ignore invalid drag payload
      }
    };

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
    const editingElement = editingId ? elements.find((e) => e.id === editingId) ?? null : null;

    const bgClass =
      background === 'dotted'
        ? 'bg-[radial-gradient(rgba(128,128,128,0.22)_1px,transparent_1px)] bg-[length:20px_20px]'
        : background === 'grid'
          ? 'bg-[linear-gradient(to_right,rgba(128,128,128,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(128,128,128,0.1)_1px,transparent_1px)] bg-[length:24px_24px]'
          : background === 'lined'
            ? 'bg-[linear-gradient(to_bottom,transparent_31px,var(--nexora-border,#E9E8E4)_32px)] bg-[length:100%_32px]'
            : background === 'cornell'
              ? 'bg-[linear-gradient(to_right,transparent_159px,rgba(212,91,98,0.45)_160px,transparent_161px),linear-gradient(to_bottom,transparent_31px,var(--nexora-border,#E9E8E4)_32px)] bg-[length:100%_100%,100%_32px]'
              : '';

    return (
      <div className="flex flex-col h-full relative">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleImageFileChange}
        />

        {!hideBuiltInToolbar && (
          <div
            role="toolbar"
            aria-label="Creative canvas toolbar"
            className="flex flex-wrap items-center gap-1 rounded-t-panel border border-border bg-surface px-3 py-2 shadow-sm"
          >
            <ToolButton title="Undo" onClick={handleUndo} disabled={history.length === 0}>
              <Undo2 className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Redo" onClick={handleRedo} disabled={redoStack.length === 0}>
              <Redo2 className="h-4 w-4" />
            </ToolButton>

            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

            <ToolButton title="Select & move" active={tool === 'select'} onClick={() => setTool('select')}>
              <MousePointer2 className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Pen" active={tool === 'pen'} onClick={() => setTool('pen')}>
              <Pen className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Highlighter" active={tool === 'highlighter'} onClick={() => setTool('highlighter')}>
              <Highlighter className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Eraser" active={tool === 'eraser'} onClick={() => setTool('eraser')}>
              <Eraser className="h-4 w-4" />
            </ToolButton>

            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

            <ToolButton title="Add text box" onClick={() => addTextBox()}>
              <Type className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Add sticky note" onClick={() => addStickyNote()}>
              <StickyNote className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Stickers" active={showStickers} onClick={() => setShowStickers((v) => !v)}>
              <Sticker className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Rectangle" onClick={() => addShape('rect')}>
              <Square className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Ellipse" onClick={() => addShape('ellipse')}>
              <Circle className="h-4 w-4" />
            </ToolButton>
            <ToolButton title="Upload image" onClick={() => fileInputRef.current?.click()}>
              <ImagePlus className="h-4 w-4" />
            </ToolButton>

            <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />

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

            {selectedElement && (
              <>
                <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />
                <ToolButton
                  title="Bring forward"
                  onClick={() => updateElement(selectedElement.id, { zIndex: maxZ + 1 })}
                >
                  <ArrowUp className="h-4 w-4" />
                </ToolButton>
                <ToolButton
                  title="Send backward"
                  onClick={() =>
                    updateElement(selectedElement.id, { zIndex: Math.max(0, selectedElement.zIndex - 1) })
                  }
                >
                  <ArrowDown className="h-4 w-4" />
                </ToolButton>
                <ToolButton
                  title={selectedElement.locked ? 'Unlock' : 'Lock'}
                  onClick={() => updateElement(selectedElement.id, { locked: !selectedElement.locked })}
                >
                  {selectedElement.locked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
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
              onClick={() => setInternalZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(1))))}
            >
              <ZoomOut className="h-4 w-4" />
            </ToolButton>
            <span className="text-xs text-text-secondary px-1">{Math.round(zoom * 100)}%</span>
            <ToolButton
              title="Zoom in"
              onClick={() => setInternalZoom((z) => Math.min(2, Number((z + 0.1).toFixed(1))))}
            >
              <ZoomIn className="h-4 w-4" />
            </ToolButton>
          </div>
        )}

        {showStickers && (
          <div className="absolute left-4 top-14 z-20">
            <StickerPicker
              onSelect={(sticker) => {
                addSticker(sticker.emoji, sticker.label);
                setShowStickers(false);
              }}
              onClose={() => setShowStickers(false)}
            />
          </div>
        )}

        {/* Konva Canvas Stage + Drag-Drop Target */}
        <div
          ref={containerRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDropAsset}
          className={`relative flex-1 overflow-auto border-x border-border bg-surface ${bgClass} ${
            hideBuiltInToolbar ? 'rounded-t-panel border-t' : ''
          }`}
        >
          <Stage
            width={920}
            height={660}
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
                      ref={(node) => registerRef(el.id, node)}
                      x={el.x}
                      y={el.y}
                      rotation={el.rotation}
                      draggable={tool === 'select' && !el.locked}
                      onClick={selectOrErase}
                      onTap={selectOrErase}
                      onDblClick={() => startInlineEdit(el)}
                      onDragEnd={(e) => updateElement(el.id, { x: e.target.x(), y: e.target.y() })}
                      onTransformEnd={(e) => {
                        const node = e.target;
                        updateElement(el.id, {
                          x: node.x(),
                          y: node.y(),
                          rotation: node.rotation(),
                        });
                      }}
                    >
                      <Rect
                        width={el.width}
                        height={el.height}
                        fill={el.properties.background ?? '#FEF3C7'}
                        cornerRadius={10}
                        shadowColor="rgba(0,0,0,0.12)"
                        shadowBlur={10}
                        shadowOffsetY={4}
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
                      ref={(node) => registerRef(el.id, node)}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      rotation={el.rotation}
                      text={el.properties.text ?? ''}
                      fontSize={el.properties.fontSize ?? 18}
                      fill={el.properties.colour ?? '#202127'}
                      draggable={tool === 'select' && !el.locked}
                      onClick={selectOrErase}
                      onTap={selectOrErase}
                      onDblClick={() => startInlineEdit(el)}
                      onDragEnd={(e) => updateElement(el.id, { x: e.target.x(), y: e.target.y() })}
                    />
                  );
                }

                if (el.type === 'sticker') {
                  return (
                    <Text
                      key={el.id}
                      ref={(node) => registerRef(el.id, node)}
                      x={el.x}
                      y={el.y}
                      rotation={el.rotation}
                      text={el.properties.stickerEmoji ?? '⭐'}
                      fontSize={el.properties.fontSize ?? 48}
                      draggable={tool === 'select' && !el.locked}
                      onClick={selectOrErase}
                      onTap={selectOrErase}
                      onDragEnd={(e) => updateElement(el.id, { x: e.target.x(), y: e.target.y() })}
                    />
                  );
                }

                if (el.type === 'shape') {
                  const kind = el.properties.shapeKind ?? 'rect';
                  if (kind === 'ellipse') {
                    return (
                      <Ellipse
                        key={el.id}
                        ref={(node) => registerRef(el.id, node)}
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        radiusX={el.width / 2}
                        radiusY={el.height / 2}
                        rotation={el.rotation}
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
                  if (kind === 'triangle') {
                    return (
                      <RegularPolygon
                        key={el.id}
                        ref={(node) => registerRef(el.id, node)}
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        sides={3}
                        radius={Math.min(el.width, el.height) / 2}
                        rotation={el.rotation}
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
                  if (kind === 'star') {
                    return (
                      <Star
                        key={el.id}
                        ref={(node) => registerRef(el.id, node)}
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        numPoints={5}
                        innerRadius={Math.min(el.width, el.height) / 4}
                        outerRadius={Math.min(el.width, el.height) / 2}
                        rotation={el.rotation}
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
                  if (kind === 'arrow') {
                    return (
                      <Arrow
                        key={el.id}
                        ref={(node) => registerRef(el.id, node)}
                        x={el.x}
                        y={el.y}
                        points={[0, 12, el.width, 12]}
                        stroke={isSelected ? '#7464D8' : el.properties.colour ?? '#202127'}
                        fill={isSelected ? '#7464D8' : el.properties.colour ?? '#202127'}
                        strokeWidth={el.properties.strokeWidth ?? 3}
                        draggable={tool === 'select' && !el.locked}
                        onClick={selectOrErase}
                        onTap={selectOrErase}
                        onDragEnd={(e) => updateElement(el.id, { x: e.target.x(), y: e.target.y() })}
                      />
                    );
                  }
                  if (kind === 'line') {
                    return (
                      <Line
                        key={el.id}
                        ref={(node) => registerRef(el.id, node)}
                        x={el.x}
                        y={el.y}
                        points={[0, 12, el.width, 12]}
                        stroke={isSelected ? '#7464D8' : el.properties.colour ?? '#202127'}
                        strokeWidth={el.properties.strokeWidth ?? 3}
                        draggable={tool === 'select' && !el.locked}
                        onClick={selectOrErase}
                        onTap={selectOrErase}
                        onDragEnd={(e) => updateElement(el.id, { x: e.target.x(), y: e.target.y() })}
                      />
                    );
                  }
                  return (
                    <Rect
                      key={el.id}
                      ref={(node) => registerRef(el.id, node)}
                      x={el.x}
                      y={el.y}
                      width={el.width}
                      height={el.height}
                      rotation={el.rotation}
                      fill={el.properties.background ?? 'transparent'}
                      stroke={isSelected ? '#7464D8' : el.properties.colour ?? '#202127'}
                      strokeWidth={el.properties.strokeWidth ?? 2}
                      cornerRadius={6}
                      draggable={tool === 'select' && !el.locked}
                      onClick={selectOrErase}
                      onTap={selectOrErase}
                      onDragEnd={(e) => updateElement(el.id, { x: e.target.x(), y: e.target.y() })}
                    />
                  );
                }

                if (el.type === 'image') {
                  return (
                    <CanvasImageNode
                      key={el.id}
                      element={el}
                      onSelect={selectOrErase}
                      onDragEnd={(x, y) => updateElement(el.id, { x, y })}
                      registerRef={registerRef}
                    />
                  );
                }

                return null;
              })}
              <Transformer ref={transformerRef} rotateEnabled={true} />
            </Layer>
          </Stage>

          {/* Inline Text / Sticky Note Editing Overlay */}
          {editingElement && (
            <textarea
              autoFocus
              aria-label="Edit canvas text"
              value={editingText}
              onChange={(e) => setEditingText(e.target.value)}
              onBlur={commitInlineEdit}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingId(null);
              }}
              style={{
                position: 'absolute',
                left: editingElement.x * zoom + 10,
                top: editingElement.y * zoom + 10,
                width: Math.max(160, editingElement.width * zoom - 20),
                height: Math.max(60, editingElement.height * zoom - 20),
                background: editingElement.properties.background ?? '#FFFFFF',
                color: editingElement.properties.colour ?? '#202127',
              }}
              className="z-30 rounded-control border-2 border-accent p-2 text-sm shadow-lg focus:outline-none resize-none"
            />
          )}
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
                Saved just now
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
  },
);
