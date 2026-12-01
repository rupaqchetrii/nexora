import type { CanvasElement, Notebook, Page } from '../types/workspace';

export type ExportFormat = 'pdf' | 'markdown' | 'html' | 'txt' | 'json';

export interface ExportOptions {
  format: ExportFormat;
  pageSize: 'A4' | 'A5' | 'Letter';
  orientation: 'portrait' | 'landscape';
  includeBackground: boolean;
  includePageNumbers: boolean;
  cleanAssignmentMode: boolean;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractInlineText(nodes: any[] | undefined, mode: 'markdown' | 'html' | 'txt'): string {
  if (!Array.isArray(nodes)) return '';
  return nodes
    .map((node) => {
      if (node.type === 'text') {
        let text = String(node.text ?? '');
        if (mode === 'html') text = escapeHtml(text);
        const marks: any[] = Array.isArray(node.marks) ? node.marks : [];
        for (const mark of marks) {
          if (mark.type === 'bold') {
            text = mode === 'markdown' ? `**${text}**` : mode === 'html' ? `<strong>${text}</strong>` : text;
          } else if (mark.type === 'italic') {
            text = mode === 'markdown' ? `*${text}*` : mode === 'html' ? `<em>${text}</em>` : text;
          } else if (mark.type === 'underline' && mode === 'html') {
            text = `<u>${text}</u>`;
          } else if (mark.type === 'strike') {
            text = mode === 'markdown' ? `~~${text}~~` : mode === 'html' ? `<s>${text}</s>` : text;
          } else if (mark.type === 'code') {
            text = mode === 'markdown' ? `\`${text}\`` : mode === 'html' ? `<code>${text}</code>` : text;
          }
        }
        return text;
      }
      if (node.type === 'hardBreak') return mode === 'html' ? '<br />' : '\n';
      return '';
    })
    .join('');
}

export function tiptapToMarkdown(doc: Record<string, any> | undefined): string {
  const blocks: any[] = Array.isArray(doc?.content) ? doc.content : [];
  return blocks
    .map((node) => {
      switch (node.type) {
        case 'heading': {
          const level = Math.min(4, Math.max(1, Number(node.attrs?.level ?? 1)));
          return `${'#'.repeat(level)} ${extractInlineText(node.content, 'markdown')}`;
        }
        case 'paragraph':
          return extractInlineText(node.content, 'markdown');
        case 'bulletList':
          return (node.content ?? [])
            .map((li: any) => `- ${tiptapToMarkdown({ content: li.content }).replace(/\n+/g, ' ')}`)
            .join('\n');
        case 'orderedList':
          return (node.content ?? [])
            .map(
              (li: any, idx: number) =>
                `${idx + 1}. ${tiptapToMarkdown({ content: li.content }).replace(/\n+/g, ' ')}`,
            )
            .join('\n');
        case 'taskList':
          return (node.content ?? [])
            .map((li: any) => {
              const checked = Boolean(li.attrs?.checked);
              return `- [${checked ? 'x' : ' '}] ${tiptapToMarkdown({ content: li.content }).replace(/\n+/g, ' ')}`;
            })
            .join('\n');
        case 'blockquote':
          return tiptapToMarkdown({ content: node.content })
            .split('\n')
            .map((line) => `> ${line}`)
            .join('\n');
        case 'callout':
          return `> **Note:** ${tiptapToMarkdown({ content: node.content }).replace(/\n+/g, ' ')}`;
        case 'codeBlock': {
          const code = (node.content ?? []).map((c: any) => c.text ?? '').join('');
          return `\`\`\`\n${code}\n\`\`\``;
        }
        case 'mathBlock':
          return `$$\n${String(node.attrs?.latex ?? '')}\n$$`;
        case 'horizontalRule':
          return '---';
        case 'table': {
          const rows: any[] = node.content ?? [];
          return rows
            .map((row: any, rIdx: number) => {
              const cells = (row.content ?? []).map((cell: any) =>
                tiptapToMarkdown({ content: cell.content }).replace(/\n+/g, ' ').trim(),
              );
              const line = `| ${cells.join(' | ')} |`;
              if (rIdx === 0) {
                const sep = `| ${cells.map(() => '---').join(' | ')} |`;
                return `${line}\n${sep}`;
              }
              return line;
            })
            .join('\n');
        }
        default:
          return '';
      }
    })
    .filter((s) => s.length > 0)
    .join('\n\n');
}

export function tiptapToPlainText(doc: Record<string, any> | undefined): string {
  const blocks: any[] = Array.isArray(doc?.content) ? doc.content : [];
  return blocks
    .map((node) => {
      if (node.type === 'heading' || node.type === 'paragraph') {
        return extractInlineText(node.content, 'txt');
      }
      if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
        return (node.content ?? [])
          .map((li: any) => `• ${tiptapToPlainText({ content: li.content }).trim()}`)
          .join('\n');
      }
      if (node.type === 'mathBlock') {
        return String(node.attrs?.latex ?? '');
      }
      if (node.type === 'codeBlock') {
        return (node.content ?? []).map((c: any) => c.text ?? '').join('');
      }
      if (node.content) {
        return tiptapToPlainText({ content: node.content });
      }
      return '';
    })
    .filter((s) => s.length > 0)
    .join('\n\n');
}

