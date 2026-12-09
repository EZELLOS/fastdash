import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { AgencyDatabase } from '@/data/seedData';
import type { RealtimeChannel } from '@supabase/supabase-js';

/**
 * All AgencyDatabase keys synced to Supabase.
 * Note: `currentUserId` is intentionally excluded so each team member
 * stays signed into their own profile in their own browser.
 */
export const SYNCED_COLLECTION_KEYS = [
  'employees',
  'leaveRequests',
  'clients',
  'projects',
  'tasks',
  'artworks',
  'contentItems',
  'websiteSheetColumns',
  'websites',
  'assets',
  'licenses',
  'meetings',
  'subscriptions',
  'credentials',
  'reminders',
  'notifications',
  'notificationPreferences',
  'activityLogs',
  'approvalAuditLogs',
  'recurringRules',
  'automationRules',
  'automationLogs',
  'timeEntries',
  'settings',
] as const;

export type SyncedCollectionKey = (typeof SYNCED_COLLECTION_KEYS)[number];

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'syncing' | 'error';

const TABLE_NAME = 'agency_collections';

interface CollectionRow {
  collection_key: string;
  data: unknown;
  updated_by: string | null;
  updated_at: string;
}

/** Unique ID per browser tab so we ignore our own Realtime echoes */
export function createTabSessionId(): string {
  return `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Fetch all synced collections from Supabase.
 * Returns null if Supabase is not configured or an error occurs.
 */
export async function fetchRemoteCollections(): Promise<{
  ok: boolean;
  empty: boolean;
  patch: Partial<AgencyDatabase>;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, empty: true, patch: {}, error: 'Supabase not configured' };
  }

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('collection_key, data, updated_by, updated_at');

  if (error) {
    return { ok: false, empty: true, patch: {}, error: error.message };
  }

  const rows = (data ?? []) as CollectionRow[];
  if (rows.length === 0) {
    return { ok: true, empty: true, patch: {} };
  }

  const patch: Partial<AgencyDatabase> = {};
  const validKeys = new Set<string>(SYNCED_COLLECTION_KEYS);

  for (const row of rows) {
    if (validKeys.has(row.collection_key) && row.data !== undefined && row.data !== null) {
      (patch as Record<string, unknown>)[row.collection_key] = row.data;
    }
  }

  return { ok: true, empty: false, patch };
}

/**
 * Upsert one or more changed collections to Supabase.
 */
export async function upsertRemoteCollections(
  entries: Array<{ key: SyncedCollectionKey; data: unknown }>,
  tabSessionId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase || entries.length === 0) {
    return { ok: true };
  }

  const now = new Date().toISOString();
  const payload = entries.map((e) => ({
    collection_key: e.key,
    data: e.data,
    updated_by: tabSessionId,
    updated_at: now,
  }));

  const { error } = await supabase
    .from(TABLE_NAME)
    .upsert(payload, { onConflict: 'collection_key' });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

/**
 * Subscribe to real-time changes on `agency_collections`.
 * Ignores events originating from the same browser tab (`tabSessionId`).
 */
export function subscribeToRemoteCollections(
  tabSessionId: string,
  onCollectionUpdate: (key: SyncedCollectionKey, data: unknown) => void,
  onStatusChange?: (connected: boolean) => void
): RealtimeChannel | null {
  if (!isSupabaseConfigured || !supabase) return null;

  const validKeys = new Set<string>(SYNCED_COLLECTION_KEYS);

  const channel = supabase
    .channel('fastflow-agency-collections-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE_NAME,
      },
      (payload) => {
        const record = (payload.new ?? null) as Partial<CollectionRow> | null;
        if (!record || !record.collection_key) return;
        if (record.updated_by && record.updated_by === tabSessionId) return;
        if (!validKeys.has(record.collection_key)) return;
        if (record.data === undefined || record.data === null) return;

        onCollectionUpdate(record.collection_key as SyncedCollectionKey, record.data);
      }
    )
    .subscribe((status) => {
      if (onStatusChange) {
        onStatusChange(status === 'SUBSCRIBED');
      }
    });

  return channel;
}

export function unsubscribeRemoteChannel(channel: RealtimeChannel | null): void {
  if (channel && supabase) {
    supabase.removeChannel(channel);
  }
}
