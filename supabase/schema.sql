-- ============================================================
-- ScopePilot — database schema, RLS, triggers, storage
-- Run this in Supabase SQL Editor (or `supabase db reset`).
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Profiles
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  currency text not null default 'IDR',
  locale text not null default 'id-ID',
  theme text not null default 'system',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Workspaces & members
-- ------------------------------------------------------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'My Workspace',
  slug text unique,
  currency text not null default 'IDR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- ------------------------------------------------------------
-- Clients
-- ------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  email text,
  company text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Projects
-- ------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  name text not null,
  description text,
  status text not null default 'active'
    check (status in ('draft', 'active', 'on_hold', 'completed', 'archived')),
  budget numeric(14, 2) not null default 0,
  deadline date,
  progress integer not null default 0 check (progress between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Scopes (versioned)
-- ------------------------------------------------------------
create table if not exists public.scopes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  version integer not null default 1,
  title text not null default 'Scope v1',
  requirements text,
  deliverables text,
  original_price numeric(14, 2) not null default 0,
  revision_limit integer not null default 2 check (revision_limit >= 0),
  deadline date,
  included_services text[] not null default '{}',
  excluded_services text[] not null default '{}',
  is_current boolean not null default true,
  approved_at timestamptz,
  approved_by_email text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists scopes_one_current_per_project
  on public.scopes (project_id) where is_current;

-- ------------------------------------------------------------
-- Revisions
-- ------------------------------------------------------------
create table if not exists public.revisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  scope_id uuid references public.scopes(id) on delete set null,
  title text not null,
  description text,
  attachments jsonb not null default '[]'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'in_progress', 'completed')),
  requested_by text not null default 'client' check (requested_by in ('client', 'freelancer')),
  client_email text,
  is_billable boolean not null default false,
  ai_verdict text check (ai_verdict in ('in_scope', 'out_of_scope', 'unclear')),
  ai_risk text check (ai_risk in ('low', 'medium', 'high')),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Change requests
-- ------------------------------------------------------------
create table if not exists public.change_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  revision_id uuid references public.revisions(id) on delete set null,
  title text not null,
  description text,
  additional_cost numeric(14, 2) not null default 0,
  deadline_days integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_by text not null default 'freelancer' check (requested_by in ('client', 'freelancer')),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Invoices & payments
-- ------------------------------------------------------------
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  number text not null unique,
  amount numeric(14, 2) not null default 0,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'paid', 'overdue', 'void')),
  due_date date,
  issued_at date not null default current_date,
  paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  amount numeric(14, 2) not null,
  method text,
  note text,
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Client portal invites (only the hash is stored)
-- ------------------------------------------------------------
create table if not exists public.client_invites (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  token_hash text not null unique,
  email text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Notifications & activity
-- ------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  actor_id uuid,
  actor_type text not null default 'user' check (actor_type in ('user', 'client', 'system')),
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- AI analyses
-- ------------------------------------------------------------
create table if not exists public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  subject_type text not null check (subject_type in ('revision', 'change_request', 'request')),
  subject_id uuid,
  verdict text check (verdict in ('in_scope', 'out_of_scope', 'unclear')),
  risk text check (risk in ('low', 'medium', 'high')),
  summary text,
  recommendation text,
  raw jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------
create index if not exists projects_workspace_idx on public.projects (workspace_id);
create index if not exists projects_status_idx on public.projects (status);
create index if not exists clients_workspace_idx on public.clients (workspace_id);
create index if not exists scopes_project_idx on public.scopes (project_id);
create index if not exists revisions_project_idx on public.revisions (project_id);
create index if not exists revisions_status_idx on public.revisions (status);
create index if not exists change_requests_project_idx on public.change_requests (project_id);
create index if not exists invoices_project_idx on public.invoices (project_id);
create index if not exists client_invites_project_idx on public.client_invites (project_id);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at);
create index if not exists activity_logs_workspace_idx on public.activity_logs (workspace_id, created_at desc);

