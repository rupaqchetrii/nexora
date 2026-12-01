import { describe, expect, it } from 'vitest';
import type { Notebook, Page } from '../src/types/workspace';
import {
  buildHtmlExport,
  buildMarkdownExport,
  buildTextExport,
  tiptapToMarkdown,
} from '../src/utils/exportUtils';
import { SYSTEM_TEMPLATES } from '../src/utils/templateCatalog';

const sampleNotebook: Notebook = {
  id: 'nb-1',
  user_id: 'u-1',
  folder_id: null,
  title: 'Calculus Notes',
  description: 'Week 1',
  cover_path: '#7464D8',
  editor_mode: 'document',
  is_favourite: false,
  is_archived: false,
  last_opened_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const samplePage: Page = {
  id: 'pg-1',
  notebook_id: 'nb-1',
  page_number: 1,
  page_type: 'document',
  content: {
    type: 'doc',
    content: [
      { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Limits' }] },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Core ', marks: [{ type: 'bold' }] },
          { type: 'text', text: 'theorem' },
        ],
      },
      { type: 'mathBlock', attrs: { latex: 'E = mc^2' } },
    ],
  },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('Export Utilities & Templates', () => {
  it('converts Tiptap JSON to Markdown with headings, bold, and math', () => {
    const md = tiptapToMarkdown(samplePage.content);
    expect(md).toContain('# Limits');
    expect(md).toContain('**Core **theorem');
    expect(md).toContain('$$\nE = mc^2\n$$');
  });

  it('builds Markdown, Plain Text, and HTML exports for a notebook', () => {
    const md = buildMarkdownExport(sampleNotebook, [samplePage]);
    expect(md).toContain('# Calculus Notes');
    expect(md).toContain('## Page 1');

    const txt = buildTextExport(sampleNotebook, [samplePage]);
    expect(txt).toContain('Calculus Notes');
    expect(txt).toContain('Limits');

    const html = buildHtmlExport(sampleNotebook, [samplePage], {
      format: 'html',
      pageSize: 'A4',
      orientation: 'portrait',
      includeBackground: true,
      includePageNumbers: true,
      cleanAssignmentMode: false,
    });
    expect(html).toContain('<h1>Calculus Notes</h1>');
    expect(html).toContain('Page 1 of 1');
    expect(html).toContain('@page { size: A4 portrait;');
  });

  it('provides all 10 academic system templates', () => {
    expect(SYSTEM_TEMPLATES.length).toBe(10);
    expect(SYSTEM_TEMPLATES.some((t) => t.name === 'Cornell Notes')).toBe(true);
    expect(SYSTEM_TEMPLATES.some((t) => t.name === 'Formula Sheet')).toBe(true);
  });
});
