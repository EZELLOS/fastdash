-- ============================================================================
-- AGENCY OS — PostgreSQL / Supabase Complete Database Schema
-- Includes Relational Integrity, Indexes, RBAC, and Row-Level Security (RLS)
-- ============================================================================

create extension if not exists "uuid-ossp";

-- 1. DEPARTMENTS
create table if not exists public.departments (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  code text not null unique,
  color text not null default '#7957D5',
  manager_id uuid,
  created_at timestamptz not null default now()
);

-- 2. EMPLOYEES & USERS (RBAC)
create table if not exists public.employees (
  id uuid primary key default uuid_generate_v4(),
  auth_user_id uuid unique,
  full_name text not null,
  nickname text,
  avatar_url text,
  position text not null,
  department_id uuid references public.departments(id) on delete set null,
  department_name text not null,
  email text not null unique,
  phone text,
  start_date date not null default current_date,
  status text not null default 'Working' check (status in ('Working', 'On Leave', 'Sick Leave', 'Personal Leave', 'Vacation', 'Resigned')),
  role text not null default 'Employee' check (role in ('Administrator', 'Management', 'Department Manager', 'Employee', 'Guest / Client')),
  leave_quota_sick int not null default 30,
  leave_quota_personal int not null default 6,
  leave_quota_vacation int not null default 10,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. LEAVE REQUESTS
create table if not exists public.leave_requests (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  leave_type text not null check (leave_type in ('Sick Leave', 'Personal Leave', 'Vacation')),
  start_date date not null,
  end_date date not null,
  days numeric(4,1) not null default 1,
  reason text not null,
  document_name text,
  document_url text,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Rejected')),
  approved_by uuid references public.employees(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. CLIENTS (CENTRALIZED)
create table if not exists public.clients (
  id uuid primary key default uuid_generate_v4(),
  company_name text not null,
  brand_name text not null,
  logo_url text,
  contact_person text not null,
  phone text,
  email text,
  line_contact text,
  website text,
  service_types text[] not null default '{}',
  status text not null default 'Active' check (status in ('Active', 'Inactive', 'Archived')),
  monthly_retainer numeric(12,2) default 0,
  assigned_employee_ids uuid[] not null default '{}',
  notes text,
  brand_guideline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. PROJECTS
create table if not exists public.projects (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  client_id uuid not null references public.clients(id) on delete cascade,
  project_type text not null,
  manager_id uuid references public.employees(id) on delete set null,
  team_member_ids uuid[] not null default '{}',
  start_date date not null,
  end_date date not null,
  status text not null default 'Active' check (status in ('Active', 'Pending', 'Completed', 'Delayed')),
  progress int not null default 0 check (progress between 0 and 100),
  budget numeric(12,2) default 0,
  description text,
  created_at timestamptz not null default now()
);

-- 6. TASKS (WITH DEPENDENCIES, SUBTASKS, APPROVALS)
create table if not exists public.tasks (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text,
  project_id uuid references public.projects(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  assignee_id uuid references public.employees(id) on delete set null,
  department text not null,
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Pending Approval', 'In Revision', 'Completed', 'Overdue')),
  start_date date,
  deadline date not null,
  depends_on_task_id uuid references public.tasks(id) on delete set null,
  subtasks jsonb not null default '[]'::jsonb,
  checklist jsonb not null default '[]'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  approval_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 7. GRAPHIC & CREATIVE ARTWORKS
create table if not exists public.artworks (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  client_id uuid not null references public.clients(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  artwork_type text not null,
  description text,
  dimensions text not null,
  designer_id uuid references public.employees(id) on delete set null,
  start_date date not null,
  deadline date not null,
  status text not null default 'New' check (status in ('New', 'Briefing', 'In Progress', 'Internal Review', 'Client Review', 'Revision', 'Approved', 'Completed')),
  revision_quota int not null default 3,
  used_revisions int not null default 0,
  preview_color text default '#7957D5',
  reference_files text[] not null default '{}',
  source_files text[] not null default '{}',
  final_files text[] not null default '{}',
  revisions jsonb not null default '[]'::jsonb,
  feedbacks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 8. CONTENT PLANS & CALENDAR
create table if not exists public.content_items (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid not null references public.clients(id) on delete cascade,
  topic text not null,
  objective text,
  target_audience text,
  target_keyword text,
  category text not null check (category in ('SEO', 'AEO', 'Social Media', 'Content Marketing', 'Video Content', 'Campaign', 'Advertising')),
  content_type text not null,
  platform text not null,
  writer_id uuid references public.employees(id) on delete set null,
  designer_id uuid references public.employees(id) on delete set null,
  publish_date date not null,
  status text not null default 'Idea' check (status in ('Idea', 'Planning', 'Writing', 'Reviewing', 'Designing', 'Scheduled', 'Published')),
  article_url text,
  last_updated date,
  next_review_date date,
  update_status text default 'Up to date',
  update_notes text,
  metrics jsonb not null default '{"organicTraffic":0,"clicks":0,"impressions":0,"ctr":0,"keywordRank":0,"aiVisibility":0,"socialEngagement":0}'::jsonb,
  created_at timestamptz not null default now()
);

-- 9. WEBSITES, DOMAINS, HOSTING, MAINTENANCE
create table if not exists public.websites (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid not null references public.clients(id) on delete cascade,
  url text not null,
  website_type text not null,
  cms text not null default 'WordPress',
  responsible_id uuid references public.employees(id) on delete set null,
  health text not null default 'Healthy' check (health in ('Healthy', 'Warning', 'Critical', 'Offline')),
  monitor jsonb not null default '{}'::jsonb,
  domain jsonb not null default '{}'::jsonb,
  hosting jsonb not null default '{}'::jsonb,
  maintenance jsonb not null default '{}'::jsonb,
  launch_checklist jsonb not null default '[]'::jsonb,
  content_collector jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 10. ASSETS & LICENSES
create table if not exists public.assets (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  category text not null,
  file_type text not null,
  file_size text not null,
  folder text not null,
  uploaded_by uuid references public.employees(id) on delete set null,
  url text,
  access_level text not null default 'Internal',
  created_at timestamptz not null default now()
);

create table if not exists public.licenses (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  license_type text not null,
  seats int not null default 1,
  cost_monthly numeric(10,2) not null default 0,
  expiration_date date not null,
  responsible_id uuid references public.employees(id) on delete set null,
  status text not null default 'Active'
);

-- 11. MEETINGS & ACTION ITEMS
create table if not exists public.meetings (
  id uuid primary key default uuid_generate_v4(),
  topic text not null,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  participant_ids uuid[] not null default '{}',
  date_time timestamptz not null,
  location text,
  meeting_link text,
  notes text,
  discussion_points text[] not null default '{}',
  client_requirements text[] not null default '{}',
  ai_summary text,
  action_items jsonb not null default '[]'::jsonb,
  attachments text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 12. SUBSCRIPTIONS
create table if not exists public.subscriptions (
  id uuid primary key default uuid_generate_v4(),
  service_name text not null,
  category text not null,
  provider text not null,
  service_url text,
  scope text not null default 'Company' check (scope in ('Company', 'Client')),
  client_id uuid references public.clients(id) on delete set null,
  account_email text,
  responsible_id uuid references public.employees(id) on delete set null,
  status text not null default 'Active' check (status in ('Active', 'Expiring Soon', 'Unused', 'Cancelled')),
  package_name text,
  price numeric(10,2) not null default 0,
  billing_cycle text not null default 'Monthly' check (billing_cycle in ('Monthly', 'Annual')),
  start_date date not null,
  expiration_date date not null,
  renewal_date date not null,
  auto_renewal boolean not null default true,
  payment_method text,
  notes text,
  created_at timestamptz not null default now()
);

-- 13. NOTIFICATIONS & ACTIVITY LOGS
create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(),
  type text not null,
  title text not null,
  message text not null,
  channel text not null default 'In-app',
  is_read boolean not null default false,
  link text,
  recipient_id uuid references public.employees(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_name text not null,
  action text not null,
  module text not null,
  target_name text not null,
  created_at timestamptz not null default now()
);

-- INDEXES
create index if not exists idx_projects_client on public.projects(client_id);
create index if not exists idx_tasks_project on public.tasks(project_id);
create index if not exists idx_tasks_assignee on public.tasks(assignee_id);
create index if not exists idx_artworks_client on public.artworks(client_id);
create index if not exists idx_content_client_date on public.content_items(client_id, publish_date);
create index if not exists idx_websites_client on public.websites(client_id);
create index if not exists idx_notifications_read on public.notifications(is_read, created_at desc);

-- ROW LEVEL SECURITY (RLS)
alter table public.employees enable row level security;
alter table public.clients enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.artworks enable row level security;
alter table public.content_items enable row level security;
alter table public.websites enable row level security;
alter table public.subscriptions enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- Role-based & assigned-client visibility policy
create policy "Agency members read assigned clients" on public.clients
  for select using (
    exists (
      select 1 from public.employees e
      where e.auth_user_id = auth.uid()
        and (
          e.role in ('Administrator', 'Management')
          or e.id = any(public.clients.assigned_employee_ids)
        )
    )
  );
create policy "Agency admins & managers write clients" on public.clients
  for all using (
    exists (
      select 1 from public.employees e
      where e.auth_user_id = auth.uid()
        and e.role in ('Administrator', 'Management', 'Department Manager')
    )
  );

create policy "Agency members read tasks" on public.tasks
  for select using (auth.role() = 'authenticated');
create policy "Agency members update tasks" on public.tasks
  for all using (auth.role() = 'authenticated');