-- ------------------------------------------------------------
-- updated_at trigger
-- ------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists workspaces_set_updated_at on public.workspaces;
create trigger workspaces_set_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------
-- New user bootstrap
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ws_id uuid;
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.workspaces (owner_id, name, slug)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'workspace_name', 'Workspace Saya'),
    'ws-' || substr(new.id::text, 1, 8)
  )
  returning id into ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws_id, new.id, 'owner')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Ensures a profile + workspace exist (used by the app as a safety net).
create or replace function public.ensure_user_workspace()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  ws uuid;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  insert into public.profiles (id, full_name)
  select uid, coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1))
  from auth.users u where u.id = uid
  on conflict (id) do nothing;

  select workspace_id into ws
  from public.workspace_members
  where user_id = uid
  order by created_at
  limit 1;

  if ws is null then
    insert into public.workspaces (owner_id, name, slug)
    values (uid, 'Workspace Saya', 'ws-' || substr(uid::text, 1, 8))
    returning id into ws;

    insert into public.workspace_members (workspace_id, user_id, role)
    values (ws, uid, 'owner');
  end if;

  return ws;
end;
$$;

grant execute on function public.ensure_user_workspace() to authenticated;

-- ------------------------------------------------------------
-- RLS helpers
-- ------------------------------------------------------------
create or replace function public.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws and user_id = auth.uid()
  );
$$;

grant execute on function public.is_workspace_member(uuid) to authenticated;

create or replace function public.can_access_project(p uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects pr
    join public.workspace_members m on m.workspace_id = pr.workspace_id
    where pr.id = p and m.user_id = auth.uid()
  );
$$;

grant execute on function public.can_access_project(uuid) to authenticated;

-- ------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.scopes enable row level security;
alter table public.revisions enable row level security;
alter table public.change_requests enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.client_invites enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.ai_analyses enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());

drop policy if exists "workspaces_select_member" on public.workspaces;
create policy "workspaces_select_member" on public.workspaces for select using (public.is_workspace_member(id));
drop policy if exists "workspaces_insert_owner" on public.workspaces;
create policy "workspaces_insert_owner" on public.workspaces for insert with check (owner_id = auth.uid());
drop policy if exists "workspaces_update_owner" on public.workspaces;
create policy "workspaces_update_owner" on public.workspaces for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "workspaces_delete_owner" on public.workspaces;
create policy "workspaces_delete_owner" on public.workspaces for delete using (owner_id = auth.uid());

drop policy if exists "workspace_members_select_member" on public.workspace_members;
create policy "workspace_members_select_member" on public.workspace_members for select using (public.is_workspace_member(workspace_id));
drop policy if exists "workspace_members_insert_owner" on public.workspace_members;
create policy "workspace_members_insert_owner" on public.workspace_members for insert
  with check (exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid()));

drop policy if exists "clients_member_all" on public.clients;
create policy "clients_member_all" on public.clients for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "projects_member_all" on public.projects;
create policy "projects_member_all" on public.projects for all
  using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "scopes_member_all" on public.scopes;
create policy "scopes_member_all" on public.scopes for all
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "revisions_member_all" on public.revisions;
create policy "revisions_member_all" on public.revisions for all
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "change_requests_member_all" on public.change_requests;
create policy "change_requests_member_all" on public.change_requests for all
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "invoices_member_all" on public.invoices;
create policy "invoices_member_all" on public.invoices for all
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "payments_member_all" on public.payments;
create policy "payments_member_all" on public.payments for all
  using (exists (select 1 from public.invoices i where i.id = invoice_id and public.can_access_project(i.project_id)))
  with check (exists (select 1 from public.invoices i where i.id = invoice_id and public.can_access_project(i.project_id)));

drop policy if exists "client_invites_member_all" on public.client_invites;
create policy "client_invites_member_all" on public.client_invites for all
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

