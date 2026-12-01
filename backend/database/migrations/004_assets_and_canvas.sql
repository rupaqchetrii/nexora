-- Phase 4 Migration: Assets library & Creative Canvas page_type support

-- 1. Add page_type to pages so each page can be 'document' or 'canvas'
ALTER TABLE pages
  ADD COLUMN IF NOT EXISTS page_type text NOT NULL DEFAULT 'document'
  CHECK (page_type IN ('document', 'canvas'));

-- 2. Assets table for uploaded images and attachments
CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  original_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL CHECK (size_bytes > 0),
  width integer,
  height integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_assets_user_id ON assets (user_id, created_at DESC);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "assets_owner_all" ON assets;
CREATE POLICY "assets_owner_all" ON assets
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
