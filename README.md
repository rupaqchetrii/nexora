# NEXORA

**A quieter space for bigger ideas.**  
A digital notebook and academic workspace for capturing, organising, designing, and exporting student notes.

## Current Milestone: Phase 1 — Foundation

- Responsive Landing page with interactive notebook preview
- Light, Dark, and System themes with semantic design tokens
- Authentication flows (Sign up, Sign in, Password reset) via Supabase Auth
- Hardened Express REST API (`/api/v1`) with Helmet, CORS, compression, rate limiting, request IDs, and Zod validation
- Relational PostgreSQL + Supabase RLS schema (`database/migrations/001_initial_schema.sql`)

> **Scope note:** No AI features are included in this release.

## Local Development

### Prerequisites

- Node.js 20+
- npm 10+
- A Supabase project (free tier works) for authentication and database persistence

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables

Copy `.env.example` to `backend/.env` and `frontend/.env.local` (or set the variables in your shell):

- `frontend/.env.local`:
  - `VITE_API_URL=http://localhost:5000`
  - `VITE_SUPABASE_URL=https://your-project.supabase.co`
  - `VITE_SUPABASE_ANON_KEY=your-public-anon-key`
- `backend/.env`:
  - `PORT=5000`
  - `NODE_ENV=development`
  - `APP_ORIGIN=http://localhost:5173`
  - `SUPABASE_URL=https://your-project.supabase.co`
  - `SUPABASE_ANON_KEY=your-public-anon-key`
  - `SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key`

### 3. Apply database migrations

Run `database/migrations/001_initial_schema.sql` in your Supabase SQL Editor.

### 4. Run locally

```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:backend

# Terminal 2: Frontend App (http://localhost:5173)
npm run dev:frontend
```

### 5. Run checks & tests

```bash
npm run typecheck
npm run test
npm run build
```