export function tiptapToHtml(doc: Record<string, any> | undefined): string {
  const blocks: any[] = Array.isArray(doc?.content) ? doc.content : [];
  return blocks
    .map((node) => {
      switch (node.type) {
        case 'heading': {
          const level = Math.min(4, Math.max(1, Number(node.attrs?.level ?? 1)));
          return `<h${level}>${extractInlineText(node.content, 'html')}</h${level}>`;
        }
        case 'paragraph':
          return `<p>${extractInlineText(node.content, 'html')}</p>`;
        case 'bulletList':
          return `<ul>${(node.content ?? []).map((li: any) => `<li>${tiptapToHtml({ content: li.content })}</li>`).join('')}</ul>`;
        case 'orderedList':
          return `<ol>${(node.content ?? []).map((li: any) => `<li>${tiptapToHtml({ content: li.content })}</li>`).join('')}</ol>`;
        case 'taskList':
          return `<ul style="list-style:none;padding-left:0">${(node.content ?? [])
            .map(
              (li: any) =>
                `<li>${li.attrs?.checked ? '☑' : '☐'} ${tiptapToPlainText({ content: li.content })}</li>`,
            )
            .join('')}</ul>`;
        case 'blockquote':
          return `<blockquote>${tiptapToHtml({ content: node.content })}</blockquote>`;
        case 'callout':
          return `<div style="border-left:3px solid #7464d8;padding:8px 12px;background:#f7f7f5;margin:8px 0">${tiptapToHtml({ content: node.content })}</div>`;
        case 'codeBlock': {
          const code = escapeHtml((node.content ?? []).map((c: any) => c.text ?? '').join(''));
          return `<pre><code>${code}</code></pre>`;
        }
        case 'mathBlock':
          return `<pre style="text-align:center">${escapeHtml(String(node.attrs?.latex ?? ''))}</pre>`;
        case 'horizontalRule':
          return '<hr />';
        case 'table':
          return `<table>${(node.content ?? [])
            .map(
              (row: any) =>
                `<tr>${(row.content ?? [])
                  .map((cell: any) =>
                    cell.type === 'tableHeader'
                      ? `<th>${tiptapToHtml({ content: cell.content })}</th>`
                      : `<td>${tiptapToHtml({ content: cell.content })}</td>`,
                  )
                  .join('')}</tr>`,
            )
            .join('')}</table>`;
        default:
          return '';
      }
    })
    .join('\n');
}

function canvasElementsToSummary(elements: CanvasElement[]): string {
  if (elements.length === 0) return '(Empty canvas page)';
  return elements
    .filter((el) => el.type === 'text' || el.type === 'sticky-note' || el.type === 'sticker')
    .map((el) => {
      if (el.type === 'sticker') return `${el.properties.stickerEmoji ?? ''} ${el.properties.stickerLabel ?? ''}`.trim();
      return el.properties.text ?? '';
    })
    .filter(Boolean)
    .join('\n\n');
}

