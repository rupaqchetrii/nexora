-- Phase 5 Migration: Personal & System Templates

CREATE TABLE IF NOT EXISTS templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  category text NOT NULL DEFAULT 'Academic',
  description text NOT NULL DEFAULT '',
  page_type text NOT NULL DEFAULT 'document' CHECK (page_type IN ('document', 'canvas')),
  content_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  settings_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_templates_user_id ON templates (user_id, created_at DESC);

ALTER TABLE templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "templates_select_own_or_system" ON templates;
CREATE POLICY "templates_select_own_or_system" ON templates
  FOR SELECT USING (is_system = true OR user_id = auth.uid());

DROP POLICY IF EXISTS "templates_insert_own" ON templates;
CREATE POLICY "templates_insert_own" ON templates
  FOR INSERT WITH CHECK (user_id = auth.uid() AND is_system = false);

DROP POLICY IF EXISTS "templates_delete_own" ON templates;
CREATE POLICY "templates_delete_own" ON templates
  FOR DELETE USING (user_id = auth.uid() AND is_system = false);
