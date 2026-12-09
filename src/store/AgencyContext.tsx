import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { initialSeedData, type AgencyDatabase } from '@/data/seedData';
import { daysUntil, generateId } from '@/lib/utils';
import { advanceRuleAfterGeneration, isRecurringRuleDue } from '@/lib/automationEngine';
import { calculateDurationMinutes, validateTimeEntry } from '@/lib/timeEngine';
import { buildMissingExpiryNotifications } from '@/lib/expiryAlerts';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  SYNCED_COLLECTION_KEYS,
  createTabSessionId,
  fetchRemoteCollections,
  subscribeToRemoteCollections,
  unsubscribeRemoteChannel,
  upsertRemoteCollections,
  type SyncStatus,
  type SyncedCollectionKey,
} from '@/lib/supabaseSync';
import type {
  ActiveTimerState,
  AppNotification,
  ApprovalDecision,
  ApprovalEntityType,
  Artwork,
  AssetItem,
  AutomationRule,
  Client,
  ContentItem,
  CredentialItem,
  Employee,
  LeaveRequest,
  Meeting,
  NotificationPreference,
  NotificationPriority,
  NotificationType,
  Project,
  QuickReminder,
  RecurringTaskRule,
  ResourceLicense,
  Subscription,
  SystemSettings,
  Task,
  TimeEntry,
  Website,
} from '@/types/agency';

const STORAGE_KEY = 'agency_os_db_v3';
const LOCAL_USER_KEY = 'fastflow_current_user_id';

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'success' | 'info' | 'warning' | 'danger';
}

