# NEXORA

**A quieter space for bigger ideas.**  
A digital notebook and academic creative studio for capturing, organising, designing, and exporting student notes.

## Implemented Features (Phases 1–7)

- **Design System & Settings**: Light, Dark, and System themes with semantic tokens, curated Accent Colour presets, and Show Animations toggle (`prefers-reduced-motion` aware).
- **Authentication & Workspace**: Supabase Auth (sign up, sign in, password reset) + offline-friendly Local Preview mode, Dashboard, Library (Grid/List), Favourites, and Trash with restore.
- **Unlimited Nested Folders**: Cycle-safe parent-child folder tree with breadcrumbs, colours, favourites, move, and delete strategies.
- **5-Region Creative Studio**:
  - **Document Editor** (Tiptap + ProseMirror): Headings, formatting, lists, checklists, tables, callouts, syntax-highlighted code blocks (`lowlight`), KaTeX LaTeX equations, word count, reading time, and focus mode.
  - **Creative Canvas** (`konva` / `react-konva`): Freehand pen, highlighter, eraser, draggable/resizable/rotatable sticky notes, text boxes, shapes (rect, ellipse, triangle, star, arrow, line), stickers, and image uploads.
  - **Floating Glass Capsule Toolbar** with contextual object controls.
  - **Right-Side Creative Asset Studio**: Stickers, Sticky Notes, Shapes, Academic & Personal Templates, Uploads, and Paper Backgrounds (Blank, Ruled, Dotted, Graph, Cornell).
- **Templates & Multi-Format Export**: 10 built-in academic templates, personal reusable templates, and export to PDF (print-ready), Markdown, HTML, TXT, and JSON backup.
- **Version History, Sharing & Global Search**: Page snapshots & restore, private-by-default view-only share links (`/shared/:token`) with expiry and revocation, and `⌘K` / `Ctrl+K` global search.

> **Scope note:** Zero AI features are included in this release.

## Local Development

### Prerequisites

- Node.js 20+
- npm 10+
- Optional: A Supabase project for cloud auth and PostgreSQL persistence (works out-of-the-box in Local Preview Mode without Supabase credentials)

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Apply database migrations (if using Supabase)

Run the SQL migrations in order in your Supabase SQL Editor:
1. `database/migrations/001_initial_schema.sql`
2. `backend/database/migrations/003_notebook_pages.sql`
3. `backend/database/migrations/004_assets_and_canvas.sql`
4. `backend/database/migrations/005_templates_and_exports.sql`
5. `backend/database/migrations/006_versions_and_sharing.sql`

### 3. Run locally

```bash
# Backend API (http://localhost:5000)
npm --prefix backend run dev

# Frontend App (http://localhost:5173)
npm --prefix frontend run dev
```

### 4. Run checks, tests & builds

```bash
npm --prefix backend test
npm --prefix backend run build
npm --prefix frontend run typecheck
npm --prefix frontend test
npm --prefix frontend run build
```
