import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import { Table } from '@tiptap/extension-table';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import TableRow from '@tiptap/extension-table-row';
import TaskItem from '@tiptap/extension-task-item';
import TaskList from '@tiptap/extension-task-list';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import 'katex/dist/katex.min.css';
import { common, createLowlight } from 'lowlight';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  CheckSquare,
  CloudOff,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Quote,
  Redo2,
  RefreshCw,
  Sigma,
  Sparkles,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { SaveStatus } from '../../hooks/useNotebookPages';
import { CalloutExtension, MathBlockExtension } from './extensions';

const lowlight = createLowlight(common);

export type PageBackground = 'blank' | 'lined' | 'grid' | 'dotted' | 'cornell';

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: ReactNode;
}

function ToolbarButton({
  onClick,
  active = false,
  disabled = false,
  title,
  children,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active}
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

function ToolbarDivider() {
  return <span className="mx-1 h-4 w-px bg-border" aria-hidden="true" />;
}

export interface NotebookEditorProps {
  pageId: string;
  initialContent?: Record<string, any>;
  background?: PageBackground;
  saveStatus?: SaveStatus;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
  onRetrySave?: () => void;
  onChange?: (content: Record<string, any>) => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

const BACKGROUND_STYLES: Record<PageBackground, string> = {
  blank: 'bg-surface',
  lined:
    'bg-surface bg-[linear-gradient(to_bottom,transparent_31px,var(--nexora-border,#E9E8E4)_32px)] bg-[length:100%_32px]',
  grid: 'bg-surface bg-[linear-gradient(to_right,rgba(128,128,128,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(128,128,128,0.1)_1px,transparent_1px)] bg-[length:24px_24px]',
  dotted:
    'bg-surface bg-[radial-gradient(rgba(128,128,128,0.22)_1px,transparent_1px)] bg-[length:20px_20px]',
  cornell:
    'bg-surface bg-[linear-gradient(to_right,transparent_159px,rgba(212,91,98,0.45)_160px,transparent_161px),linear-gradient(to_bottom,transparent_31px,var(--nexora-border,#E9E8E4)_32px)] bg-[length:100%_100%,100%_32px]',
};

export function NotebookEditor({
  pageId,
  initialContent,
  background = 'blank',
  saveStatus = 'saved',
  focusMode = false,
  onToggleFocusMode,
  onRetrySave,
  onChange,
}: NotebookEditorProps) {
  const [wordCount, setWordCount] = useState(0);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          codeBlock: false,
          link: false,
          underline: false,
        }),
        Underline,
        TextStyle,
        Color,
        Highlight.configure({ multicolor: true }),
        Link.configure({ openOnClick: false }),
        TextAlign.configure({ types: ['heading', 'paragraph'] }),
        TaskList.configure({
          HTMLAttributes: { class: 'list-none pl-1 space-y-1' },
        }),
        TaskItem.configure({ nested: true }),
        Table.configure({ resizable: true }),
        TableRow,
        TableHeader,
        TableCell,
        CodeBlockLowlight.configure({ lowlight }),
        CalloutExtension,
        MathBlockExtension,
      ],
      content:
        initialContent && Object.keys(initialContent).length > 0
          ? initialContent
          : { type: 'doc', content: [{ type: 'paragraph' }] },
      editorProps: {
        attributes: {
          class:
            'nexora-prose min-h-[520px] focus:outline-none text-text-primary leading-relaxed text-[15px]',
        },
      },
      onCreate: ({ editor: ed }) => {
        setWordCount(countWords(ed.getText()));
      },
      onUpdate: ({ editor: ed }) => {
        setWordCount(countWords(ed.getText()));
        if (onChange) {
          onChange(ed.getJSON() as Record<string, any>);
        }
      },
    },
    [pageId],
  );

  useEffect(() => {
    if (!editor) return;
    setWordCount(countWords(editor.getText()));
  }, [editor, pageId]);

  if (!editor) {
    return (
      <div className="flex items-center justify-center py-20 text-sm text-text-secondary">
        Loading editor...
      </div>
    );
  }

  const readingMinutes = Math.max(1, Math.ceil(wordCount / 200));

  const insertMath = () => {
    const latex = window.prompt('Enter LaTeX equation:', '\\lim_{x \\to a} f(x) = L');
    if (latex && latex.trim()) {
      editor.chain().focus().insertMathBlock(latex.trim()).run();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Formatting Toolbar */}
      <div
        role="toolbar"
        aria-label="Document formatting toolbar"
        className="flex flex-wrap items-center gap-0.5 rounded-t-panel border border-border bg-surface px-3 py-2 shadow-sm"
      >
        <ToolbarButton
          title="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
        >
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
        >
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          title="Heading 1"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          active={editor.isActive('heading', { level: 1 })}
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Heading 2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          active={editor.isActive('heading', { level: 2 })}
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Heading 3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          active={editor.isActive('heading', { level: 3 })}
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          active={editor.isActive('bold')}
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          active={editor.isActive('italic')}
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Underline"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          active={editor.isActive('underline')}
        >
          <UnderlineIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Strikethrough"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          active={editor.isActive('strike')}
        >
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Highlight"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          active={editor.isActive('highlight')}
        >
          <Highlighter className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          title="Align left"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          active={editor.isActive({ textAlign: 'left' })}
        >
          <AlignLeft className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Align center"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          active={editor.isActive({ textAlign: 'center' })}
        >
          <AlignCenter className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Align right"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          active={editor.isActive({ textAlign: 'right' })}
        >
          <AlignRight className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          active={editor.isActive('bulletList')}
        >
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          active={editor.isActive('orderedList')}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Checklist"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          active={editor.isActive('taskList')}
        >
          <CheckSquare className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarDivider />

        <ToolbarButton
          title="Quote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          active={editor.isActive('blockquote')}
        >
          <Quote className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Callout"
          onClick={() => editor.chain().focus().toggleCallout().run()}
          active={editor.isActive('callout')}
        >
          <Sparkles className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Code block"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          active={editor.isActive('codeBlock')}
        >
          <Code2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Insert table"
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <TableIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Insert LaTeX equation" onClick={insertMath}>
          <Sigma className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Divider"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-4 w-4" />
        </ToolbarButton>

        {onToggleFocusMode && (
          <>
            <div className="flex-1" />
            <ToolbarButton
              title={focusMode ? 'Exit focus mode' : 'Focus mode'}
              onClick={onToggleFocusMode}
              active={focusMode}
            >
              {focusMode ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </ToolbarButton>
          </>
        )}
      </div>

      {/* Document Page Surface */}
      <div
        className={`flex-1 overflow-y-auto border-x border-border px-8 py-8 sm:px-12 sm:py-10 ${BACKGROUND_STYLES[background]}`}
      >
        <div className="mx-auto max-w-3xl">
          <EditorContent editor={editor} />
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="flex items-center justify-between rounded-b-panel border border-border bg-surface px-4 py-2 text-xs text-text-secondary">
        <div className="flex items-center gap-3">
          <span data-testid="word-count">
            {wordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{readingMinutes} min read</span>
        </div>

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
