import { useState } from 'react';

export interface StickerItem {
  emoji: string;
  label: string;
  category: 'academic' | 'arrows' | 'stars' | 'nature' | 'motivational';
}

export const STICKER_CATALOG: StickerItem[] = [
  { emoji: '💡', label: 'Key Idea', category: 'academic' },
  { emoji: '📌', label: 'Important', category: 'academic' },
  { emoji: '📚', label: 'Reference', category: 'academic' },
  { emoji: '🧪', label: 'Lab Note', category: 'academic' },
  { emoji: '📐', label: 'Formula', category: 'academic' },
  { emoji: '📝', label: 'Exam Tip', category: 'academic' },
  { emoji: '➡️', label: 'Next', category: 'arrows' },
  { emoji: '⬆️', label: 'Increase', category: 'arrows' },
  { emoji: '🔄', label: 'Cycle', category: 'arrows' },
  { emoji: '🎯', label: 'Goal', category: 'motivational' },
  { emoji: '✅', label: 'Done', category: 'motivational' },
  { emoji: '🔥', label: 'Focus', category: 'motivational' },
  { emoji: '⭐', label: 'Star', category: 'stars' },
  { emoji: '✨', label: 'Highlight', category: 'stars' },
  { emoji: '🌿', label: 'Calm', category: 'nature' },
  { emoji: '🌸', label: 'Bloom', category: 'nature' },
];

export function StickerPicker({
  onSelect,
  onClose,
}: {
  onSelect: (sticker: StickerItem) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = STICKER_CATALOG.filter((s) =>
    query.trim()
      ? s.label.toLowerCase().includes(query.trim().toLowerCase()) ||
        s.category.toLowerCase().includes(query.trim().toLowerCase())
      : true,
  );

  return (
    <div
      role="dialog"
      aria-label="Sticker library"
      className="w-64 rounded-panel border border-border bg-elevated p-3 shadow-lg space-y-2.5"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Stickers
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-text-secondary hover:text-text-primary"
        >
          Close
        </button>
      </div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search stickers..."
        className="w-full h-8 rounded-control border border-border bg-bg px-2.5 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
      />
      <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
        {filtered.map((sticker) => (
          <button
            key={sticker.label}
            type="button"
            title={sticker.label}
            onClick={() => onSelect(sticker)}
            className="flex flex-col items-center justify-center rounded-control p-2 hover:bg-bg transition-colors"
          >
            <span className="text-2xl leading-none">{sticker.emoji}</span>
            <span className="mt-1 text-[10px] text-text-secondary truncate w-full text-center">
              {sticker.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