export function buildMarkdownExport(notebook: Notebook, pages: Page[]): string {
  const sections = pages.map((page, idx) => {
    if ((page.page_type ?? notebook.editor_mode) === 'canvas') {
      const elements: CanvasElement[] = Array.isArray(page.content?.elements)
        ? page.content.elements
        : [];
      return `## Page ${idx + 1} (Creative Canvas)\n\n> *Note: Canvas drawings and freeform positioning are omitted in Markdown export.*\n\n${canvasElementsToSummary(elements)}`;
    }
    return `## Page ${idx + 1}\n\n${tiptapToMarkdown(page.content)}`;
  });

  return `# ${notebook.title}\n\n${notebook.description ? `_${notebook.description}_\n\n` : ''}${sections.join('\n\n---\n\n')}`;
}

export function buildTextExport(notebook: Notebook, pages: Page[]): string {
  const sections = pages.map((page, idx) => {
    if ((page.page_type ?? notebook.editor_mode) === 'canvas') {
      const elements: CanvasElement[] = Array.isArray(page.content?.elements)
        ? page.content.elements
        : [];
      return `--- Page ${idx + 1} (Canvas) ---\n${canvasElementsToSummary(elements)}`;
    }
    return `--- Page ${idx + 1} ---\n${tiptapToPlainText(page.content)}`;
  });
  return `${notebook.title}\n${'='.repeat(notebook.title.length)}\n\n${sections.join('\n\n')}`;
}

export function buildHtmlExport(notebook: Notebook, pages: Page[], options: ExportOptions): string {
  const body = pages
    .map((page, idx) => {
      const isCanvas = (page.page_type ?? notebook.editor_mode) === 'canvas';
      const inner = isCanvas
        ? `<p><em>Canvas page (${(page.content?.elements ?? []).length} objects)</em></p><pre>${escapeHtml(
            canvasElementsToSummary(page.content?.elements ?? []),
          )}</pre>`
        : tiptapToHtml(page.content);
      const footer = options.includePageNumbers
        ? `<footer style="margin-top:24px;font-size:12px;color:#777">Page ${idx + 1} of ${pages.length}</footer>`
        : '';
      return `<section class="page" style="page-break-after:always;padding:24px 0">${inner}${footer}</section>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(notebook.title)}</title>
<style>
  @page { size: ${options.pageSize} ${options.orientation}; margin: 20mm; }
  body { font-family: Inter, system-ui, sans-serif; color: #202127; max-width: 780px; margin: 0 auto; padding: 32px; line-height: 1.6; }
  h1,h2,h3 { margin-top: 1.2em; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  th, td { border: 1px solid #e9e8e4; padding: 8px; text-align: left; }
  pre { background: #f7f7f5; padding: 12px; border-radius: 6px; overflow-x: auto; }
  blockquote { border-left: 3px solid #7464d8; padding-left: 12px; color: #555; }
</style>
</head>
<body>
${options.cleanAssignmentMode ? '' : `<h1>${escapeHtml(notebook.title)}</h1>`}
${body}
</body>
</html>`;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function runNotebookExport(notebook: Notebook, pages: Page[], options: ExportOptions) {
  const slug = notebook.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'notebook';

  if (options.format === 'markdown') {
    triggerFileDownload(`${slug}.md`, buildMarkdownExport(notebook, pages), 'text/markdown;charset=utf-8');
  } else if (options.format === 'txt') {
    triggerFileDownload(`${slug}.txt`, buildTextExport(notebook, pages), 'text/plain;charset=utf-8');
  } else if (options.format === 'html') {
    triggerFileDownload(`${slug}.html`, buildHtmlExport(notebook, pages, options), 'text/html;charset=utf-8');
  } else if (options.format === 'json') {
    const payload = JSON.stringify({ schemaVersion: 1, notebook, pages }, null, 2);
    triggerFileDownload(`${slug}-backup.json`, payload, 'application/json;charset=utf-8');
  } else if (options.format === 'pdf') {
    const html = buildHtmlExport(notebook, pages, options);
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      throw new Error('Pop-up blocked. Please allow pop-ups to print/export PDF.');
    }
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }
}
