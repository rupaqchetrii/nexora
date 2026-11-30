-- NEXORA Initial Database Schema (Phase 1 Foundation + Core Relational Structure)
-- Compatible with Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_path text,
  preferences_json jsonb not null default '{"theme": "system", "editorFont": "Inter", "editorFontSize": 16, "defaultPageSize": "A4", "defaultBackground": "blank"}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Automatically create a profile when a user registers via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), 'Student')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Folders (supports unlimited practical nesting via parent_id)
create table if not exists public.folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.folders(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  icon text default 'folder',
  colour text default '#7464D8',
  sort_order integer not null default 0,
  is_favourite boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_folders_user_parent on public.folders(user_id, parent_id) where deleted_at is null;
create index if not exists idx_folders_updated_at on public.folders(updated_at desc);

create trigger folders_set_updated_at
  before update on public.folders
  for each row execute function public.set_updated_at();

-- Prevent circular folder parent relationships
create or replace function public.prevent_folder_cycle()
returns trigger
language plpgsql
as $$
declare
  cursor_id uuid;
begin
  if new.parent_id is null then
    return new;
  end if;

  if new.parent_id = new.id then
    raise exception 'A folder cannot be its own parent.';
  end if;

  cursor_id := new.parent_id;
  while cursor_id is not null loop
    if cursor_id = new.id then
      raise exception 'Circular folder hierarchy detected.';
    end if;
    select parent_id into cursor_id from public.folders where id = cursor_id;
  end loop;

  return new;
end;
$$;

create trigger folders_prevent_cycle
  before insert or update of parent_id on public.folders
  for each row execute function public.prevent_folder_cycle();

-- 3. Notebooks
create table if not exists public.notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  folder_id uuid references public.folders(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  cover_path text,
  default_settings_json jsonb not null default '{"pageSize": "A4", "orientation": "portrait", "background": "blank"}'::jsonb,
  editor_mode text not null default 'document' check (editor_mode in ('document', 'canvas')),
  is_favourite boolean not null default false,
  is_archived boolean not null default false,
  last_opened_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notebooks_user_folder on public.notebooks(user_id, folder_id) where deleted_at is null;
create index if not exists idx_notebooks_updated_at on public.notebooks(updated_at desc);

create trigger notebooks_set_updated_at
  before update on public.notebooks
  for each row execute function public.set_updated_at();

-- 4. Notebook Pages
create table if not exists public.notebook_pages (
  id uuid primary key default gen_random_uuid(),
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  title text not null default 'Untitled Page',
  page_order integer not null default 0,
  page_type text not null default 'document' check (page_type in ('document', 'canvas', 'hybrid')),
  page_settings_json jsonb not null default '{}'::jsonb,
  content_json jsonb not null default '{"type": "doc", "content": [{"type": "paragraph"}]}'::jsonb,
  content_schema_version integer not null default 1,
  revision integer not null default 1,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_pages_notebook_order on public.notebook_pages(notebook_id, page_order);

create trigger notebook_pages_set_updated_at
  before update on public.notebook_pages
  for each row execute function public.set_updated_at();

-- 5. Assets
create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null,
  original_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  width integer,
  height integer,
  checksum text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_assets_user on public.assets(user_id, created_at desc);

-- 6. Canvas Elements
create table if not exists public.canvas_elements (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.notebook_pages(id) on delete cascade,
  element_type text not null check (element_type in ('text', 'image', 'sticker', 'sticky-note', 'shape', 'drawing')),
  z_index integer not null default 0,
  position_json jsonb not null default '{"x": 0, "y": 0, "width": 200, "height": 100, "rotation": 0}'::jsonb,
  properties_json jsonb not null default '{}'::jsonb,
  asset_id uuid references public.assets(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_canvas_elements_page on public.canvas_elements(page_id, z_index);

create trigger canvas_elements_set_updated_at
  before update on public.canvas_elements
  for each row execute function public.set_updated_at();

-- 7. Tags & Notebook Tags
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  colour text not null default '#7464D8',
  unique (user_id, name)
);

create table if not exists public.notebook_tags (
  notebook_id uuid not null references public.notebooks(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (notebook_id, tag_id)
);

-- 8. Page Versions (immutable snapshots)
create table if not exists public.page_versions (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.notebook_pages(id) on delete cascade,
  version_number integer not null,
  content_snapshot_json jsonb not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_page_versions_page on public.page_versions(page_id, version_number desc);

-- 9. Share Links
create table if not exists public.share_links (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null check (resource_type in ('notebook', 'page')),
  resource_id uuid not null,
  created_by uuid not null references auth.users(id) on delete cascade,
  permission text not null default 'view' check (permission in ('view', 'comment', 'edit')),
  token_hash text not null unique,
  password_hash text,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_share_links_resource on public.share_links(resource_type, resource_id);

-- 10. Tasks & Reminders (non-AI lightweight study utilities)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notebook_id uuid references public.notebooks(id) on delete set null,
  title text not null check (char_length(trim(title)) > 0),
  due_at timestamptz,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status text not null default 'todo' check (status in ('todo', 'done')),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_type text not null check (resource_type in ('notebook', 'task')),
  resource_id uuid not null,
  remind_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'dismissed')),
  created_at timestamptz not null default timezone('utc', now())
);

-- 11. Export Jobs
create table if not exists public.export_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_type text not null check (resource_type in ('notebook', 'page')),
  resource_id uuid not null,
  format text not null check (format in ('pdf', 'docx', 'png', 'jpg', 'markdown', 'txt', 'html', 'json')),
  options_json jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued', 'processing', 'completed', 'failed')),
  output_path text,
  error_code text,
  created_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz
);

-- Row Level Security (Defense-in-depth)
alter table public.profiles enable row level security;
alter table public.folders enable row level security;
alter table public.notebooks enable row level security;
alter table public.notebook_pages enable row level security;
alter table public.assets enable row level security;
alter table public.canvas_elements enable row level security;
alter table public.tags enable row level security;
alter table public.notebook_tags enable row level security;
alter table public.page_versions enable row level security;
alter table public.share_links enable row level security;
alter table public.tasks enable row level security;
alter table public.reminders enable row level security;
alter table public.export_jobs enable row level security;

create policy "profiles_own_all" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "folders_own_all" on public.folders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notebooks_own_all" on public.notebooks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "pages_own_all" on public.notebook_pages
  for all using (
    exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  );

create policy "assets_own_all" on public.assets
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "canvas_elements_own_all" on public.canvas_elements
  for all using (
    exists (
      select 1 from public.notebook_pages p
      join public.notebooks n on n.id = p.notebook_id
      where p.id = page_id and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.notebook_pages p
      join public.notebooks n on n.id = p.notebook_id
      where p.id = page_id and n.user_id = auth.uid()
    )
  );

create policy "tags_own_all" on public.tags
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notebook_tags_own_all" on public.notebook_tags
  for all using (
    exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.notebooks n
      where n.id = notebook_id and n.user_id = auth.uid()
    )
  );

create policy "page_versions_own_all" on public.page_versions
  for all using (
    exists (
      select 1 from public.notebook_pages p
      join public.notebooks n on n.id = p.notebook_id
      where p.id = page_id and n.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.notebook_pages p
      join public.notebooks n on n.id = p.notebook_id
      where p.id = page_id and n.user_id = auth.uid()
    )
  );

create policy "share_links_own_all" on public.share_links
  for all using (auth.uid() = created_by) with check (auth.uid() = created_by);

create policy "tasks_own_all" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "reminders_own_all" on public.reminders
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "export_jobs_own_all" on public.export_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
