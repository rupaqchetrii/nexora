-- Migration: Create pages table for notebooks
-- Run with Supabase SQL editor or db migration tool

CREATE TABLE IF NOT EXISTS pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notebook_id uuid NOT NULL REFERENCES notebooks(id) ON DELETE CASCADE,
  page_number integer NOT NULL,
  content jsonb NOT NULL DEFAULT '{}'::jsonb, -- store ProseMirror JSON
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_favourite boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast lookup by notebook and order
CREATE INDEX IF NOT EXISTS idx_pages_notebook_id ON pages (notebook_id, page_number);

-- RLS: each user can access only pages of their notebooks
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pages_user_access" ON pages;
CREATE POLICY "pages_user_access" ON pages
  USING (
    EXISTS (
      SELECT 1 FROM notebooks n
       WHERE n.id = pages.notebook_id AND n.user_id = auth.uid()
    )
  );
