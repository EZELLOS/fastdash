-- ============================================================================
-- FASTDASH MIGRATION 002 — Additive Schema for 6 New Integrated Features
-- Non-breaking: preserves all existing tables, columns, and records.
-- ============================================================================

-- 1. EXTEND NOTIFICATIONS FOR SMART NOTIFICATION CENTER
alter table public.notifications
  add column if not exists priority text not null default 'Normal'
    check (priority in ('Low', 'Normal', 'High', 'Urgent')),
  add column if not exists is_archived boolean not null default false,
  add column if not exists dedupe_key text,
  add column if not exists source_module text,
  add column if not exists source_id text,
  add column if not exists recipient_ids uuid[] not null default '{}';

create unique index if not exists idx_notifications_dedupe_key
  on public.notifications(dedupe_key)
  where dedupe_key is not null;

-- 2. CENTRALIZED APPROVAL AUDIT HISTORY (REFERENCES ORIGINAL MODULE RECORDS)
create table if not exists public.approval_audit_logs (
  id uuid primary key default uuid_generate_v4(),
  entity_type text not null check (entity_type in ('Task', 'Artwork', 'Content', 'Leave')),
  entity_id text not null,
  entity_title text not null,
  client_id uuid references public.clients(id) on delete set null,
  requester_id uuid references public.employees(id) on delete set null,
  reviewer_id uuid references public.employees(id) on delete set null,
  decision text not null check (decision in ('Approved', 'Rejected', 'Revision Requested')),
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists idx_approval_audit_entity on public.approval_audit_logs(entity_type, entity_id);

-- 3. RECURRING TASK RULES
create table if not exists public.recurring_task_rules (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text,
  project_id uuid references public.projects(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  assignee_id uuid references public.employees(id) on delete set null,
  department text not null,
  priority text not null default 'Medium',
  frequency text not null check (frequency in ('Daily', 'Weekly', 'Monthly', 'Yearly', 'Custom')),
  interval_days int not null default 1 check (interval_days >= 1),
  weekdays int[] not null default '{}',
  start_date date not null,
  end_date date,
  max_occurrences int,
  occurrences_generated int not null default 0,
  last_generated_date date,
  next_run_date date not null,
  is_active boolean not null default true,
  created_by uuid references public.employees(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. AUTOMATION RULES & EXECUTION LOGS
create table if not exists public.automation_rules (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text,
  trigger_type text not null check (
    trigger_type in ('task_overdue', 'task_approved', 'employee_joined', 'recurring_due', 'domain_expiring', 'task_assigned')
  ),
  condition_json jsonb not null default '{}'::jsonb,
  action_type text not null check (
    action_type in ('notify_assignee_and_manager', 'create_onboarding_tasks', 'update_task_status', 'generate_recurring_task', 'notify_responsible')
  ),
  action_config jsonb not null default '{}'::jsonb,
  is_enabled boolean not null default true,
  run_count int not null default 0,
  last_run_at timestamptz,
  created_by uuid references public.employees(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.automation_execution_logs (
  id uuid primary key default uuid_generate_v4(),
  rule_id uuid references public.automation_rules(id) on delete cascade,
  rule_name text not null,
  trigger_event text not null,
  status text not null check (status in ('Success', 'Skipped', 'Failed')),
  summary text not null,
  error_message text,
  retry_count int not null default 0,
  executed_at timestamptz not null default now()
);

-- 5. TIME ENTRIES (LINKED TO REAL EMPLOYEES, TASKS, PROJECTS, CLIENTS)
create table if not exists public.time_entries (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  task_id uuid references public.tasks(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  duration_minutes int not null check (duration_minutes > 0),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_time_entry_valid_range check (end_time > start_time)
);

create index if not exists idx_time_entries_employee_time on public.time_entries(employee_id, start_time desc);
create index if not exists idx_time_entries_project on public.time_entries(project_id);

-- 6. ROW LEVEL SECURITY (RLS) FOR NEW TABLES
alter table public.approval_audit_logs enable row level security;
alter table public.recurring_task_rules enable row level security;
alter table public.automation_rules enable row level security;
alter table public.automation_execution_logs enable row level security;
alter table public.time_entries enable row level security;

create policy "Authenticated read approval logs" on public.approval_audit_logs
  for select using (auth.role() = 'authenticated');
create policy "Managers insert approval logs" on public.approval_audit_logs
  for insert with check (
    exists (
      select 1 from public.employees e
      where e.auth_user_id = auth.uid()
        and e.role in ('Administrator', 'Management', 'Department Manager')
    )
  );

create policy "Employees manage own time entries or admins all" on public.time_entries
  for all using (
    exists (
      select 1 from public.employees e
      where e.auth_user_id = auth.uid()
        and (e.role in ('Administrator', 'Management') or e.id = public.time_entries.employee_id)
    )
  );
