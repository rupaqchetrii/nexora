# NEXORA Deployment Guide

This repository is pre-configured for **Supabase** (Database, Auth, Storage) + **Render** (Express API) + **Vercel** (React/Vite Frontend).

---

## Step 1: Supabase Setup (Database & Auth)

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the migrations in order:
   1. `database/migrations/001_initial_schema.sql`
   2. `backend/database/migrations/003_notebook_pages.sql`
   3. `backend/database/migrations/004_assets_and_canvas.sql`
   4. `backend/database/migrations/005_templates_and_exports.sql`
   5. `backend/database/migrations/006_versions_and_sharing.sql`
   6. `backend/database/migrations/007_study_utilities.sql`
3. From **Project Settings → API**, copy:
   - `Project URL` (`SUPABASE_URL`)
   - `anon public` key (`SUPABASE_ANON_KEY`)
   - `service_role` secret key (`SUPABASE_SERVICE_ROLE_KEY` — backend only!)

---

## Step 2: Deploy Backend API on Render

1. Go to [render.com](https://render.com) → **New +** → **Blueprint** (or **Web Service**).
2. Connect your GitHub repository: `rupaqchetrii/nexora`.
3. Render automatically detects `render.yaml` (`rootDir: backend`, build: `npm install && npm run build`, start: `npm start`, health check: `/health`).
4. Set the environment variables in Render:
   - `NODE_ENV=production`
   - `SUPABASE_URL=<your-supabase-url>`
   - `SUPABASE_ANON_KEY=<your-supabase-anon-key>`
   - `SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>`
   - `APP_ORIGIN=https://<your-vercel-domain>.vercel.app`
5. Once live, verify `https://<your-render-service>.onrender.com/health` returns `{"status":"ok"}`.

---

## Step 3: Deploy Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `rupaqchetrii/nexora`.
2. Set **Root Directory** to `frontend`.
3. Vercel automatically uses `frontend/vercel.json` (Vite build + SPA fallback rewrites).
4. Add Environment Variables in Vercel:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
   - `VITE_SUPABASE_URL=<your-supabase-url>`
   - `VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>`
5. Click **Deploy**.
6. After deployment, update `APP_ORIGIN` in Render (and **Authentication → URL Configuration → Site URL / Redirect URLs** in Supabase) to match your live Vercel URL.