drop policy if exists "notifications_own_all" on public.notifications;
create policy "notifications_own_all" on public.notifications for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "activity_logs_member_select" on public.activity_logs;
create policy "activity_logs_member_select" on public.activity_logs for select
  using (public.is_workspace_member(workspace_id));
drop policy if exists "activity_logs_member_insert" on public.activity_logs;
create policy "activity_logs_member_insert" on public.activity_logs for insert
  with check (public.is_workspace_member(workspace_id));

drop policy if exists "ai_analyses_member_all" on public.ai_analyses;
create policy "ai_analyses_member_all" on public.ai_analyses for all
  using (public.can_access_project(project_id))
  with check (public.can_access_project(project_id));

-- ------------------------------------------------------------
-- Financial view
-- ------------------------------------------------------------
create or replace view public.project_financials
with (security_invoker = true)
as
select
  p.id as project_id,
  p.workspace_id,
  coalesce(s.original_price, p.budget, 0) as original_price,
  coalesce(cr.additional_charges, 0) as additional_charges,
  coalesce(s.original_price, p.budget, 0) + coalesce(cr.additional_charges, 0) as total_value,
  coalesce(paid.paid_amount, 0) as paid_amount,
  coalesce(s.original_price, p.budget, 0) + coalesce(cr.additional_charges, 0) - coalesce(paid.paid_amount, 0) as outstanding
from public.projects p
left join lateral (
  select original_price from public.scopes
  where project_id = p.id and is_current limit 1
) s on true
left join lateral (
  select sum(additional_cost) as additional_charges
  from public.change_requests
  where project_id = p.id and status = 'approved'
) cr on true
left join lateral (
  select sum(amount) as paid_amount
  from public.invoices
  where project_id = p.id and status = 'paid'
) paid on true;

grant select on public.project_financials to authenticated;

-- ------------------------------------------------------------
-- Storage bucket for project files
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do nothing;

drop policy if exists "project_files_member_read" on storage.objects;
create policy "project_files_member_read" on storage.objects for select to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select workspace_id::text from public.workspace_members where user_id = auth.uid()
    )
  );

drop policy if exists "project_files_member_write" on storage.objects;
create policy "project_files_member_write" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select workspace_id::text from public.workspace_members where user_id = auth.uid()
    )
  );

drop policy if exists "project_files_member_delete" on storage.objects;
create policy "project_files_member_delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select workspace_id::text from public.workspace_members where user_id = auth.uid()
    )
  );

-- ============================================================
-- v1.1 — preferences, AI suggestions, rate limiting
-- Safe to re-run: every statement is idempotent.
-- ============================================================

alter table public.profiles
  add column if not exists theme text not null default 'system'
    check (theme in ('light', 'dark', 'system')),
  add column if not exists notify_email boolean not null default true,
  add column if not exists notify_in_app boolean not null default true,
  add column if not exists notify_revision boolean not null default true,
  add column if not exists notify_approval boolean not null default true,
  add column if not exists notify_deadline boolean not null default true,
  add column if not exists notify_invoice boolean not null default true,
  add column if not exists privacy_analytics boolean not null default false;

alter table public.ai_analyses
  add column if not exists suggested_price numeric(14, 2),
  add column if not exists suggested_days integer;

create table if not exists public.rate_limit_events (
  id bigint generated always as identity primary key,
  bucket_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists rate_limit_events_key_idx
  on public.rate_limit_events (bucket_key, created_at desc);

alter table public.rate_limit_events enable row level security;

create or replace function public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  hits integer;
begin
  delete from public.rate_limit_events
  where created_at < now() - make_interval(secs => p_window_seconds);

  insert into public.rate_limit_events (bucket_key) values (p_key);

  select count(*) into hits
  from public.rate_limit_events
  where bucket_key = p_key;

  return hits <= p_limit;
end;
$$;

revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
