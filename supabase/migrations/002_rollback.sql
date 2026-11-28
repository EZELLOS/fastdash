-- ============================================================================
-- ROLLBACK SCRIPT FOR MIGRATION 002
-- Safely removes only objects introduced in 002_expansion_6_features.sql
-- ============================================================================

drop table if exists public.time_entries cascade;
drop table if exists public.automation_execution_logs cascade;
drop table if exists public.automation_rules cascade;
drop table if exists public.recurring_task_rules cascade;
drop table if exists public.approval_audit_logs cascade;

drop index if exists public.idx_notifications_dedupe_key;

alter table public.notifications
  drop column if exists priority,
  drop column if exists is_archived,
  drop column if exists dedupe_key,
  drop column if exists source_module,
  drop column if exists source_id,
  drop column if exists recipient_ids;