interface AgencyContextValue {
  db: AgencyDatabase;
  currentUser: Employee;
  syncStatus: SyncStatus;
  isRemoteSyncEnabled: boolean;
  canSeeAllClients: boolean;
  canAccessClient: (clientId?: string) => boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, description?: string, variant?: ToastMessage['variant']) => void;
  switchUser: (employeeId: string) => void;
  resetDemoData: () => void;

  // Employees & Leave
  addEmployee: (emp: Omit<Employee, 'id'>) => void;
  updateEmployee: (id: string, patch: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  addLeaveRequest: (req: Omit<LeaveRequest, 'id' | 'status' | 'createdAt'>) => void;
  updateLeaveStatus: (id: string, status: 'Approved' | 'Rejected') => void;

  // Clients
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  deleteClient: (id: string) => void;

  // Projects & Tasks
  addProject: (project: Omit<Project, 'id'>) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addTask: (task: Omit<Task, 'id'>) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;

  // Creative / Artworks
  addArtwork: (artwork: Omit<Artwork, 'id'>) => void;
  updateArtwork: (id: string, patch: Partial<Artwork>) => void;
  deleteArtwork: (id: string) => void;

  // Content
  addContentItem: (item: Omit<ContentItem, 'id'>) => void;
  updateContentItem: (id: string, patch: Partial<ContentItem>) => void;
  deleteContentItem: (id: string) => void;
  addSheetColumn: (websiteId: string, label: string) => void;
  renameSheetColumn: (websiteId: string, colId: string, label: string) => void;
  deleteSheetColumn: (websiteId: string, colId: string) => void;

  // Websites
  addWebsite: (website: Omit<Website, 'id'>) => void;
  updateWebsite: (id: string, patch: Partial<Website>) => void;
  deleteWebsite: (id: string) => void;

  // Assets & Licenses
  addAsset: (asset: Omit<AssetItem, 'id' | 'uploadedAt'>) => void;
  deleteAsset: (id: string) => void;
  addLicense: (lic: Omit<ResourceLicense, 'id'>) => void;
  deleteLicense: (id: string) => void;

  // Meetings
  addMeeting: (meeting: Omit<Meeting, 'id'>) => void;
  updateMeeting: (id: string, patch: Partial<Meeting>) => void;
  deleteMeeting: (id: string) => void;
  convertActionItemToTask: (meetingId: string, actionItemId: string) => void;

  // Subscriptions
  addSubscription: (sub: Omit<Subscription, 'id'>) => void;
  updateSubscription: (id: string, patch: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;

  // Credentials (Synced to Supabase Real-time)
  setCredentials: (items: CredentialItem[]) => void;

  // Quick Reminders + Snooze (Synced to Supabase Real-time)
  addReminder: (title: string, remindAt: string, clientId?: string) => void;
  toggleReminderDone: (id: string) => void;
  snoozeReminder: (id: string, nextRemindAt: string, label?: string) => void;
  deleteReminder: (id: string) => void;

  // Notifications & Settings
  visibleNotifications: AppNotification[];
  triggerNotification: (
    type: NotificationType,
    title: string,
    message: string,
    link: string,
    channel?: AppNotification['channel'],
    meta?: {
      priority?: NotificationPriority;
      dedupeKey?: string;
      recipientIds?: string[];
      clientId?: string;
      sourceModule?: string;
      sourceId?: string;
    }
  ) => void;
  markNotificationRead: (id: string, isRead?: boolean) => void;
  markAllNotificationsRead: () => void;
  archiveNotification: (id: string) => void;
  deleteNotification: (id: string) => void;
  updateNotificationPreference: (channel: NotificationPreference['channel'], patch: Partial<NotificationPreference>) => void;
  updateSettings: (patch: Partial<SystemSettings>) => void;

  // Feature 3: Approval Center
  canApprove: boolean;
  decideApproval: (
    entityType: ApprovalEntityType,
    entityId: string,
    decision: ApprovalDecision,
    comment: string
  ) => { ok: boolean; error?: string };
  submitClientPortalDecision: (
    clientId: string,
    entityType: 'Artwork' | 'Task',
    entityId: string,
    decision: 'Approved' | 'Revision Requested',
    comment: string
  ) => { ok: boolean; error?: string };

  // Feature 4: Recurring Tasks & Automation
  addRecurringRule: (rule: Omit<RecurringTaskRule, 'id' | 'occurrencesGenerated'>) => void;
  updateRecurringRule: (id: string, patch: Partial<RecurringTaskRule>) => void;
  deleteRecurringRule: (id: string) => void;
  runDueRecurringRules: () => number;
  addAutomationRule: (rule: Omit<AutomationRule, 'id' | 'runCount'>) => void;
  toggleAutomationRule: (id: string, isEnabled: boolean) => void;
  deleteAutomationRule: (id: string) => void;
  runAutomationsNow: () => number;

  // Feature 5: Time Tracking
  activeTimer: ActiveTimerState | null;
  startTimer: (payload: { taskId?: string; projectId?: string; clientId?: string; description?: string }) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => { ok: boolean; error?: string };
  discardTimer: () => void;
  addTimeEntry: (entry: Omit<TimeEntry, 'id' | 'durationMinutes' | 'createdAt' | 'updatedAt'>) => { ok: boolean; error?: string };
  updateTimeEntry: (id: string, patch: Partial<TimeEntry>) => { ok: boolean; error?: string };
  deleteTimeEntry: (id: string) => void;
}

const AgencyContext = createContext<AgencyContextValue | null>(null);

function loadInitialDb(): AgencyDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AgencyDatabase;
      if (parsed && Array.isArray(parsed.employees) && Array.isArray(parsed.clients)) {
        // Update default admin profile if still using legacy demo name
        parsed.employees = parsed.employees.map((e) =>
          e.id === 'emp-1' && e.fullName === 'Nattapong Charoenkul'
            ? { ...e, fullName: 'Assadayut Malingoen', nickname: 'Aum', email: 'aum@fastflow.co.th' }
            : e
        );
        // Non-destructive backfill for all additive fields so existing user data is 100% preserved
        parsed.clients = parsed.clients.map((c) => {
          if (Array.isArray(c.assignedEmployeeIds)) return c;
          const seedMatch = initialSeedData.clients.find((sc) => sc.id === c.id);
          return { ...c, assignedEmployeeIds: seedMatch?.assignedEmployeeIds ?? [] };
        });
        if (!Array.isArray(parsed.approvalAuditLogs)) parsed.approvalAuditLogs = initialSeedData.approvalAuditLogs;
        if (!Array.isArray(parsed.recurringRules)) parsed.recurringRules = initialSeedData.recurringRules;
        if (!Array.isArray(parsed.automationRules)) parsed.automationRules = initialSeedData.automationRules;
        if (!Array.isArray(parsed.automationLogs)) parsed.automationLogs = initialSeedData.automationLogs;
        if (!Array.isArray(parsed.timeEntries)) parsed.timeEntries = initialSeedData.timeEntries;
        if (!Array.isArray(parsed.credentials)) {
          // Non-destructive migration from legacy localStorage credentials if present
          try {
            const legacyRaw = localStorage.getItem('fastdash_credentials_v1');
            const legacyParsed = legacyRaw ? (JSON.parse(legacyRaw) as CredentialItem[]) : null;
            parsed.credentials = Array.isArray(legacyParsed) && legacyParsed.length > 0
              ? legacyParsed
              : initialSeedData.credentials ?? [];
          } catch {
            parsed.credentials = initialSeedData.credentials ?? [];
          }
        }
        const savedUserId = localStorage.getItem(LOCAL_USER_KEY);
        if (savedUserId && parsed.employees.some((e) => e.id === savedUserId)) {
          parsed.currentUserId = savedUserId;
        }
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  return initialSeedData;
}

export const AgencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AgencyDatabase>(loadInitialDb);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(isSupabaseConfigured ? 'connecting' : 'local');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const tabSessionIdRef = useRef<string>(createTabSessionId());
  const dbRef = useRef<AgencyDatabase>(db);
  dbRef.current = db;
  const remoteReadyRef = useRef<boolean>(false);
  const lastSyncedRef = useRef<Partial<Record<SyncedCollectionKey, unknown>>>({});
  const pendingKeysRef = useRef<Set<SyncedCollectionKey>>(new Set());
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeTimer, setActiveTimer] = useState<ActiveTimerState | null>(() => {
    try {
      const raw = localStorage.getItem('fastdash_active_timer');
      return raw ? (JSON.parse(raw) as ActiveTimerState) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      if (activeTimer) localStorage.setItem('fastdash_active_timer', JSON.stringify(activeTimer));
      else localStorage.removeItem('fastdash_active_timer');
    } catch {
      // ignore
    }
  }, [activeTimer]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }, [db]);

  // Supabase initial hydration + Realtime subscription (graceful fallback to localStorage)
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setSyncStatus('local');
      return;
    }

    let cancelled = false;
    const tabId = tabSessionIdRef.current;

    const snapshotAll = (target: AgencyDatabase) => {
      for (const key of SYNCED_COLLECTION_KEYS) {
        lastSyncedRef.current[key] = target[key];
      }
    };

    const hydrateFromRemote = async () => {
      setSyncStatus('connecting');
      const res = await fetchRemoteCollections();
      if (cancelled) return;

      if (!res.ok) {
        console.warn('[Fastflow] Supabase fetch failed, continuing with localStorage:', res.error);
        setSyncStatus('error');
        return;
      }

      if (res.empty) {
        // First-time bootstrap: seed Supabase from current local state
        const current = dbRef.current;
        const entries = SYNCED_COLLECTION_KEYS.map((key) => ({ key, data: current[key] }));
        snapshotAll(current);
        const seedRes = await upsertRemoteCollections(entries, tabId);
        if (cancelled) return;
        remoteReadyRef.current = true;
        setSyncStatus(seedRes.ok ? 'synced' : 'error');
      } else {
        // Hydrate local state from Supabase while preserving local currentUserId
        setDb((prev) => {
          const merged: AgencyDatabase = {
            ...initialSeedData,
            ...prev,
            ...res.patch,
            currentUserId: prev.currentUserId,
          };
          snapshotAll(merged);
          return merged;
        });
        remoteReadyRef.current = true;
        setSyncStatus('synced');
      }
    };

    hydrateFromRemote();

    // Re-hydrate full internal collections immediately after a user logs in via Supabase Auth
    const authSub = supabase?.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' && !cancelled) {
        hydrateFromRemote();
      }
    });

    const channel = subscribeToRemoteCollections(
      tabId,
      (key, data) => {
        if (cancelled) return;
        lastSyncedRef.current[key] = data;
        setDb((prev) => ({ ...prev, [key]: data } as AgencyDatabase));
      },
      (connected) => {
        if (cancelled) return;
        if (connected && remoteReadyRef.current) {
          setSyncStatus('synced');
        }
      }
    );

    return () => {
      cancelled = true;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      authSub?.data.subscription.unsubscribe();
      unsubscribeRemoteChannel(channel);
    };
  }, []);

  // Push only changed collections to Supabase (debounced to batch rapid edits/drags)
  useEffect(() => {
    if (!isSupabaseConfigured || !remoteReadyRef.current) return;

    let hasChanges = false;
    for (const key of SYNCED_COLLECTION_KEYS) {
      if (db[key] !== lastSyncedRef.current[key]) {
        pendingKeysRef.current.add(key);
        hasChanges = true;
      }
    }
    if (!hasChanges) return;

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(async () => {
      const keys = Array.from(pendingKeysRef.current);
      pendingKeysRef.current.clear();
      if (keys.length === 0) return;

      const current = dbRef.current;
      const entries = keys.map((key) => {
        const val = current[key];
        lastSyncedRef.current[key] = val;
        return { key, data: val };
      });

      setSyncStatus('syncing');
      const res = await upsertRemoteCollections(entries, tabSessionIdRef.current);
      setSyncStatus(res.ok ? 'synced' : 'error');
    }, 250);
  }, [db]);

  // Automatic 30 / 15 / 7-day expiry alerts across Domains, Hostings, SSLs, Subscriptions & Licenses
  useEffect(() => {
    if (isSupabaseConfigured && !remoteReadyRef.current) return;
    const d = new Date();
    const stamp = `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
    const missing = buildMissingExpiryNotifications(db, stamp);
    if (missing.length === 0) return;
    setDb((prev) => {
      const existingKeys = new Set(prev.notifications.map((n) => n.dedupeKey).filter(Boolean));
      const fresh = missing.filter((n) => !n.dedupeKey || !existingKeys.has(n.dedupeKey));
      if (fresh.length === 0) return prev;
      return {
        ...prev,
        notifications: [...fresh, ...prev.notifications],
      };
    });
  }, [db.websites, db.subscriptions, db.licenses, syncStatus]);

  const currentUser = db.employees.find((e) => e.id === db.currentUserId) ?? db.employees[0];

  const canSeeAllClients =
    currentUser.role === 'Administrator' || currentUser.role === 'Management';

  const canAccessClient = useCallback(
    (clientId?: string) => {
      if (canSeeAllClients) return true;
      if (!clientId) return true;
      const client = db.clients.find((c) => c.id === clientId);
      if (!client) return false;
      return (client.assignedEmployeeIds ?? []).includes(currentUser.id);
    },
    [canSeeAllClients, db.clients, currentUser.id]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, description?: string, variant: ToastMessage['variant'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const nowStamp = () => {
    const d = new Date();
    return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
  };

  const withLog = (
    prev: AgencyDatabase,
    action: string,
    module: string,
    target: string,
    notification?: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>
  ): Partial<AgencyDatabase> => {
    const actor = prev.employees.find((e) => e.id === prev.currentUserId)?.fullName ?? 'System';
    const nextLogs = [
      { id: generateId('act'), actor, action, module, target, createdAt: nowStamp() },
      ...prev.activityLogs.slice(0, 79),
    ];
    const nextNotifications = notification
      ? [
          {
            id: generateId('ntf'),
            ...notification,
            isRead: false,
            createdAt: nowStamp(),
          },
          ...prev.notifications,
        ]
      : prev.notifications;
    return { activityLogs: nextLogs, notifications: nextNotifications };
  };

  const switchUser = (employeeId: string) => {
    try {
      localStorage.setItem(LOCAL_USER_KEY, employeeId);
    } catch {
      // ignore
    }
    setDb((prev) => ({ ...prev, currentUserId: employeeId }));
    const target = db.employees.find((e) => e.id === employeeId);
    if (target) pushToast(`Switched profile to ${target.fullName}`, `Role: ${target.role}`, 'info');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setDb(initialSeedData);
    pushToast('Workspace restored to default data', undefined, 'info');
  };

  // Employees (wired to employee_joined Automation trigger)
  const addEmployee = (emp: Omit<Employee, 'id'>) => {
    const newEmp: Employee = { ...emp, id: generateId('emp') };
    setDb((prev) => {
      const onboardingRule = (prev.automationRules ?? []).find(
        (r) => r.isEnabled && r.triggerType === 'employee_joined' && r.actionType === 'create_onboarding_tasks'
      );
      const createdOnboardingTasks: Task[] = [];
      let nextRules = prev.automationRules ?? [];
      let nextAutoLogs = prev.automationLogs ?? [];

      if (onboardingRule) {
        const deadline = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
        const start = new Date().toISOString().slice(0, 10);
        createdOnboardingTasks.push(
          {
            id: generateId('tsk'),
            title: `[Onboarding] ตั้งค่าบัญชีอีเมลและอุปกรณ์สำหรับ ${newEmp.fullName}`,
            description: 'สร้างโดยระบบ Automation เมื่อมีพนักงานใหม่เข้าร่วมทีม',
            projectId: prev.projects[0]?.id ?? '',
            clientId: '',
            assigneeId: prev.currentUserId,
            department: 'Administration',
            priority: 'High',
            status: 'Pending',
            startDate: start,
            deadline,
            labels: ['Onboarding'],
            subtasks: [],
            comments: [],
            attachments: [],
            approvalHistory: [],
          },
          {
            id: generateId('tsk'),
            title: `[Onboarding] ปฐมนิเทศและแนะนำ Workflow ให้ ${newEmp.nickname}`,
            description: 'สร้างโดยระบบ Automation เมื่อมีพนักงานใหม่เข้าร่วมทีม',
            projectId: prev.projects[0]?.id ?? '',
            clientId: '',
            assigneeId: newEmp.id,
            department: newEmp.department,
            priority: 'Medium',
            status: 'Pending',
            startDate: start,
            deadline,
            labels: ['Onboarding'],
            subtasks: [],
            comments: [],
            attachments: [],
            approvalHistory: [],
          }
        );
        nextRules = nextRules.map((r) =>
          r.id === onboardingRule.id ? { ...r, runCount: r.runCount + 1, lastRunAt: nowStamp() } : r
        );
        nextAutoLogs = [
          {
            id: generateId('alog'),
            ruleId: onboardingRule.id,
            ruleName: onboardingRule.name,
            triggerEvent: 'employee_joined',
            status: 'Success',
            summary: `สร้างงาน Onboarding 2 รายการให้ ${newEmp.fullName} อัตโนมัติ`,
            retryCount: 0,
            executedAt: nowStamp(),
          },
          ...nextAutoLogs.slice(0, 99),
        ];
      }

      return {
        ...prev,
        employees: [newEmp, ...prev.employees],
        tasks: [...createdOnboardingTasks, ...prev.tasks],
        automationRules: nextRules,
        automationLogs: nextAutoLogs,
        ...withLog(
          prev,
          'เพิ่มพนักงานใหม่',
          'Employees',
          newEmp.fullName,
          onboardingRule
            ? {
                type: 'Automation Event',
                priority: 'Normal',
                title: `Automation: สร้างงาน Onboarding ให้ ${newEmp.nickname} แล้ว`,
                message: `สร้างงานเตรียมต้อนรับพนักงานใหม่ 2 รายการลงในบอร์ดโปรเจกต์อัตโนมัติ`,
                channel: 'In-app',
                link: '/projects',
              }
            : undefined
        ),
      };
    });
    pushToast('เพิ่มพนักงานใหม่แล้ว', `${newEmp.fullName} (${newEmp.department})`);
  };

  const updateEmployee = (id: string, patch: Partial<Employee>) => {
    setDb((prev) => {
      const target = prev.employees.find((e) => e.id === id);
      return {
        ...prev,
        employees: prev.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        ...withLog(prev, 'updated employee profile', 'Employees', target?.fullName ?? id),
      };
    });
    pushToast('Employee updated');
  };

  const deleteEmployee = (id: string) => {
    setDb((prev) => {
      const target = prev.employees.find((e) => e.id === id);
      return {
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === id ? { ...e, isActive: false, status: 'Resigned' } : e
        ),
        ...withLog(prev, 'deactivated employee', 'Employees', target?.fullName ?? id),
      };
    });
    pushToast('Employee deactivated', undefined, 'warning');
  };

  const addLeaveRequest = (req: Omit<LeaveRequest, 'id' | 'status' | 'createdAt'>) => {
    const newReq: LeaveRequest = {
      ...req,
      id: generateId('lv'),
      status: 'Pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const empName = db.employees.find((e) => e.id === req.employeeId)?.fullName ?? 'Employee';
    setDb((prev) => ({
      ...prev,
      leaveRequests: [newReq, ...prev.leaveRequests],
      ...withLog(prev, 'submitted leave request', 'Employees', `${empName} (${req.leaveType})`, {
        type: 'Leave Request',
        title: `New Leave Request: ${empName}`,
        message: `${req.leaveType} for ${req.days} day(s) (${req.startDate} to ${req.endDate})`,
        channel: 'In-app',
        link: '/employees',
      }),
    }));
    pushToast('Leave request submitted', `${req.leaveType} (${req.days} days)`);
  };

  const updateLeaveStatus = (id: string, status: 'Approved' | 'Rejected') => {
    setDb((prev) => {
      const req = prev.leaveRequests.find((r) => r.id === id);
      if (!req) return prev;
      const emp = prev.employees.find((e) => e.id === req.employeeId);
      const updatedEmployees =
        status === 'Approved' && emp
          ? prev.employees.map((e) => {
              if (e.id !== emp.id) return e;
              const key =
                req.leaveType === 'Sick Leave'
                  ? 'sick'
                  : req.leaveType === 'Personal Leave'
                  ? 'personal'
                  : 'vacation';
              return {
                ...e,
                leaveUsed: { ...e.leaveUsed, [key]: e.leaveUsed[key] + req.days },
              };
            })
          : prev.employees;
      return {
        ...prev,
        employees: updatedEmployees,
        leaveRequests: prev.leaveRequests.map((r) =>
          r.id === id ? { ...r, status, approvedBy: prev.currentUserId } : r
        ),
        ...withLog(
          prev,
          `${status.toLowerCase()} leave request`,
          'Employees',
          emp?.fullName ?? req.employeeId,
          {
            type: 'Leave Approval',
            title: `Leave ${status}: ${emp?.fullName ?? 'Employee'}`,
            message: `${req.leaveType} (${req.startDate} – ${req.endDate}) was ${status.toLowerCase()}.`,
            channel: 'In-app',
            link: '/employees',
          }
        ),
      };
    });
    pushToast(`Leave request ${status.toLowerCase()}`, undefined, status === 'Approved' ? 'success' : 'warning');
  };

  // Clients
  const addClient = (client: Omit<Client, 'id' | 'createdAt'>) => {
    const newClient: Client = {
      ...client,
      id: generateId('cli'),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({
      ...prev,
      clients: [newClient, ...prev.clients],
      ...withLog(prev, 'added new client', 'Clients', newClient.brandName),
    }));
    pushToast('Client created', newClient.brandName);
    return newClient;
  };

  const updateClient = (id: string, patch: Partial<Client>) => {
    setDb((prev) => {
      const target = prev.clients.find((c) => c.id === id);
      return {
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        ...withLog(prev, 'updated client profile', 'Clients', target?.brandName ?? id),
      };
    });
    pushToast('Client updated');
  };

  const deleteClient = (id: string) => {
    setDb((prev) => {
      const target = prev.clients.find((c) => c.id === id);
      return {
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? { ...c, status: 'Archived' } : c)),
        ...withLog(prev, 'archived client', 'Clients', target?.brandName ?? id),
      };
    });
    pushToast('Client archived', undefined, 'warning');
  };

  // Projects
  const addProject = (project: Omit<Project, 'id'>) => {
    const newProject: Project = { ...project, id: generateId('prj') };
    setDb((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      ...withLog(prev, 'created project', 'Projects', newProject.name),
    }));
    pushToast('Project created', newProject.name);
    return newProject;
  };

  const updateProject = (id: string, patch: Partial<Project>) => {
    setDb((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      return {
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        ...withLog(prev, 'updated project', 'Projects', target?.name ?? id),
      };
    });
    pushToast('Project updated');
  };

  const deleteProject = (id: string) => {
    setDb((prev) => {
      const target = prev.projects.find((p) => p.id === id);
      return {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        ...withLog(prev, 'deleted project', 'Projects', target?.name ?? id),
      };
    });
    pushToast('Project removed', undefined, 'warning');
  };

  // Tasks
  const addTask = (task: Omit<Task, 'id'>) => {
    const newTask: Task = { ...task, id: generateId('tsk') };
    const assignee = db.employees.find((e) => e.id === task.assigneeId)?.fullName ?? 'Unassigned';
    setDb((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      ...withLog(prev, 'created task', 'Projects', newTask.title, {
        type: 'New Task Assignment',
        title: `New Task Assigned: ${newTask.title}`,
        message: `Assigned to ${assignee} · Due ${newTask.deadline}`,
        channel: 'In-app',
        link: '/projects',
      }),
    }));
    pushToast('Task created', newTask.title);
    return newTask;
  };

  const updateTask = (id: string, patch: Partial<Task>) => {
    setDb((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      const statusChanged = patch.status && target && patch.status !== target.status;
      const nextTasks = prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));

      // Trello Butler-style automation: auto-recalculate parent project progress when task status changes
      let nextProjects = prev.projects;
      if (statusChanged && target?.projectId) {
        const projTasks = nextTasks.filter((t) => t.projectId === target.projectId);
        if (projTasks.length > 0) {
          const doneCount = projTasks.filter((t) => t.status === 'Completed').length;
          const pct = Math.round((doneCount / projTasks.length) * 100);
          nextProjects = prev.projects.map((p) =>
            p.id === target.projectId
              ? { ...p, progress: pct, status: pct === 100 ? 'Completed' : p.status === 'Completed' ? 'Active' : p.status }
              : p
          );
        }
      }

      return {
        ...prev,
        tasks: nextTasks,
        projects: nextProjects,
        ...withLog(
          prev,
          statusChanged ? `ย้ายงานไปที่ ${patch.status}` : 'อัปเดตงาน',
          'Projects',
          target?.title ?? id,
          statusChanged && (patch.status === 'Pending Approval' || patch.status === 'In Revision' || patch.status === 'Completed')
            ? {
                type: patch.status === 'In Revision' ? 'Revision Request' : 'Task Approval',
                title: `อัปเดตสถานะงาน: ${target?.title}`,
                message: `เปลี่ยนสถานะจาก ${target?.status} เป็น ${patch.status}`,
                channel: 'In-app',
                link: '/projects',
              }
            : undefined
        ),
      };
    });
  };

  const deleteTask = (id: string) => {
    setDb((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
        ...withLog(prev, 'deleted task', 'Projects', target?.title ?? id),
      };
    });
    pushToast('Task deleted', undefined, 'warning');
  };

  // Artworks
  const addArtwork = (artwork: Omit<Artwork, 'id'>) => {
    const newArt: Artwork = { ...artwork, id: generateId('art') };
    setDb((prev) => ({
      ...prev,
      artworks: [newArt, ...prev.artworks],
      ...withLog(prev, 'created artwork brief', 'Creative', newArt.name),
    }));
    pushToast('Artwork created', newArt.name);
  };

  const updateArtwork = (id: string, patch: Partial<Artwork>) => {
    setDb((prev) => {
      const target = prev.artworks.find((a) => a.id === id);
      return {
        ...prev,
        artworks: prev.artworks.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        ...withLog(prev, 'updated artwork', 'Creative', target?.name ?? id),
      };
    });
  };

  const deleteArtwork = (id: string) => {
    setDb((prev) => ({
      ...prev,
      artworks: prev.artworks.filter((a) => a.id !== id),
    }));
    pushToast('Artwork removed', undefined, 'warning');
  };

  // Content
  const addContentItem = (item: Omit<ContentItem, 'id'>) => {
    const newItem: ContentItem = { ...item, id: generateId('cnt') };
    setDb((prev) => ({
      ...prev,
      contentItems: [newItem, ...prev.contentItems],
      ...withLog(prev, 'added content plan', 'Content', newItem.topic),
    }));
    pushToast('Content plan added', newItem.topic);
  };

  const updateContentItem = (id: string, patch: Partial<ContentItem>) => {
    setDb((prev) => {
      const target = prev.contentItems.find((c) => c.id === id);
      return {
        ...prev,
        contentItems: prev.contentItems.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        ...withLog(prev, 'updated content plan', 'Content', target?.topic ?? id),
      };
    });
  };

  const deleteContentItem = (id: string) => {
    setDb((prev) => ({
      ...prev,
      contentItems: prev.contentItems.filter((c) => c.id !== id),
    }));
    pushToast('ลบบทความแล้ว', undefined, 'warning');
  };

  const addSheetColumn = (websiteId: string, label: string) => {
    const clean = label.trim();
    if (!clean) return;
    const newCol = { id: generateId('col'), label: clean };
    setDb((prev) => {
      const current = prev.websiteSheetColumns?.[websiteId] ?? [];
      return {
        ...prev,
        websiteSheetColumns: {
          ...(prev.websiteSheetColumns ?? {}),
          [websiteId]: [...current, newCol],
        },
      };
    });
    pushToast('เพิ่มคอลัมน์ใหม่แล้ว', clean);
  };

  const renameSheetColumn = (websiteId: string, colId: string, label: string) => {
    setDb((prev) => {
      const current = prev.websiteSheetColumns?.[websiteId] ?? [];
      return {
        ...prev,
        websiteSheetColumns: {
          ...(prev.websiteSheetColumns ?? {}),
          [websiteId]: current.map((c) => (c.id === colId ? { ...c, label } : c)),
        },
      };
    });
  };

  const deleteSheetColumn = (websiteId: string, colId: string) => {
    setDb((prev) => {
      const current = prev.websiteSheetColumns?.[websiteId] ?? [];
      return {
        ...prev,
        websiteSheetColumns: {
          ...(prev.websiteSheetColumns ?? {}),
          [websiteId]: current.filter((c) => c.id !== colId),
        },
      };
    });
    pushToast('ลบคอลัมน์แล้ว', undefined, 'warning');
  };

  // Websites
  const addWebsite = (website: Omit<Website, 'id'>) => {
    const newSite: Website = { ...website, id: generateId('web') };
    setDb((prev) => ({
      ...prev,
      websites: [newSite, ...prev.websites],
      ...withLog(prev, 'added website', 'Websites', newSite.name),
    }));
    pushToast('Website registered', newSite.url);
  };

  const updateWebsite = (id: string, patch: Partial<Website>) => {
    setDb((prev) => {
      const target = prev.websites.find((w) => w.id === id);
      return {
        ...prev,
        websites: prev.websites.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        ...withLog(prev, 'updated website record', 'Websites', target?.name ?? id),
      };
    });
  };

  const deleteWebsite = (id: string) => {
    setDb((prev) => ({
      ...prev,
      websites: prev.websites.filter((w) => w.id !== id),
    }));
    pushToast('Website removed', undefined, 'warning');
  };

  // Assets & Licenses
  const addAsset = (asset: Omit<AssetItem, 'id' | 'uploadedAt'>) => {
    const newAsset: AssetItem = {
      ...asset,
      id: generateId('ast'),
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    setDb((prev) => ({
      ...prev,
      assets: [newAsset, ...prev.assets],
      ...withLog(prev, 'uploaded asset', 'Assets', newAsset.name),
    }));
    pushToast('Asset uploaded', newAsset.name);
  };

  const deleteAsset = (id: string) => {
    setDb((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }));
    pushToast('Asset deleted', undefined, 'warning');
  };

  const addLicense = (lic: Omit<ResourceLicense, 'id'>) => {
    const newLic: ResourceLicense = { ...lic, id: generateId('lic') };
    setDb((prev) => ({
      ...prev,
      licenses: [newLic, ...prev.licenses],
      ...withLog(prev, 'added resource license', 'Assets', newLic.name),
    }));
    pushToast('License added', newLic.name);
  };

  const deleteLicense = (id: string) => {
    setDb((prev) => ({ ...prev, licenses: prev.licenses.filter((l) => l.id !== id) }));
  };

  // Meetings
  const addMeeting = (meeting: Omit<Meeting, 'id'>) => {
    const newMeeting: Meeting = { ...meeting, id: generateId('mtg') };
    setDb((prev) => ({
      ...prev,
      meetings: [newMeeting, ...prev.meetings],
      ...withLog(prev, 'scheduled meeting', 'Meetings', newMeeting.topic, {
        type: 'New Meeting',
        title: `New Meeting: ${newMeeting.topic}`,
        message: `Scheduled for ${newMeeting.dateTime.replace('T', ' ')} · ${newMeeting.location}`,
        channel: 'In-app',
        link: '/meetings',
      }),
    }));
    pushToast('Meeting created', newMeeting.topic);
  };

  const updateMeeting = (id: string, patch: Partial<Meeting>) => {
    setDb((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const deleteMeeting = (id: string) => {
    setDb((prev) => ({
      ...prev,
      meetings: prev.meetings.filter((m) => m.id !== id),
    }));
    pushToast('Meeting removed', undefined, 'warning');
  };

  const convertActionItemToTask = (meetingId: string, actionItemId: string) => {
    const meeting = db.meetings.find((m) => m.id === meetingId);
    const item = meeting?.actionItems.find((a) => a.id === actionItemId);
    if (!meeting || !item || item.convertedTaskId) return;

    const assignee = db.employees.find((e) => e.id === item.assigneeId);
    const fallbackProject = db.projects.find((p) => p.clientId === meeting.clientId) ?? db.projects[0];

    const createdTask = addTask({
      title: item.title,
      description: `Auto-converted from meeting: "${meeting.topic}"`,
      projectId: meeting.projectId ?? fallbackProject?.id ?? '',
      clientId: meeting.clientId,
      assigneeId: item.assigneeId,
      department: assignee?.department ?? 'Account Executive',
      priority: 'High',
      status: 'Pending',
      startDate: new Date().toISOString().slice(0, 10),
      deadline: item.deadline,
      subtasks: [],
      comments: [],
      attachments: [],
      approvalHistory: [],
    });

    updateMeeting(meetingId, {
      actionItems: meeting.actionItems.map((a) =>
        a.id === actionItemId ? { ...a, convertedTaskId: createdTask.id } : a
      ),
    });
    pushToast('Converted to Task', `"${item.title}" added to Project Tasks`);
  };

  // Subscriptions
  const addSubscription = (sub: Omit<Subscription, 'id'>) => {
    const newSub: Subscription = { ...sub, id: generateId('sub') };
    setDb((prev) => ({
      ...prev,
      subscriptions: [newSub, ...prev.subscriptions],
      ...withLog(prev, 'added subscription', 'Subscriptions', newSub.serviceName),
    }));
    pushToast('Subscription added', newSub.serviceName);
  };

  const updateSubscription = (id: string, patch: Partial<Subscription>) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    pushToast('Subscription updated');
  };

  const deleteSubscription = (id: string) => {
    setDb((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.filter((s) => s.id !== id),
    }));
    pushToast('Subscription removed', undefined, 'warning');
  };

  // Notifications & Settings
  const visibleNotifications = useMemo(() => {
    return db.notifications.filter((n) => {
      if (n.clientId && !canAccessClient(n.clientId)) return false;
      if (n.recipientIds && n.recipientIds.length > 0 && !canSeeAllClients) {
        if (!n.recipientIds.includes(currentUser.id)) return false;
      }
      return true;
    });
  }, [db.notifications, canAccessClient, canSeeAllClients, currentUser.id]);

  const triggerNotification = (
    type: NotificationType,
    title: string,
    message: string,
    link: string,
    channel: AppNotification['channel'] = 'In-app',
    meta?: {
      priority?: NotificationPriority;
      dedupeKey?: string;
      recipientIds?: string[];
      clientId?: string;
      sourceModule?: string;
      sourceId?: string;
    }
  ) => {
    setDb((prev) => {
      // Prevent duplicate notifications by dedupeKey
      if (meta?.dedupeKey && prev.notifications.some((n) => n.dedupeKey === meta.dedupeKey && !n.isArchived)) {
        return prev;
      }
      const newNtf: AppNotification = {
        id: generateId('ntf'),
        type,
        priority: meta?.priority ?? 'Normal',
        title,
        message,
        channel,
        isRead: false,
        isArchived: false,
        dedupeKey: meta?.dedupeKey,
        recipientIds: meta?.recipientIds,
        clientId: meta?.clientId,
        sourceModule: meta?.sourceModule,
        sourceId: meta?.sourceId,
        link,
        createdAt: nowStamp(),
      };
      return { ...prev, notifications: [newNtf, ...prev.notifications] };
    });
    pushToast(title, message, 'info');
  };

  const markNotificationRead = (id: string, isRead = true) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead } : n)),
    }));
  };

  const markAllNotificationsRead = () => {
    const visibleIds = new Set(visibleNotifications.map((n) => n.id));
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (visibleIds.has(n.id) ? { ...n, isRead: true } : n)),
    }));
    pushToast('ทำเครื่องหมายอ่านทั้งหมดแล้ว', undefined, 'info');
  };

  const archiveNotification = (id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isArchived: true, isRead: true } : n)),
    }));
    pushToast('จัดเก็บการแจ้งเตือนแล้ว', undefined, 'info');
  };

  const deleteNotification = (id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
    pushToast('ลบการแจ้งเตือนแล้ว', undefined, 'warning');
  };

  const updateNotificationPreference = (
    channel: NotificationPreference['channel'],
    patch: Partial<NotificationPreference>
  ) => {
    setDb((prev) => ({
      ...prev,
      notificationPreferences: prev.notificationPreferences.map((p) =>
        p.channel === channel ? { ...p, ...patch } : p
      ),
    }));
  };

  const updateSettings = (patch: Partial<SystemSettings>) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      ...withLog(prev, 'อัปเดตการตั้งค่าระบบ', 'Settings', prev.settings.companyName),
    }));
    pushToast('บันทึกการตั้งค่าแล้ว');
  };

  // FEATURE 3: CENTRALIZED APPROVAL CENTER (MUTATES ORIGINAL MODULE RECORDS + AUDIT LOG)
  const canApprove =
    currentUser.role === 'Administrator' ||
    currentUser.role === 'Management' ||
    currentUser.role === 'Department Manager';

  const decideApproval = (
    entityType: ApprovalEntityType,
    entityId: string,
    decision: ApprovalDecision,
    comment: string
  ): { ok: boolean; error?: string } => {
    if (!canApprove) {
      pushToast('ไม่มีสิทธิ์อนุมัติ', 'เฉพาะผู้ดูแลระบบ ผู้บริหาร หรือหัวหน้าแผนกเท่านั้น', 'danger');
      return { ok: false, error: 'Unauthorized role' };
    }

    const note = comment.trim() || `${decision} โดย ${currentUser.nickname}`;

    if (entityType === 'Task') {
      const task = db.tasks.find((t) => t.id === entityId);
      if (!task) return { ok: false, error: 'Task not found' };
      const nextStatus: Task['status'] =
        decision === 'Approved' ? 'Completed' : decision === 'Revision Requested' ? 'In Revision' : 'Pending';
      updateTask(task.id, {
        status: nextStatus,
        approvalHistory: [
          ...task.approvalHistory,
          { id: generateId('ap'), action: decision, actor: currentUser.fullName, note, createdAt: nowStamp() },
        ],
      });
      setDb((prev) => ({
        ...prev,
        approvalAuditLogs: [
          {
            id: generateId('aa'),
            entityType: 'Task',
            entityId: task.id,
            entityTitle: task.title,
            clientId: task.clientId,
            requesterId: task.assigneeId,
            reviewerId: currentUser.id,
            reviewerName: currentUser.fullName,
            decision,
            comment: note,
            link: '/projects',
            createdAt: nowStamp(),
          },
          ...prev.approvalAuditLogs,
        ],
      }));
      pushToast(`บันทึกผลอนุมัติงานแล้ว (${decision})`, task.title);
      return { ok: true };
    }

    if (entityType === 'Artwork') {
      const art = db.artworks.find((a) => a.id === entityId);
      if (!art) return { ok: false, error: 'Artwork not found' };
      const nextStatus: Artwork['status'] =
        decision === 'Approved' ? 'Approved' : decision === 'Revision Requested' ? 'Revision' : 'In Progress';
      updateArtwork(art.id, {
        status: nextStatus,
        feedbacks: [
          {
            id: generateId('fb'),
            author: currentUser.fullName,
            comment: `[Approval: ${decision}] ${note}`,
            revisionPoints: decision === 'Revision Requested' ? [note] : [],
            status: decision === 'Approved' ? 'Resolved' : 'Open',
            createdAt: nowStamp(),
          },
          ...art.feedbacks,
        ],
      });
      setDb((prev) => ({
        ...prev,
        approvalAuditLogs: [
          {
            id: generateId('aa'),
            entityType: 'Artwork',
            entityId: art.id,
            entityTitle: art.name,
            clientId: art.clientId,
            requesterId: art.designerId,
            reviewerId: currentUser.id,
            reviewerName: currentUser.fullName,
            decision,
            comment: note,
            link: '/creative',
            createdAt: nowStamp(),
          },
          ...prev.approvalAuditLogs,
        ],
      }));
      triggerNotification(
        decision === 'Revision Requested' ? 'Revision Request' : 'Task Approval',
        `งานกราฟิก ${decision}: ${art.name}`,
        note,
        '/creative',
        'In-app',
        { priority: decision === 'Revision Requested' ? 'High' : 'Normal', clientId: art.clientId, recipientIds: [art.designerId] }
      );
      return { ok: true };
    }

    if (entityType === 'Content') {
      const item = db.contentItems.find((c) => c.id === entityId);
      if (!item) return { ok: false, error: 'Content not found' };
      const nextStatus: ContentItem['status'] =
        decision === 'Approved' ? 'Scheduled' : decision === 'Revision Requested' ? 'Writing' : 'Planning';
      updateContentItem(item.id, { status: nextStatus, updateNotes: note });
      const link = item.websiteId ? `/content/${item.websiteId}` : '/content/all';
      setDb((prev) => ({
        ...prev,
        approvalAuditLogs: [
          {
            id: generateId('aa'),
            entityType: 'Content',
            entityId: item.id,
            entityTitle: item.topic,
            clientId: item.clientId,
            requesterId: item.writerId,
            reviewerId: currentUser.id,
            reviewerName: currentUser.fullName,
            decision,
            comment: note,
            link,
            createdAt: nowStamp(),
          },
          ...prev.approvalAuditLogs,
        ],
      }));
      triggerNotification(
        'Task Approval',
        `บทความ ${decision}: ${item.topic}`,
        note,
        link,
        'In-app',
        { priority: 'Normal', clientId: item.clientId, recipientIds: [item.writerId] }
      );
      return { ok: true };
    }

    if (entityType === 'Leave') {
      const lv = db.leaveRequests.find((l) => l.id === entityId);
      if (!lv) return { ok: false, error: 'Leave request not found' };
      const emp = db.employees.find((e) => e.id === lv.employeeId);
      updateLeaveStatus(lv.id, decision === 'Approved' ? 'Approved' : 'Rejected');
      setDb((prev) => ({
        ...prev,
        approvalAuditLogs: [
          {
            id: generateId('aa'),
            entityType: 'Leave',
            entityId: lv.id,
            entityTitle: `${lv.leaveType} — ${emp?.fullName ?? lv.employeeId} (${lv.days} วัน)`,
            requesterId: lv.employeeId,
            reviewerId: currentUser.id,
            reviewerName: currentUser.fullName,
            decision,
            comment: note,
            link: '/employees',
            createdAt: nowStamp(),
          },
          ...prev.approvalAuditLogs,
        ],
      }));
      return { ok: true };
    }

    return { ok: false, error: 'Unsupported approval entity' };
  };

  // Client Portal external approval handler (strictly scoped to the owning clientId)
  const submitClientPortalDecision = (
    clientId: string,
    entityType: 'Artwork' | 'Task',
    entityId: string,
    decision: 'Approved' | 'Revision Requested',
    comment: string
  ): { ok: boolean; error?: string } => {
    const client = db.clients.find((c) => c.id === clientId);
    if (!client) return { ok: false, error: 'Client not found' };
    const actorLabel = `${client.contactPerson} (${client.brandName})`;
    const note = comment.trim() || (decision === 'Approved' ? 'ลูกค้าอนุมัติผ่าน Client Portal' : 'ลูกค้าขอแก้ไขผ่าน Client Portal');

    if (entityType === 'Artwork') {
      const art = db.artworks.find((a) => a.id === entityId && a.clientId === clientId);
      if (!art) return { ok: false, error: 'Artwork not found for client' };
      const nextStatus: Artwork['status'] = decision === 'Approved' ? 'Approved' : 'Revision';
      updateArtwork(art.id, {
        status: nextStatus,
        feedbacks: [
          {
            id: generateId('fb'),
            author: actorLabel,
            comment: note,
            revisionPoints: decision === 'Revision Requested' ? [note] : [],
            status: decision === 'Approved' ? 'Resolved' : 'Open',
            createdAt: nowStamp(),
          },
          ...art.feedbacks,
        ],
      });
      setDb((prev) => ({
        ...prev,
        approvalAuditLogs: [
          {
            id: generateId('aa'),
            entityType: 'Artwork',
            entityId: art.id,
            entityTitle: art.name,
            clientId,
            requesterId: art.designerId,
            reviewerId: clientId,
            reviewerName: actorLabel,
            decision,
            comment: note,
            link: '/creative',
            createdAt: nowStamp(),
          },
          ...prev.approvalAuditLogs,
        ],
      }));
      triggerNotification(
        decision === 'Approved' ? 'Task Approval' : 'New Client Feedback',
        `[Client Portal] ${client.brandName} ${decision === 'Approved' ? 'อนุมัติงานกราฟิกแล้ว' : 'ส่งจุดแก้ไขงานกราฟิก'}: ${art.name}`,
        note,
        '/creative',
        'In-app',
        { priority: decision === 'Revision Requested' ? 'High' : 'Normal', clientId, recipientIds: [art.designerId] }
      );
      return { ok: true };
    }

    if (entityType === 'Task') {
      const task = db.tasks.find((t) => t.id === entityId && t.clientId === clientId);
      if (!task) return { ok: false, error: 'Task not found for client' };
      const nextStatus: Task['status'] = decision === 'Approved' ? 'Completed' : 'In Revision';
      updateTask(task.id, {
        status: nextStatus,
        approvalHistory: [
          ...task.approvalHistory,
          { id: generateId('ap'), action: decision, actor: actorLabel, note, createdAt: nowStamp() },
        ],
      });
      setDb((prev) => ({
        ...prev,
        approvalAuditLogs: [
          {
            id: generateId('aa'),
            entityType: 'Task',
            entityId: task.id,
            entityTitle: task.title,
            clientId,
            requesterId: task.assigneeId,
            reviewerId: clientId,
            reviewerName: actorLabel,
            decision,
            comment: note,
            link: '/projects',
            createdAt: nowStamp(),
          },
          ...prev.approvalAuditLogs,
        ],
      }));
      triggerNotification(
        decision === 'Approved' ? 'Task Approval' : 'Revision Request',
        `[Client Portal] ${client.brandName} ${decision === 'Approved' ? 'อนุมัติงานแล้ว' : 'ขอแก้ไขงาน'}: ${task.title}`,
        note,
        '/projects',
        'In-app',
        { priority: decision === 'Revision Requested' ? 'High' : 'Normal', clientId, recipientIds: [task.assigneeId] }
      );
      return { ok: true };
    }

    return { ok: false, error: 'Invalid type' };
  };

  // FEATURE 4: RECURRING TASKS & AUTOMATION ENGINE
  const addRecurringRule = (rule: Omit<RecurringTaskRule, 'id' | 'occurrencesGenerated'>) => {
    const newRule: RecurringTaskRule = { ...rule, id: generateId('rec'), occurrencesGenerated: 0 };
    setDb((prev) => ({
      ...prev,
      recurringRules: [newRule, ...(prev.recurringRules ?? [])],
      ...withLog(prev, 'สร้างกฎงานประจำ', 'Automations', newRule.title),
    }));
    pushToast('สร้างงานประจำแล้ว', newRule.title);
  };

  const updateRecurringRule = (id: string, patch: Partial<RecurringTaskRule>) => {
    setDb((prev) => ({
      ...prev,
      recurringRules: (prev.recurringRules ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const deleteRecurringRule = (id: string) => {
    setDb((prev) => ({
      ...prev,
      recurringRules: (prev.recurringRules ?? []).filter((r) => r.id !== id),
    }));
    pushToast('ลบกฎงานประจำแล้ว', undefined, 'warning');
  };

  const runDueRecurringRules = (): number => {
    const todayStr = new Date().toISOString().slice(0, 10);
    let generatedCount = 0;

    setDb((prev) => {
      const nextTasks = [...prev.tasks];
      const nextNotifications = [...prev.notifications];
      const nextLogs = [...(prev.automationLogs ?? [])];

      const nextRules = (prev.recurringRules ?? []).map((rule) => {
        if (!isRecurringRuleDue(rule, todayStr)) return rule;
        const dedupeKey = `rec-${rule.id}-${rule.nextRunDate}`;
        const alreadyExists = nextTasks.some(
          (t) => t.title === rule.title && t.startDate === rule.nextRunDate && t.projectId === rule.projectId
        );
        if (alreadyExists) return rule;

        const newTask: Task = {
          id: generateId('tsk'),
          title: rule.title,
          description: rule.description || `สร้างอัตโนมัติจากงานประจำ (${rule.frequency})`,
          projectId: rule.projectId,
          clientId: rule.clientId,
          assigneeId: rule.assigneeId,
          department: rule.department,
          priority: rule.priority,
          status: 'Pending',
          startDate: rule.nextRunDate,
          deadline: rule.nextRunDate,
          labels: ['งานประจำ'],
          subtasks: [],
          comments: [],
          attachments: [],
          approvalHistory: [],
        };
        nextTasks.unshift(newTask);
        generatedCount++;

        if (!nextNotifications.some((n) => n.dedupeKey === dedupeKey)) {
          nextNotifications.unshift({
            id: generateId('ntf'),
            type: 'Automation Event',
            priority: 'Normal',
            title: `สร้างงานประจำอัตโนมัติ: ${rule.title}`,
            message: `กำหนดส่ง ${rule.nextRunDate} · รอบที่ ${rule.occurrencesGenerated + 1}`,
            channel: 'In-app',
            isRead: false,
            isArchived: false,
            dedupeKey,
            clientId: rule.clientId,
            recipientIds: [rule.assigneeId],
            link: '/projects',
            createdAt: nowStamp(),
          });
        }

        nextLogs.unshift({
          id: generateId('alog'),
          ruleId: rule.id,
          ruleName: `Recurring: ${rule.title}`,
          triggerEvent: 'recurring_due',
          status: 'Success',
          summary: `สร้างงานประจำรอบวันที่ ${rule.nextRunDate} สำเร็จ`,
          retryCount: 0,
          executedAt: nowStamp(),
        });

        const advanced = advanceRuleAfterGeneration(rule, todayStr);
        return { ...rule, ...advanced };
      });

      if (generatedCount === 0) return prev;
      return {
        ...prev,
        tasks: nextTasks,
        notifications: nextNotifications,
        recurringRules: nextRules,
        automationLogs: nextLogs.slice(0, 100),
      };
    });

    if (generatedCount > 0) {
      pushToast(`สร้างงานประจำสำเร็จ ${generatedCount} รายการ`, 'เพิ่มเข้าสู่บอร์ดงานและแจ้งผู้รับผิดชอบแล้ว');
    } else {
      pushToast('ไม่มีงานประจำที่ถึงกำหนดในวันนี้', undefined, 'info');
    }
    return generatedCount;
  };

  const addAutomationRule = (rule: Omit<AutomationRule, 'id' | 'runCount'>) => {
    const newRule: AutomationRule = { ...rule, id: generateId('auto'), runCount: 0 };
    setDb((prev) => ({
      ...prev,
      automationRules: [newRule, ...(prev.automationRules ?? [])],
      ...withLog(prev, 'สร้างกฎ Automation', 'Automations', newRule.name),
    }));
    pushToast('สร้างกฎ Automation แล้ว', newRule.name);
  };

  const toggleAutomationRule = (id: string, isEnabled: boolean) => {
    setDb((prev) => ({
      ...prev,
      automationRules: (prev.automationRules ?? []).map((r) => (r.id === id ? { ...r, isEnabled } : r)),
    }));
  };

  const deleteAutomationRule = (id: string) => {
    setDb((prev) => ({
      ...prev,
      automationRules: (prev.automationRules ?? []).filter((r) => r.id !== id),
    }));
    pushToast('ลบกฎ Automation แล้ว', undefined, 'warning');
  };

  const runAutomationsNow = (): number => {
    const todayStr = new Date().toISOString().slice(0, 10);
    let executed = 0;

    setDb((prev) => {
      const nextNotifications = [...prev.notifications];
      const nextLogs = [...(prev.automationLogs ?? [])];
      const nextTasks = [...prev.tasks];
      let nextRecurring = [...(prev.recurringRules ?? [])];

      const nextRules = (prev.automationRules ?? []).map((rule) => {
        if (!rule.isEnabled) return rule;

        if (rule.triggerType === 'task_overdue') {
          const overdue = nextTasks.filter(
            (t) => t.status !== 'Completed' && (t.status === 'Overdue' || daysUntil(t.deadline) < 0)
          );
          let fired = 0;
          overdue.forEach((t) => {
            const key = `auto-overdue-${t.id}-${todayStr}`;
            if (!nextNotifications.some((n) => n.dedupeKey === key)) {
              nextNotifications.unshift({
                id: generateId('ntf'),
                type: 'Overdue Task',
                priority: 'Urgent',
                title: `[Auto] งานเลยกำหนด: ${t.title}`,
                message: `ครบกำหนดเมื่อ ${t.deadline} กรุณาตรวจสอบและอัปเดตสถานะ`,
                channel: 'In-app',
                isRead: false,
                isArchived: false,
                dedupeKey: key,
                clientId: t.clientId,
                recipientIds: [t.assigneeId],
                link: '/projects',
                createdAt: nowStamp(),
              });
              fired++;
            }
          });
          if (fired > 0) {
            executed++;
            nextLogs.unshift({
              id: generateId('alog'),
              ruleId: rule.id,
              ruleName: rule.name,
              triggerEvent: 'task_overdue',
              status: 'Success',
              summary: `ส่งแจ้งเตือนงานเลยกำหนด ${fired} รายการ`,
              retryCount: 0,
              executedAt: nowStamp(),
            });
            return { ...rule, runCount: rule.runCount + 1, lastRunAt: nowStamp() };
          }
        }

        if (rule.triggerType === 'domain_expiring') {
          const threshold = rule.conditionThresholdDays ?? 30;
          const expiring = prev.websites.filter((w) => daysUntil(w.domain.expirationDate) <= threshold);
          let fired = 0;
          expiring.forEach((w) => {
            const key = `auto-domain-${w.id}-${todayStr}`;
            if (!nextNotifications.some((n) => n.dedupeKey === key)) {
              nextNotifications.unshift({
                id: generateId('ntf'),
                type: 'Domain Expiration',
                priority: 'High',
                title: `[Auto] โดเมนใกล้หมดอายุ: ${w.domain.domainName}`,
                message: `เหลืออีก ${daysUntil(w.domain.expirationDate)} วัน (${w.domain.expirationDate})`,
                channel: 'LINE',
                isRead: false,
                isArchived: false,
                dedupeKey: key,
                clientId: w.clientId,
                recipientIds: [w.responsibleId],
                link: '/websites',
                createdAt: nowStamp(),
              });
              fired++;
            }
          });
          if (fired > 0) {
            executed++;
            nextLogs.unshift({
              id: generateId('alog'),
              ruleId: rule.id,
              ruleName: rule.name,
              triggerEvent: 'domain_expiring',
              status: 'Success',
              summary: `แจ้งเตือนโดเมนใกล้หมดอายุ ${fired} เว็บไซต์`,
              retryCount: 0,
              executedAt: nowStamp(),
            });
            return { ...rule, runCount: rule.runCount + 1, lastRunAt: nowStamp() };
          }
        }

        if (rule.triggerType === 'recurring_due') {
          let spawned = 0;
          nextRecurring = nextRecurring.map((rec) => {
            if (!isRecurringRuleDue(rec, todayStr)) return rec;
            nextTasks.unshift({
              id: generateId('tsk'),
              title: rec.title,
              description: rec.description,
              projectId: rec.projectId,
              clientId: rec.clientId,
              assigneeId: rec.assigneeId,
              department: rec.department,
              priority: rec.priority,
              status: 'Pending',
              startDate: rec.nextRunDate,
              deadline: rec.nextRunDate,
              labels: ['งานประจำ'],
              subtasks: [],
              comments: [],
              attachments: [],
              approvalHistory: [],
            });
            spawned++;
            return { ...rec, ...advanceRuleAfterGeneration(rec, todayStr) };
          });
          if (spawned > 0) {
            executed++;
            nextLogs.unshift({
              id: generateId('alog'),
              ruleId: rule.id,
              ruleName: rule.name,
              triggerEvent: 'recurring_due',
              status: 'Success',
              summary: `สร้างงานประจำตามรอบ ${spawned} รายการ`,
              retryCount: 0,
              executedAt: nowStamp(),
            });
            return { ...rule, runCount: rule.runCount + 1, lastRunAt: nowStamp() };
          }
        }

        return rule;
      });

      return {
        ...prev,
        tasks: nextTasks,
        notifications: nextNotifications,
        recurringRules: nextRecurring,
        automationRules: nextRules,
        automationLogs: nextLogs.slice(0, 100),
      };
    });

    if (executed > 0) {
      pushToast(`รัน Automation สำเร็จ ${executed} กฎ`, 'ตรวจสอบประวัติการทำงานได้ในแท็บ Execution Logs');
    } else {
      pushToast('ตรวจสอบกฎทั้งหมดแล้ว', 'ไม่มีเหตุการณ์ใหม่ที่ต้องรันซ้ำ (ป้องกันการรันซ้ำอัตโนมัติ)', 'info');
    }
    return executed;
  };

  // FEATURE 5: TIME TRACKING & LIVE TIMER
  const startTimer = (payload: { taskId?: string; projectId?: string; clientId?: string; description?: string }) => {
    const task = payload.taskId ? db.tasks.find((t) => t.id === payload.taskId) : undefined;
    setActiveTimer({
      employeeId: currentUser.id,
      taskId: payload.taskId,
      projectId: payload.projectId ?? task?.projectId,
      clientId: payload.clientId ?? task?.clientId,
      description: payload.description ?? task?.title ?? 'กำลังทำงาน',
      startedAt: Date.now(),
      accumulatedSeconds: 0,
      isPaused: false,
    });
    pushToast('เริ่มจับเวลาแล้ว', task?.title ?? payload.description ?? 'กำลังบันทึกเวลา');
  };

  const pauseTimer = () => {
    setActiveTimer((prev) => {
      if (!prev || prev.isPaused) return prev;
      const elapsed = Math.floor((Date.now() - prev.startedAt) / 1000);
      return { ...prev, accumulatedSeconds: prev.accumulatedSeconds + Math.max(0, elapsed), isPaused: true };
    });
  };

  const resumeTimer = () => {
    setActiveTimer((prev) => {
      if (!prev || !prev.isPaused) return prev;
      return { ...prev, startedAt: Date.now(), isPaused: false };
    });
  };

  const discardTimer = () => {
    setActiveTimer(null);
    pushToast('ยกเลิกการจับเวลาแล้ว', undefined, 'warning');
  };

  const addTimeEntry = (
    entry: Omit<TimeEntry, 'id' | 'durationMinutes' | 'createdAt' | 'updatedAt'>
  ): { ok: boolean; error?: string } => {
    const check = validateTimeEntry(entry, db.timeEntries ?? []);
    if (!check.valid) {
      pushToast('ไม่สามารถบันทึกเวลาได้', check.error, 'danger');
      return { ok: false, error: check.error };
    }
    const durationMinutes = calculateDurationMinutes(entry.startTime, entry.endTime);
    const stamp = nowStamp();
    const newEntry: TimeEntry = {
      ...entry,
      id: generateId('te'),
      durationMinutes,
      createdAt: stamp,
      updatedAt: stamp,
    };
    setDb((prev) => ({
      ...prev,
      timeEntries: [newEntry, ...(prev.timeEntries ?? [])],
      ...withLog(prev, 'บันทึกเวลาทำงาน', 'Time Tracking', `${entry.description} (${durationMinutes} นาที)`),
    }));
    pushToast('บันทึกเวลาทำงานสำเร็จ', `${durationMinutes} นาที`);
    return { ok: true };
  };

  const stopTimer = (): { ok: boolean; error?: string } => {
    if (!activeTimer) return { ok: false, error: 'No active timer' };
    const extra = activeTimer.isPaused ? 0 : Math.floor((Date.now() - activeTimer.startedAt) / 1000);
    const totalSeconds = Math.max(60, activeTimer.accumulatedSeconds + extra);
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - totalSeconds * 1000);
    const res = addTimeEntry({
      employeeId: activeTimer.employeeId,
      taskId: activeTimer.taskId,
      projectId: activeTimer.projectId,
      clientId: activeTimer.clientId,
      startTime: startDate.toISOString(),
      endTime: endDate.toISOString(),
      description: activeTimer.description || 'บันทึกจากตัวจับเวลา',
    });
    if (res.ok) setActiveTimer(null);
    return res;
  };

  const updateTimeEntry = (id: string, patch: Partial<TimeEntry>): { ok: boolean; error?: string } => {
    const existing = (db.timeEntries ?? []).find((e) => e.id === id);
    if (!existing) return { ok: false, error: 'Not found' };
    if (!canSeeAllClients && existing.employeeId !== currentUser.id) {
      pushToast('ไม่มีสิทธิ์แก้ไข', 'คุณสามารถแก้ไขได้เฉพาะเวลาของตัวเอง', 'danger');
      return { ok: false, error: 'Unauthorized' };
    }
    const merged = { ...existing, ...patch };
    const check = validateTimeEntry(merged, db.timeEntries ?? [], id);
    if (!check.valid) {
      pushToast('ช่วงเวลาไม่ถูกต้อง', check.error, 'danger');
      return { ok: false, error: check.error };
    }
    const durationMinutes = calculateDurationMinutes(merged.startTime, merged.endTime);
    setDb((prev) => ({
      ...prev,
      timeEntries: (prev.timeEntries ?? []).map((e) =>
        e.id === id ? { ...merged, durationMinutes, updatedAt: nowStamp() } : e
      ),
    }));
    pushToast('อัปเดตบันทึกเวลาแล้ว');
    return { ok: true };
  };

  const deleteTimeEntry = (id: string) => {
    const existing = (db.timeEntries ?? []).find((e) => e.id === id);
    if (existing && !canSeeAllClients && existing.employeeId !== currentUser.id) {
      pushToast('ไม่มีสิทธิ์ลบ', 'คุณสามารถลบได้เฉพาะเวลาของตัวเอง', 'danger');
      return;
    }
    setDb((prev) => ({
      ...prev,
      timeEntries: (prev.timeEntries ?? []).filter((e) => e.id !== id),
    }));
    pushToast('ลบบันทึกเวลาแล้ว', undefined, 'warning');
  };

  const setCredentials = useCallback((items: CredentialItem[]) => {
    setDb((prev) => ({
      ...prev,
      credentials: items,
    }));
  }, []);

  const addReminder = useCallback(
    (title: string, remindAt: string, clientId?: string) => {
      const clean = title.trim();
      if (!clean || !remindAt) return;
      const newRem: QuickReminder = {
        id: generateId('rem'),
        title: clean,
        remindAt,
        done: false,
        createdBy: dbRef.current.currentUserId,
        clientId: clientId || undefined,
        createdAt: nowStamp(),
      };
      setDb((prev) => ({
        ...prev,
        reminders: [newRem, ...(prev.reminders ?? [])],
      }));
      pushToast('ตั้งเตือนความจำแล้ว ⏰', `${clean} (${remindAt.replace('T', ' ')})`);
    },
    [pushToast]
  );

  const toggleReminderDone = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      reminders: (prev.reminders ?? []).map((r) => (r.id === id ? { ...r, done: !r.done } : r)),
    }));
  }, []);

  const snoozeReminder = useCallback(
    (id: string, nextRemindAt: string, label?: string) => {
      setDb((prev) => ({
        ...prev,
        reminders: (prev.reminders ?? []).map((r) =>
          r.id === id ? { ...r, remindAt: nextRemindAt, done: false, notifiedFor: undefined } : r
        ),
      }));
      pushToast('เลื่อนเตือน (Snooze) แล้ว', label ? `เตือนอีกครั้ง: ${label}` : nextRemindAt.replace('T', ' '), 'info');
    },
    [pushToast]
  );

  const deleteReminder = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      reminders: (prev.reminders ?? []).filter((r) => r.id !== id),
    }));
  }, []);

  // Live 30-second watcher for Quick Reminders (fires Toast + Notification Bell when due)
  useEffect(() => {
    const checkDueReminders = () => {
      const reminders = dbRef.current.reminders ?? [];
      if (reminders.length === 0) return;
      const now = Date.now();
      const due = reminders.filter((r) => {
        if (r.done || r.notifiedFor === r.remindAt) return false;
        const ts = new Date(r.remindAt).getTime();
        return !Number.isNaN(ts) && ts <= now;
      });
      if (due.length === 0) return;

      const d = new Date();
      const stamp = `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;

      setDb((prev) => {
        const dueMap = new Map(due.map((r) => [r.id, r]));
        const nextReminders = (prev.reminders ?? []).map((r) =>
          dueMap.has(r.id) ? { ...r, notifiedFor: r.remindAt } : r
        );
        const existingKeys = new Set(prev.notifications.map((n) => n.dedupeKey).filter(Boolean));
        const newNotifs: AppNotification[] = [];
        for (const r of due) {
          const dedupeKey = `rem-${r.id}-${r.remindAt}`;
          if (existingKeys.has(dedupeKey)) continue;
          newNotifs.push({
            id: generateId('ntf'),
            type: 'System Alert',
            priority: 'High',
            title: `⏰ เตือนความจำ: ${r.title}`,
            message: `ถึงเวลาที่ตั้งเตือนไว้ (${r.remindAt.replace('T', ' ')})`,
            channel: 'In-app',
            isRead: false,
            isArchived: false,
            dedupeKey,
            clientId: r.clientId,
            sourceModule: 'Reminders',
            sourceId: r.id,
            link: '/',
            createdAt: stamp,
          });
        }
        return {
          ...prev,
          reminders: nextReminders,
          notifications: newNotifs.length > 0 ? [...newNotifs, ...prev.notifications] : prev.notifications,
        };
      });

      for (const r of due) {
        pushToast(`⏰ เตือนความจำ: ${r.title}`, 'กดปุ่มตั้งเตือนด้านบนเพื่อติ๊กเสร็จหรือเลื่อนเตือน (Snooze)', 'warning');
      }
    };

    checkDueReminders();
    const interval = setInterval(checkDueReminders, 30_000);
    return () => clearInterval(interval);
  }, [pushToast]);

  return (
    <AgencyContext.Provider
      value={{
        db,
        currentUser,
        syncStatus,
        isRemoteSyncEnabled: isSupabaseConfigured,
        canSeeAllClients,
        canAccessClient,
        toasts,
        dismissToast,
        pushToast,
        switchUser,
        resetDemoData,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        addLeaveRequest,
        updateLeaveStatus,
        addClient,
        updateClient,
        deleteClient,
        addProject,
        updateProject,
        deleteProject,
        addTask,
        updateTask,
        deleteTask,
        addArtwork,
        updateArtwork,
        deleteArtwork,
        addContentItem,
        updateContentItem,
        deleteContentItem,
        addSheetColumn,
        renameSheetColumn,
        deleteSheetColumn,
        addWebsite,
        updateWebsite,
        deleteWebsite,
        addAsset,
        deleteAsset,
        addLicense,
        deleteLicense,
        addMeeting,
        updateMeeting,
        deleteMeeting,
        convertActionItemToTask,
        addSubscription,
        updateSubscription,
        deleteSubscription,
        setCredentials,
        addReminder,
        toggleReminderDone,
        snoozeReminder,
        deleteReminder,
        visibleNotifications,
        triggerNotification,
        markNotificationRead,
        markAllNotificationsRead,
        archiveNotification,
        deleteNotification,
        updateNotificationPreference,
        updateSettings,
        canApprove,
        decideApproval,
        submitClientPortalDecision,
        addRecurringRule,
        updateRecurringRule,
        deleteRecurringRule,
        runDueRecurringRules,
        addAutomationRule,
        toggleAutomationRule,
        deleteAutomationRule,
        runAutomationsNow,
        activeTimer,
        startTimer,
        pauseTimer,
        resumeTimer,
        stopTimer,
        discardTimer,
        addTimeEntry,
        updateTimeEntry,
        deleteTimeEntry,
      }}
    >
      {children}
    </AgencyContext.Provider>
  );
};

export function useAgency() {
  const ctx = useContext(AgencyContext);
  if (!ctx) throw new Error('useAgency must be used inside AgencyProvider');
  return ctx;
}
