-- Phase 6 Migration: Page Version History & Private-by-Default Share Links

CREATE TABLE IF NOT EXISTS page_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  page_type text NOT NULL DEFAULT 'document' CHECK (page_type IN ('document', 'canvas')),
  content_snapshot_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  settings_snapshot_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  label text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_page_versions_page_id ON page_versions (page_id, version_number DESC);

ALTER TABLE page_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "page_versions_owner_all" ON page_versions;
CREATE POLICY "page_versions_owner_all" ON page_versions
  USING (
    EXISTS (
      SELECT 1 FROM pages p
      JOIN notebooks n ON n.id = p.notebook_id
      WHERE p.id = page_versions.page_id AND n.user_id = auth.uid()
    )
  );

CREATE TABLE IF NOT EXISTS share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_type text NOT NULL DEFAULT 'notebook' CHECK (resource_type IN ('notebook', 'page')),
  resource_id uuid NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission text NOT NULL DEFAULT 'view' CHECK (permission IN ('view')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_share_links_owner ON share_links (created_by, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_share_links_token_hash ON share_links (token_hash);

ALTER TABLE share_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "share_links_owner_all" ON share_links;
CREATE POLICY "share_links_owner_all" ON share_links
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());
