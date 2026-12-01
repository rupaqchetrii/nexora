import {
  ArrowRight,
  BookTemplate,
  Circle,
  ImagePlus,
  Minus,
  Shapes,
  Square,
  Star,
  Sticker,
  StickyNote,
  Trash2,
  Triangle,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { Asset, NoteTemplate } from '../../types/workspace';
import { STICKER_CATALOG } from '../canvas/StickerPicker';
import type { PageBackground } from '../editor/NotebookEditor';
import { Button } from '../ui/Button';

export type StudioAssetTab = 'stickers' | 'notes' | 'shapes' | 'templates' | 'uploads';

const STICKY_PRESETS = [
  { label: 'Warm Yellow', bg: '#FEF3C7', text: '#202127' },
  { label: 'Sky Blue', bg: '#DBEAFE', text: '#1E3A8A' },
  { label: 'Mint Green', bg: '#D1FAE5', text: '#065F46' },
  { label: 'Soft Rose', bg: '#FCE7F3', text: '#831843' },
  { label: 'Lavender', bg: '#EDE9FE', text: '#4C1D95' },
];

const SHAPE_ITEMS = [
  { kind: 'rect', label: 'Rectangle', icon: Square },
  { kind: 'ellipse', label: 'Circle', icon: Circle },
  { kind: 'triangle', label: 'Triangle', icon: Triangle },
  { kind: 'star', label: 'Star', icon: Star },
  { kind: 'arrow', label: 'Arrow', icon: ArrowRight },
  { kind: 'line', label: 'Line', icon: Minus },
] as const;

const BACKGROUND_OPTIONS: { value: PageBackground | 'cornell'; label: string }[] = [
  { value: 'blank', label: 'Blank' },
  { value: 'lined', label: 'Ruled' },
  { value: 'dotted', label: 'Dotted' },
  { value: 'grid', label: 'Graph' },
  { value: 'cornell', label: 'Cornell' },
];

export interface CreativeAssetStudioProps {
  activeTab: StudioAssetTab;
  onTabChange: (tab: StudioAssetTab) => void;
  background: PageBackground | 'cornell';
  onBackgroundChange: (bg: PageBackground | 'cornell') => void;
  templates: NoteTemplate[];
  assets: Asset[];
  onInsertSticker: (emoji: string, label: string) => void;
  onInsertStickyNote: (bg: string, colour: string) => void;
  onInsertShape: (shapeKind: 'rect' | 'ellipse' | 'triangle' | 'star' | 'arrow' | 'line') => void;
  onApplyTemplate: (template: NoteTemplate) => void;
  onUploadFile: (file: File) => void;
  onInsertAssetImage: (asset: Asset) => void;
  onDeleteAsset: (assetId: string) => void;
}

export function CreativeAssetStudio({
  activeTab,
  onTabChange,
  background,
  onBackgroundChange,
  templates,
  assets,
  onInsertSticker,
  onInsertStickyNote,
  onInsertShape,
  onApplyTemplate,
  onUploadFile,
  onInsertAssetImage,
  onDeleteAsset,
}: CreativeAssetStudioProps) {
  const [stickerQuery, setStickerQuery] = useState('');
  const [stickerCategory, setStickerCategory] = useState<string>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tabs: { id: StudioAssetTab; label: string; icon: typeof Sticker }[] = [
    { id: 'stickers', label: 'Stickers', icon: Sticker },
    { id: 'notes', label: 'Notes', icon: StickyNote },
    { id: 'shapes', label: 'Shapes', icon: Shapes },
    { id: 'templates', label: 'Templates', icon: BookTemplate },
    { id: 'uploads', label: 'Uploads', icon: Upload },
  ];

  const filteredStickers = STICKER_CATALOG.filter((s) => {
    const matchesCat = stickerCategory === 'all' || s.category === stickerCategory;
    const matchesQ = stickerQuery.trim()
      ? s.label.toLowerCase().includes(stickerQuery.trim().toLowerCase())
      : true;
    return matchesCat && matchesQ;
  });

  const startDrag = (e: React.DragEvent, payload: Record<string, unknown>) => {
    e.dataTransfer.setData('application/x-nexora-asset', JSON.stringify(payload));
  };

  return (
    <aside
      aria-label="Creative Asset Studio"
      className="w-72 shrink-0 border-l border-border bg-surface/85 backdrop-blur-md flex flex-col"
    >
      {/* Tabs Header */}
      <div className="grid grid-cols-5 border-b border-border px-1 pt-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`flex flex-col items-center gap-1 pb-2 text-[11px] font-medium border-b-2 transition-colors ${
                active
                  ? 'border-accent text-accent'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'stickers' && (
          <div className="space-y-3">
            <input
              type="search"
              value={stickerQuery}
              onChange={(e) => setStickerQuery(e.target.value)}
              placeholder="Search stickers..."
              className="w-full h-8 rounded-control border border-border bg-bg px-2.5 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <div className="flex flex-wrap gap-1">
              {['all', 'academic', 'arrows', 'stars', 'nature', 'motivational'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setStickerCategory(cat)}
                  className={`px-2 py-0.5 rounded-full text-[10px] capitalize transition-colors ${
                    stickerCategory === cat
                      ? 'bg-accent text-white'
                      : 'bg-bg text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {filteredStickers.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  draggable
                  onDragStart={(e) =>
                    startDrag(e, { kind: 'sticker', emoji: s.emoji, label: s.label })
                  }
                  onClick={() => onInsertSticker(s.emoji, s.label)}
                  title={`${s.label} (click or drag)`}
                  className="flex flex-col items-center justify-center rounded-control border border-transparent hover:border-border hover:bg-bg p-2 transition-all"
                >
                  <span className="text-2xl leading-none">{s.emoji}</span>
                  <span className="mt-1 text-[10px] text-text-secondary truncate w-full text-center">
                    {s.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-text-secondary">
              Click or drag a sticky note onto the canvas.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {STICKY_PRESETS.map((note) => (
                <button
                  key={note.label}
                  type="button"
                  draggable
                  onDragStart={(e) =>
                    startDrag(e, { kind: 'sticky-note', bg: note.bg, colour: note.text })
                  }
                  onClick={() => onInsertStickyNote(note.bg, note.text)}
                  className="h-20 rounded-panel border border-black/10 p-2.5 text-left shadow-sm hover:scale-[1.02] transition-transform flex flex-col justify-between"
                  style={{ backgroundColor: note.bg, color: note.text }}
                >
                  <span className="text-xs font-semibold">{note.label}</span>
                  <span className="text-[10px] opacity-75">Remember…</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'shapes' && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-text-secondary">
              Click or drag shapes onto the canvas.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {SHAPE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.kind}
                    type="button"
                    draggable
                    onDragStart={(e) => startDrag(e, { kind: 'shape', shapeKind: item.kind })}
                    onClick={() => onInsertShape(item.kind)}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-panel border border-border bg-bg/60 p-3 hover:border-accent/60 hover:bg-accent/5 transition-colors"
                  >
                    <Icon className="h-5 w-5 text-text-primary" aria-hidden="true" />
                    <span className="text-[11px] text-text-secondary">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="space-y-2.5">
            <p className="text-[11px] text-text-secondary">
              Apply a structured template to the current document page.
            </p>
            <div className="space-y-2">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onApplyTemplate(tpl)}
                  className="w-full text-left rounded-panel border border-border bg-bg/60 p-2.5 hover:border-accent/60 hover:bg-accent/5 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-primary truncate">
                      {tpl.name}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface text-accent shrink-0">
                      {tpl.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-text-secondary line-clamp-2">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'uploads' && (
          <div className="space-y-3">
            <Button
              size="sm"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              Upload image
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) onUploadFile(f);
              }}
            />

            {assets.length === 0 ? (
              <p className="text-xs text-text-secondary text-center py-6">
                No uploaded images yet. Upload JPEG, PNG, WebP, or SVG files.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    draggable
                    onDragStart={(e) =>
                      startDrag(e, {
                        kind: 'image',
                        imageUrl: asset.storage_path,
                        assetId: asset.id,
                      })
                    }
                    className="group relative rounded-control border border-border overflow-hidden bg-bg cursor-pointer"
                    onClick={() => onInsertAssetImage(asset)}
                  >
                    <img
                      src={asset.storage_path}
                      alt={asset.original_name}
                      className="h-20 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteAsset(asset.id);
                      }}
                      aria-label={`Delete ${asset.original_name}`}
                      className="absolute top-1 right-1 p-1 rounded bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Page Background Picker */}
      <div className="border-t border-border p-3 space-y-2">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
          Page Background
        </span>
        <div className="grid grid-cols-5 gap-1">
          {BACKGROUND_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onBackgroundChange(opt.value)}
              className={`py-1.5 rounded-control text-[10px] font-medium border transition-colors ${
                background === opt.value
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-bg text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
