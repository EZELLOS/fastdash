import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Globe,
  FileText,
  Clock,
  Bell,
  SlidersHorizontal,
  Check,
  CheckCheck,
  ArrowUp,
  ArrowDown,
  Maximize2,
  Minimize2,
  EyeOff,
  RotateCcw,
  Pin,
  NotebookPen,
  CreditCard,
  FolderKanban,
  Palette,
  CalendarRange,
  ArrowUpRight,
  GripVertical,
  Sparkles,
  StickyNote,
  ExternalLink,
  X,
  AlarmClock,
  Wrench,
  Sun,
} from 'lucide-react';
import { PieChart, Pie, Cell } from 'recharts';
import { useAgency } from '@/store/AgencyContext';
import { Badge, Button, Card, ProgressBar, Select, StatCard, statusTone } from '@/components/ui';
import { BrandAvatar } from '@/components/BrandAvatar';
import { QuickReminderModal } from '@/components/QuickReminderModal';
import { cn, daysUntil, formatCurrency, formatDate, thLabel } from '@/lib/utils';
import {
  WORKSPACE_PRESETS,
  WORKSPACE_WIDGET_CATALOG,
  getDefaultPresetForEmployee,
  getPresetWidgets,
  loadWorkspaceConfig,
  saveWorkspaceConfig,
  type SavedWorkspaceConfig,
  type WorkspacePresetId,
  type WorkspaceWidgetId,
  type WorkspaceWidgetItem,
} from '@/lib/workspaceConfig';
import type { ContentWorkflowStatus, WebsiteDailyCheckStatus } from '@/types/agency';

const CONTENT_STAGE_COLORS: Record<ContentWorkflowStatus, string> = {
  Idea: '#A5A1B2',
  Planning: '#B39DF2',
  Writing: '#402D7F',
  Reviewing: '#E9AC50',
  Designing: '#E87586',
  Scheduled: '#6D9CEB',
  Published: '#39B982',
};

const CONTENT_STAGE_TH: Record<ContentWorkflowStatus, string> = {
  Idea: 'ไอเดีย',
  Planning: 'วางแผน',
  Writing: 'กำลังเขียน',
  Reviewing: 'รอตรวจทาน',
  Designing: 'ออกแบบภาพ',
  Scheduled: 'ตั้งเวลาลง',
  Published: 'เผยแพร่แล้ว',
};

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export const DashboardPage: React.FC = () => {
  const {
    db,
    currentUser,
    canAccessClient,
    visibleNotifications,
    updateWebsite,
    updateMeeting,
    pushToast,
  } = useAgency();
  const navigate = useNavigate();

  const [config, setConfig] = useState<SavedWorkspaceConfig>(() => loadWorkspaceConfig(currentUser));
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [pinSelectClientId, setPinSelectClientId] = useState('');
  const [briefingReminderOpen, setBriefingReminderOpen] = useState(false);

  // Guard against overwriting another user's config on profile switch
  const loadedForUserIdRef = useRef<string>(currentUser.id);

  // iOS-style FLIP animation & Pointer Drag state
  const widgetRefs = useRef<Map<WorkspaceWidgetId, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<WorkspaceWidgetId, DOMRect>>(new Map());
  const [activeDrag, setActiveDrag] = useState<{
    id: WorkspaceWidgetId;
    title: string;
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
  } | null>(null);
  const activeDragRef = useRef(activeDrag);
  activeDragRef.current = activeDrag;
  const lastSwapAtRef = useRef<number>(0);

  // Reload per-user workspace config when switching profiles
  useEffect(() => {
    const loaded = loadWorkspaceConfig(currentUser);
    loadedForUserIdRef.current = currentUser.id;
    setConfig(loaded);
    setCustomizeOpen(false);
    setActiveDrag(null);
  }, [currentUser.id]);

  // Persist workspace config automatically per user (only after loaded for that user)
  useEffect(() => {
    if (loadedForUserIdRef.current !== currentUser.id) return;
    saveWorkspaceConfig(currentUser.id, config);
  }, [currentUser.id, config]);

  // Capture current bounding rects of all visible widgets before a layout change (FLIP: First)
  const captureWidgetRects = useCallback(() => {
    const map = new Map<WorkspaceWidgetId, DOMRect>();
    widgetRefs.current.forEach((el, id) => {
      map.set(id, el.getBoundingClientRect());
    });
    prevRectsRef.current = map;
  }, []);

  // FLIP: Invert & Play smooth iOS spring transition whenever widget order or spans change
  useLayoutEffect(() => {
    const prevMap = prevRectsRef.current;
    if (prevMap.size === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      prevRectsRef.current = new Map();
      return;
    }

    widgetRefs.current.forEach((el, id) => {
      const prevRect = prevMap.get(id);
      if (!prevRect) return;
      const nextRect = el.getBoundingClientRect();
      const dx = prevRect.left - nextRect.left;
      const dy = prevRect.top - nextRect.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;

      requestAnimationFrame(() => {
        el.style.transition = 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
      });
    });

    prevRectsRef.current = new Map();
  }, [config.widgets]);

  const todayIso = getTodayIso();

  // Scoped datasets
  const maintainedWebsites = useMemo(
    () => db.websites.filter((w) => canAccessClient(w.clientId) && w.manageWebsite !== false),
    [db.websites, canAccessClient]
  );

  const contentWebsites = useMemo(
    () => db.websites.filter((w) => canAccessClient(w.clientId) && w.manageContent !== false),
    [db.websites, canAccessClient]
  );

  const visibleClients = useMemo(
    () => db.clients.filter((c) => canAccessClient(c.id)),
    [db.clients, canAccessClient]
  );

  const visibleContentItems = useMemo(() => {
    const ids = new Set(contentWebsites.map((w) => w.id));
    return db.contentItems.filter((c) => Boolean(c.websiteId && ids.has(c.websiteId)));
  }, [db.contentItems, contentWebsites]);

  // Consolidated 30-day expiry list across all modules
  const upcomingExpiries = useMemo(() => {
    const list: Array<{
      id: string;
      kindLabel: string;
      name: string;
      date: string;
      daysLeft: number;
      link: string;
    }> = [];

    for (const site of maintainedWebsites) {
      const label = site.domain.domainName || site.name;
      if (site.domain.expirationDate) {
        const d = daysUntil(site.domain.expirationDate);
        if (d <= 30) {
          list.push({ id: `dom-${site.id}`, kindLabel: 'Domain', name: label, date: site.domain.expirationDate, daysLeft: d, link: '/websites' });
        }
      }
      if (!site.hostingManagedByClient && site.hosting.expirationDate) {
        const d = daysUntil(site.hosting.expirationDate);
        if (d <= 30) {
          list.push({ id: `host-${site.id}`, kindLabel: 'Host', name: `${label} (${site.hosting.provider})`, date: site.hosting.expirationDate, daysLeft: d, link: '/websites' });
        }
      }
      if (site.monitor.sslValidUntil) {
        const d = daysUntil(site.monitor.sslValidUntil);
        if (d <= 30) {
          list.push({ id: `ssl-${site.id}`, kindLabel: 'SSL', name: label, date: site.monitor.sslValidUntil, daysLeft: d, link: '/websites' });
        }
      }
    }

    for (const sub of db.subscriptions) {
      const exp = sub.expirationDate || sub.renewalDate;
      if (sub.status === 'Cancelled' || !exp) continue;
      const d = daysUntil(exp);
      if (d <= 30) {
        list.push({ id: `sub-${sub.id}`, kindLabel: 'แพ็กเกจ', name: sub.serviceName, date: exp, daysLeft: d, link: '/subscriptions' });
      }
    }

    for (const lic of db.licenses) {
      if (!lic.expirationDate) continue;
      const d = daysUntil(lic.expirationDate);
      if (d <= 30) {
        list.push({ id: `lic-${lic.id}`, kindLabel: 'ไลเซนส์', name: lic.name, date: lic.expirationDate, daysLeft: d, link: '/assets' });
      }
    }

    return list.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [maintainedWebsites, db.subscriptions, db.licenses]);

  const unreadNotifCount = visibleNotifications.filter((n) => !n.isRead && !n.isArchived).length;
  const checkedTodayCount = maintainedWebsites.filter((w) => Boolean(w.dailyChecks?.[todayIso])).length;
  const uncheckedTodayCount = Math.max(0, maintainedWebsites.length - checkedTodayCount);
  const urgentExpiryCount = upcomingExpiries.filter((e) => e.daysLeft <= 7).length;
  const wpDueCount = maintainedWebsites.filter((w) => {
    const next = w.maintenance?.nextInspection;
    return !next || daysUntil(next) <= 3;
  }).length;
  const activeRemindersCount = (db.reminders ?? []).filter((r) => !r.done).length;
  const dueRemindersCount = (db.reminders ?? []).filter(
    (r) => !r.done && new Date(r.remindAt).getTime() <= Date.now()
  ).length;

  // Workspace mutation helpers (all trigger FLIP spring animation)
  const applyPreset = (presetId: WorkspacePresetId) => {
    captureWidgetRects();
    const preset = WORKSPACE_PRESETS.find((p) => p.id === presetId);
    setConfig((prev) => ({
      ...prev,
      presetId,
      widgets: getPresetWidgets(presetId),
    }));
    if (preset) {
      pushToast('เปลี่ยนรูปแบบ Workspace แล้ว', preset.label, 'info');
    }
  };

  const toggleWidget = (id: WorkspaceWidgetId) => {
    captureWidgetRects();
    setConfig((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    }));
  };

  const toggleSpan = (id: WorkspaceWidgetId) => {
    captureWidgetRects();
    setConfig((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, span: w.span === 'full' ? 'half' : 'full' } : w)),
    }));
  };

  const moveWidget = (id: WorkspaceWidgetId, direction: -1 | 1) => {
    captureWidgetRects();
    setConfig((prev) => {
      const visibleIds = prev.widgets.filter((w) => w.visible).map((w) => w.id);
      const curVisIdx = visibleIds.indexOf(id);
      const targetVisIdx = curVisIdx + direction;
      if (curVisIdx < 0 || targetVisIdx < 0 || targetVisIdx >= visibleIds.length) return prev;
      const targetId = visibleIds[targetVisIdx];

      const next = [...prev.widgets];
      const idxA = next.findIndex((w) => w.id === id);
      const idxB = next.findIndex((w) => w.id === targetId);
      if (idxA < 0 || idxB < 0) return prev;
      const temp = next[idxA];
      next[idxA] = next[idxB];
      next[idxB] = temp;
      return { ...prev, widgets: next };
    });
  };

  const reorderWidgetLive = useCallback(
    (sourceId: WorkspaceWidgetId, targetId: WorkspaceWidgetId) => {
      if (sourceId === targetId) return;
      const now = performance.now();
      if (now - lastSwapAtRef.current < 160) return; // Prevent rapid oscillation during FLIP glide
      lastSwapAtRef.current = now;

      captureWidgetRects();
      setConfig((prev) => {
        const next = [...prev.widgets];
        const fromIdx = next.findIndex((w) => w.id === sourceId);
        const toIdx = next.findIndex((w) => w.id === targetId);
        if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return prev;
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        return { ...prev, widgets: next };
      });
    },
    [captureWidgetRects]
  );

  // iOS-style Pointer Drag + Live Reordering + Viewport Edge Auto-Scroll
  const startPointerDrag = (e: React.PointerEvent, widgetId: WorkspaceWidgetId, title: string) => {
    if (!customizeOpen) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Do not hijack clicks on toolbar action buttons
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;

    const el = widgetRefs.current.get(widgetId);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const offsetX = startX - rect.left;
    const offsetY = startY - rect.top;
    let draggingStarted = false;

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!draggingStarted) {
        if (Math.hypot(dx, dy) < 6) return;
        draggingStarted = true;
        document.body.style.userSelect = 'none';
      }

      ev.preventDefault();
      setActiveDrag({
        id: widgetId,
        title,
        x: ev.clientX,
        y: ev.clientY,
        offsetX,
        offsetY,
        width: rect.width,
        height: Math.min(rect.height, 260),
      });

      // Smooth edge auto-scroll when dragging near top/bottom of viewport
      const edgeZone = 85;
      const scrollContainer = document.querySelector('main');
      if (scrollContainer) {
        if (ev.clientY < edgeZone) {
          scrollContainer.scrollTop -= 12;
        } else if (ev.clientY > window.innerHeight - edgeZone) {
          scrollContainer.scrollTop += 12;
        }
      }

      // Hit-test visible widget rects for live iOS slide-out-of-the-way reorder
      widgetRefs.current.forEach((targetEl, candidateId) => {
        if (candidateId === widgetId) return;
        const r = targetEl.getBoundingClientRect();
        if (
          ev.clientX >= r.left &&
          ev.clientX <= r.right &&
          ev.clientY >= r.top &&
          ev.clientY <= r.bottom
        ) {
          reorderWidgetLive(widgetId, candidateId);
        }
      });
    };

    const onPointerUp = () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      document.body.style.userSelect = '';
      if (draggingStarted) {
        setActiveDrag(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  const resetToDefault = () => {
    captureWidgetRects();
    const defId = getDefaultPresetForEmployee(currentUser);
    setConfig((prev) => ({
      ...prev,
      presetId: defId,
      widgets: getPresetWidgets(defId),
    }));
    pushToast('รีเซ็ต Workspace เป็นค่าเริ่มต้นแล้ว', undefined, 'info');
  };

  const markAllWebsitesOkToday = () => {
    if (maintainedWebsites.length === 0) return;
    maintainedWebsites.forEach((site) => {
      updateWebsite(site.id, {
        dailyChecks: { ...(site.dailyChecks ?? {}), [todayIso]: 'ok' as WebsiteDailyCheckStatus },
      });
    });
    pushToast('ตรวจเว็บไซต์วันนี้ครบแล้ว', `บันทึกสถานะปกติ ${maintainedWebsites.length} เว็บไซต์`);
  };

  const addPinnedClient = () => {
    if (!pinSelectClientId) return;
    setConfig((prev) => ({
      ...prev,
      pinnedClientIds: Array.from(new Set([...prev.pinnedClientIds, pinSelectClientId])),
    }));
    setPinSelectClientId('');
  };

  const removePinnedClient = (clientId: string) => {
    setConfig((prev) => ({
      ...prev,
      pinnedClientIds: prev.pinnedClientIds.filter((id) => id !== clientId),
    }));
  };

  const visibleWidgets = config.widgets.filter((w) => w.visible);
  const currentPreset = WORKSPACE_PRESETS.find((p) => p.id === config.presetId) ?? WORKSPACE_PRESETS[0];

  // Render individual widget body
  const renderWidgetContent = (widget: WorkspaceWidgetItem) => {
    switch (widget.id) {
      case 'kpi_strip': {
        const totalTarget = contentWebsites.reduce((s, w) => s + (w.annualArticleTarget ?? 48), 0);
        const publishedCount = visibleContentItems.filter((c) => c.status === 'Published').length;
        return (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div onClick={() => navigate('/websites')} className="cursor-pointer">
              <StatCard
                label="เว็บไซต์ที่ดูแล"
                value={maintainedWebsites.length}
                subtext={`ตรวจวันนี้แล้ว ${checkedTodayCount}/${maintainedWebsites.length}`}
                icon={<Globe className="w-5 h-5" />}
                accent="purple"
              />
            </div>
            <div onClick={() => navigate('/content')} className="cursor-pointer">
              <StatCard
                label="บทความ AEO / SEO"
                value={`${visibleContentItems.length}/${totalTarget}`}
                subtext={`เผยแพร่แล้ว ${publishedCount} เรื่อง`}
                icon={<FileText className="w-5 h-5" />}
                accent="success"
              />
            </div>
            <div onClick={() => navigate('/websites')} className="cursor-pointer">
              <StatCard
                label="ใกล้หมดอายุ (≤ 30 วัน)"
                value={upcomingExpiries.length}
                subtext={upcomingExpiries.filter((e) => e.daysLeft <= 7).length > 0 ? `เร่งด่วน ≤7 วัน: ${upcomingExpiries.filter((e) => e.daysLeft <= 7).length}` : 'ติดตามรอบ 30/15/7 วัน'}
                icon={<Clock className="w-5 h-5" />}
                accent={upcomingExpiries.some((e) => e.daysLeft <= 7) ? 'danger' : 'warning'}
              />
            </div>
            <div onClick={() => navigate('/notifications')} className="cursor-pointer">
              <StatCard
                label="แจ้งเตือนยังไม่อ่าน"
                value={unreadNotifCount}
                subtext="อัปเดต Real-time"
                icon={<Bell className="w-5 h-5" />}
                accent="purple"
              />
            </div>
          </div>
        );
      }

      case 'content_progress': {
        const inProgressItems = visibleContentItems
          .filter((c) => c.status === 'Writing' || c.status === 'Reviewing' || c.status === 'Designing' || c.status === 'Scheduled')
          .slice(0, 6);

        return (
          <Card className="p-5 space-y-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">ความคืบหน้าบทความ AEO / SEO</h3>
              </div>
              <Button size="sm" variant="ghost" onClick={() => navigate('/content')}>
                ดูทั้งหมด <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </div>

            {/* Mini Brand Pie Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {contentWebsites.slice(0, 3).map((site) => {
                const client = db.clients.find((c) => c.id === site.clientId);
                const items = visibleContentItems.filter((c) => c.websiteId === site.id);
                const target = site.annualArticleTarget ?? 48;
                const remaining = Math.max(0, target - items.length);
                const pct = target > 0 ? Math.min(100, Math.round((items.length / target) * 100)) : 0;
                const pieData = [
                  ...(Object.keys(CONTENT_STAGE_COLORS) as ContentWorkflowStatus[])
                    .map((st) => ({
                      name: CONTENT_STAGE_TH[st],
                      value: items.filter((i) => i.status === st).length,
                      color: CONTENT_STAGE_COLORS[st],
                    }))
                    .filter((s) => s.value > 0),
                  ...(remaining > 0 ? [{ name: 'คงเหลือ', value: remaining, color: '#ECE9F3' }] : []),
                ];
                return (
                  <div
                    key={site.id}
                    onClick={() => navigate(`/content/${site.id}`)}
                    className="p-3 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3] hover:border-[#402D7F] transition-all cursor-pointer flex items-center gap-3"
                  >
                    <div className="relative w-[56px] h-[56px] shrink-0">
                      <PieChart width={56} height={56}>
                        <Pie
                          data={pieData.length > 0 ? pieData : [{ name: 'ว่าง', value: 1, color: '#ECE9F3' }]}
                          dataKey="value"
                          cx="50%"
                          cy="50%"
                          innerRadius={17}
                          outerRadius={26}
                          strokeWidth={0}
                          isAnimationActive={false}
                        >
                          {(pieData.length > 0 ? pieData : [{ name: 'ว่าง', value: 1, color: '#ECE9F3' }]).map((d, i) => (
                            <Cell key={i} fill={d.color} />
                          ))}
                        </Pie>
                      </PieChart>
                      <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-[#28243A] pointer-events-none">
                        {pct}%
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <BrandAvatar client={client} fallbackName={site.name} size="xs" />
                        <p className="text-[13px] font-bold text-[#28243A] truncate">{client?.brandName ?? site.name}</p>
                      </div>
                      <p className="text-[11px] text-[#5E5A72] truncate mt-0.5">{site.domain.domainName}</p>
                      <p className="text-[11px] text-[#402D7F] font-semibold mt-0.5">
                        {items.length}/{target} เรื่อง · เผยแพร่ {items.filter((i) => i.status === 'Published').length}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active Articles In Progress */}
            <div className="space-y-1.5">
              <p className="text-[12px] font-semibold text-[#5E5A72]">บทความที่กำลังดำเนินการ ({inProgressItems.length})</p>
              {inProgressItems.length === 0 ? (
                <p className="text-[12.5px] text-[#706C84] py-3 text-center bg-[#FAF8FE] rounded-xl">
                  ยังไม่มีบทความที่ค้างอยู่
                </p>
              ) : (
                <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[12px] overflow-hidden">
                  {inProgressItems.map((item) => {
                    const site = db.websites.find((w) => w.id === item.websiteId);
                    return (
                      <div
                        key={item.id}
                        onClick={() => navigate(item.websiteId ? `/content/${item.websiteId}` : '/content')}
                        className="px-3.5 py-2.5 bg-white hover:bg-[#FAF8FE] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#28243A] truncate">{item.topic || item.docTitle || 'ยังไม่ระบุหัวข้อ'}</p>
                          <p className="text-[11px] text-[#706C84] truncate">
                            {site?.domain.domainName ?? '-'} · กำหนดส่ง {formatDate(item.publishDate)}
                          </p>
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-full text-[11px] font-semibold text-white shrink-0"
                          style={{ backgroundColor: CONTENT_STAGE_COLORS[item.status] }}
                        >
                          {CONTENT_STAGE_TH[item.status]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>
        );
      }

      case 'website_daily_check': {
        const pct = maintainedWebsites.length > 0 ? Math.round((checkedTodayCount / maintainedWebsites.length) * 100) : 0;
        return (
          <Card className="p-5 space-y-4 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">ตรวจเช็กเว็บไซต์วันนี้</h3>
              </div>
              <Button size="sm" onClick={markAllWebsitesOkToday} disabled={maintainedWebsites.length === 0}>
                <CheckCheck className="w-3.5 h-3.5" /> ปกติทั้งหมดวันนี้
              </Button>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[12px] text-[#5E5A72]">
                <span>ตรวจแล้ววันนี้ <strong className="text-[#28243A]">{checkedTodayCount}/{maintainedWebsites.length}</strong> เว็บ</span>
                <span className="font-semibold text-[#402D7F]">{pct}%</span>
              </div>
              <ProgressBar value={pct} color={pct === 100 ? '#39B982' : '#402D7F'} />
            </div>

            <div className="space-y-1.5 flex-1 overflow-y-auto max-h-[240px] pr-1">
              {maintainedWebsites.length === 0 ? (
                <p className="text-[12.5px] text-[#706C84] py-4 text-center">ยังไม่มีเว็บไซต์ในรายการดูแล</p>
              ) : (
                maintainedWebsites.map((site) => {
                  const st = site.dailyChecks?.[todayIso];
                  return (
                    <div
                      key={site.id}
                      className="px-3 py-2 rounded-[10px] border border-[#ECE9F3] bg-white hover:bg-[#FAF8FE] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <a
                          href={site.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[12.5px] font-semibold text-[#312166] hover:underline inline-flex items-center gap-1 truncate max-w-[200px]"
                        >
                          {site.domain.domainName || site.name} <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next: WebsiteDailyCheckStatus | undefined =
                            !st ? 'ok' : st === 'ok' ? 'warning' : st === 'warning' ? 'down' : undefined;
                          const copy = { ...(site.dailyChecks ?? {}) };
                          if (next) copy[todayIso] = next;
                          else delete copy[todayIso];
                          updateWebsite(site.id, { dailyChecks: copy });
                        }}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors shrink-0',
                          st === 'ok' && 'bg-[#39B982] text-white',
                          st === 'warning' && 'bg-[#E9AC50] text-white',
                          st === 'down' && 'bg-[#E87586] text-white',
                          !st && 'bg-[#F3F0FA] text-[#5E5A72] hover:bg-[#E7DFFC] hover:text-[#402D7F]'
                        )}
                      >
                        {st === 'ok' ? '✓ ปกติ' : st === 'warning' ? '! เฝ้าระวัง' : st === 'down' ? '× ล่ม' : 'กดติ๊กวันนี้'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-2 border-t border-[#F1EEF7] flex justify-end">
              <Button size="sm" variant="ghost" onClick={() => navigate('/websites')}>
                เปิดตารางตรวจรายเดือน <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </Card>
        );
      }

      case 'expiry_alerts': {
        return (
          <Card className="p-5 space-y-3.5 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#C94B5F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">ใกล้หมดอายุ (30 / 15 / 7 วัน)</h3>
              </div>
              <Badge tone={upcomingExpiries.length > 0 ? 'danger' : 'success'}>
                {upcomingExpiries.length} รายการ
              </Badge>
            </div>

            {upcomingExpiries.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-8 text-center bg-[#FAF8FE] rounded-xl">
                <Check className="w-6 h-6 text-[#39B982] mb-1.5" />
                <p className="text-[13px] font-semibold text-[#28243A]">ยังไม่มีรายการใกล้หมดอายุใน 30 วัน</p>
                <p className="text-[11.5px] text-[#706C84]">ระบบตรวจสอบ Domain, Host, SSL, แพ็กเกจ และไลเซนส์อัตโนมัติ</p>
              </div>
            ) : (
              <div className="space-y-2 flex-1 overflow-y-auto max-h-[260px] pr-1">
                {upcomingExpiries.slice(0, 8).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => navigate(item.link)}
                    className="p-3 rounded-[11px] border border-[#ECE9F3] hover:border-[#402D7F] bg-white flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[#F2EDFC] text-[#402D7F] text-[10px] font-bold shrink-0">
                          {item.kindLabel}
                        </span>
                        <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{item.name}</p>
                      </div>
                      <p className="text-[11px] text-[#706C84] mt-0.5">หมดอายุ {formatDate(item.date)}</p>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0',
                        item.daysLeft <= 7
                          ? 'bg-[#E87586]/16 text-[#C94B5F]'
                          : item.daysLeft <= 15
                          ? 'bg-[#E9AC50]/18 text-[#B57B1F]'
                          : 'bg-[#6D9CEB]/16 text-[#3A6EC4]'
                      )}
                    >
                      {item.daysLeft < 0 ? `เลย ${Math.abs(item.daysLeft)} วัน` : `เหลือ ${item.daysLeft} วัน`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      }

      case 'timeline_notes': {
        const openActionItems = db.meetings
          .flatMap((m) =>
            m.actionItems
              .filter((ai) => !ai.done)
              .map((ai) => ({ meetingId: m.id, meetingTopic: m.topic, ...ai }))
          )
          .slice(0, 5);

        return (
          <Card className="p-5 space-y-4 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <NotebookPen className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">โน้ตคุยงาน &amp; Timeline เดือนนี้</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => navigate('/timeline')}>
                  <CalendarRange className="w-3.5 h-3.5" /> แพลนรายเดือน
                </Button>
                <Button size="sm" variant="ghost" onClick={() => navigate('/meetings')}>
                  โน้ตทั้งหมด <ArrowUpRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {openActionItems.length === 0 ? (
              <p className="text-[12.5px] text-[#706C84] py-4 text-center bg-[#FAF8FE] rounded-xl">
                เคลียร์ Action Items จากโน้ตคุยงานครบหมดแล้ว 🎉
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {openActionItems.map((ai) => (
                  <label
                    key={`${ai.meetingId}-${ai.id}`}
                    className="p-3 rounded-[11px] border border-[#ECE9F3] hover:bg-[#FAF8FE] flex items-start gap-2.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={false}
                      onChange={() => {
                        const mtg = db.meetings.find((m) => m.id === ai.meetingId);
                        if (!mtg) return;
                        updateMeeting(mtg.id, {
                          actionItems: mtg.actionItems.map((x) => (x.id === ai.id ? { ...x, done: true } : x)),
                        });
                        pushToast('ติ๊กงานจากโน้ตเสร็จแล้ว', ai.title);
                      }}
                      className="accent-[#402D7F] mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-[#28243A] leading-snug">{ai.title}</p>
                      <p className="text-[11px] text-[#706C84] mt-0.5 truncate">
                        จาก: {ai.meetingTopic} · กำหนด {formatDate(ai.deadline)}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </Card>
        );
      }

      case 'quick_pins': {
        const pinnedClients = visibleClients.filter((c) => config.pinnedClientIds.includes(c.id));
        const unpinnedClients = visibleClients.filter((c) => !config.pinnedClientIds.includes(c.id));
        return (
          <Card className="p-5 space-y-3.5 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pin className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">ทางลัดส่วนตัว (ลูกค้าที่ปักหมุด)</h3>
              </div>
            </div>

            {unpinnedClients.length > 0 && (
              <div className="flex items-center gap-2">
                <Select
                  value={pinSelectClientId}
                  onChange={(e) => setPinSelectClientId(e.target.value)}
                  className="h-8 text-[12px] flex-1"
                >
                  <option value="">+ เลือกลูกค้าเพื่อปักหมุด...</option>
                  {unpinnedClients.map((c) => (
                    <option key={c.id} value={c.id}>{c.brandName}</option>
                  ))}
                </Select>
                <Button size="sm" variant="secondary" onClick={addPinnedClient} disabled={!pinSelectClientId}>
                  ปักหมุด
                </Button>
              </div>
            )}

            {pinnedClients.length === 0 ? (
              <p className="text-[12.5px] text-[#706C84] py-6 text-center bg-[#FAF8FE] rounded-xl flex-1 flex items-center justify-center">
                ยังไม่ได้ปักหมุดลูกค้า — เลือกจากด้านบนเพื่อเข้าถึงไวใน 1 คลิก
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pinnedClients.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => navigate(`/clients/${c.id}`)}
                    className="p-2.5 rounded-[11px] border border-[#ECE9F3] hover:border-[#402D7F] bg-white flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <BrandAvatar client={c} size="sm" />
                      <span className="text-[12.5px] font-semibold text-[#28243A] truncate">{c.brandName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePinnedClient(c.id);
                      }}
                      className="p-1 text-[#8B86A0] hover:text-[#C94B5F] cursor-pointer"
                      title="ถอนหมุด"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      }

      case 'scratchpad': {
        return (
          <Card className="p-5 space-y-3 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">โน้ตช่วยจำส่วนตัว</h3>
              </div>
              <span className="text-[11px] text-[#39B982] font-medium">บันทึกอัตโนมัติ</span>
            </div>
            <textarea
              value={config.scratchpadText}
              onChange={(e) => setConfig((prev) => ({ ...prev, scratchpadText: e.target.value }))}
              placeholder="จดสิ่งที่ต้องทำวันนี้, ลิงก์สำคัญ, หรือไอเดียบทความ... (เก็บเฉพาะเครื่องของคุณ)"
              className="flex-1 min-h-[140px] w-full rounded-[12px] border border-[#ECE9F3] bg-[#FAF8FE]/70 p-3 text-[13px] text-[#28243A] placeholder:text-[#9A95AD] focus:outline-none focus:border-[#402D7F] resize-none"
            />
          </Card>
        );
      }

      case 'subscriptions_summary': {
        const activeSubs = db.subscriptions.filter((s) => s.status !== 'Cancelled');
        const monthlyTotal = activeSubs.reduce(
          (sum, s) => sum + (s.billingCycle === 'Annual' ? Math.round(s.price / 12) : s.price),
          0
        );
        return (
          <Card className="p-5 space-y-3.5 h-full flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">สรุปแพ็กเกจรายเดือน</h3>
              </div>
              <Button size="sm" variant="ghost" onClick={() => navigate('/subscriptions')}>
                จัดการ <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="p-3.5 rounded-[12px] bg-[#FAF8FE] border border-[#ECE9F3] flex items-center justify-between">
              <div>
                <p className="text-[11.5px] text-[#5E5A72]">ค่าใช้จ่ายเฉลี่ยต่อเดือน ({activeSubs.length} บริการ)</p>
                <p className="text-[20px] font-bold text-[#402D7F] mt-0.5">{formatCurrency(monthlyTotal)}/เดือน</p>
              </div>
            </div>
            <div className="space-y-1.5 flex-1">
              {activeSubs.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between text-[12.5px] py-1.5 border-b border-[#F1EEF7] last:border-none">
                  <span className="font-medium text-[#28243A] truncate">{s.serviceName}</span>
                  <span className="text-[#5E5A72] shrink-0">{formatCurrency(s.price)} · {formatDate(s.renewalDate)}</span>
                </div>
              ))}
            </div>
          </Card>
        );
      }

      case 'beta_my_tasks': {
        const myTasks = db.tasks
          .filter((t) => t.status !== 'Completed' && (currentUser.role === 'Administrator' || t.assigneeId === currentUser.id))
          .slice(0, 5);
        return (
          <Card className="p-5 space-y-3.5 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderKanban className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">งานของฉัน (Beta)</h3>
              </div>
              <Button size="sm" variant="ghost" onClick={() => navigate('/projects')}>
                ดูบอร์ดงาน <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            {myTasks.length === 0 ? (
              <p className="text-[12.5px] text-[#706C84] py-4 text-center bg-[#FAF8FE] rounded-xl">ไม่มีงานค้างอยู่</p>
            ) : (
              <div className="space-y-2">
                {myTasks.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => navigate('/projects')}
                    className="p-2.5 rounded-[10px] border border-[#ECE9F3] hover:bg-[#FAF8FE] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{t.title}</p>
                      <p className="text-[11px] text-[#706C84]">กำหนดส่ง {formatDate(t.deadline)}</p>
                    </div>
                    <Badge tone={statusTone(t.status)}>{thLabel(t.status)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      }

      case 'beta_creative_approvals': {
        const reviewArts = db.artworks
          .filter((a) => a.status === 'Internal Review' || a.status === 'Client Review' || a.status === 'Revision')
          .slice(0, 5);
        return (
          <Card className="p-5 space-y-3.5 h-full">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[15px] font-bold text-[#28243A]">กราฟิกรอตรวจ &amp; อนุมัติ (Beta)</h3>
              </div>
              <Button size="sm" variant="ghost" onClick={() => navigate('/creative')}>
                ไปหน้ากราฟิก <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            {reviewArts.length === 0 ? (
              <p className="text-[12.5px] text-[#706C84] py-4 text-center bg-[#FAF8FE] rounded-xl">ไม่มีงานกราฟิกรอตรวจ</p>
            ) : (
              <div className="space-y-2">
                {reviewArts.map((art) => (
                  <div
                    key={art.id}
                    onClick={() => navigate('/creative')}
                    className="p-2.5 rounded-[10px] border border-[#ECE9F3] hover:bg-[#FAF8FE] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{art.name}</p>
                      <p className="text-[11px] text-[#706C84]">เดดไลน์ {formatDate(art.deadline)}</p>
                    </div>
                    <Badge tone={statusTone(art.status)}>{thLabel(art.status)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* My Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-[22px] sm:text-[24px] font-bold text-[#28243A] tracking-tight">
              My Workspace — สวัสดีคุณ{currentUser.nickname || currentUser.fullName}
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F2EDFC] text-[#402D7F] text-[11.5px] font-semibold">
              <Sparkles className="w-3 h-3" /> {currentPreset.shortLabel}
            </span>
          </div>
          <p className="text-[13px] text-[#5E5A72] mt-0.5">
            ปรับแต่งการ์ดข้อมูลและลำดับการทำงานตามตำแหน่งของคุณได้อิสระ (บันทึกเฉพาะผู้ใช้ของคุณ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Role Preset Dropdown */}
          <Select
            value={config.presetId}
            onChange={(e) => applyPreset(e.target.value as WorkspacePresetId)}
            aria-label="เลือกรูปแบบตามตำแหน่ง"
            className="w-auto min-w-[210px] h-9 text-[12.5px]"
          >
            {WORKSPACE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                โหมด: {p.label}
              </option>
            ))}
          </Select>

          <Button
            variant={customizeOpen ? 'primary' : 'secondary'}
            onClick={() => setCustomizeOpen((v) => !v)}
          >
            <SlidersHorizontal className="w-4 h-4" />
            {customizeOpen ? 'เสร็จสิ้นการปรับแต่ง' : 'ปรับแต่ง Workspace'}
          </Button>
        </div>
      </div>

      {/* Morning Briefing — Anti-Forgetfulness Summary Strip */}
      <Card className="p-3.5 sm:p-4 bg-gradient-to-r from-[#FAF8FE] via-white to-[#F4EFFC] border-[#E7DFFC]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-gradient-primary text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sun className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#28243A]">สรุปงานด่วนวันนี้ (กันลืม)</p>
              <p className="text-[11.5px] text-[#5E5A72]">คลิกที่แต่ละรายการเพื่อจัดการได้ทันที</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBriefingReminderOpen(true)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer',
                dueRemindersCount > 0
                  ? 'bg-[#FFF5F7] border-[#F5C6D0] text-[#C94B5F] hover:bg-[#FEE8ED]'
                  : 'bg-white border-[#E4DFF2] text-[#402D7F] hover:bg-[#F2EDFC]'
              )}
            >
              <AlarmClock className="w-3.5 h-3.5" />
              <span>
                เตือนความจำ: <strong>{dueRemindersCount > 0 ? `ถึงเวลา ${dueRemindersCount}` : activeRemindersCount}</strong>
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/websites')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer',
                urgentExpiryCount > 0
                  ? 'bg-[#FFF5F7] border-[#F5C6D0] text-[#C94B5F] hover:bg-[#FEE8ED]'
                  : 'bg-white border-[#E4DFF2] text-[#5E5A72] hover:border-[#402D7F]/40'
              )}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>ใกล้หมดอายุ ≤7 วัน: <strong>{urgentExpiryCount}</strong></span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/websites')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer',
                wpDueCount > 0
                  ? 'bg-[#E9AC50]/14 border-[#E9AC50]/35 text-[#B57B1F] hover:bg-[#E9AC50]/22'
                  : 'bg-white border-[#E4DFF2] text-[#238E60]'
              )}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>อัปเดตปลั๊กอิน WP: <strong>{wpDueCount}</strong></span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/websites')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer',
                uncheckedTodayCount > 0
                  ? 'bg-[#F2EDFC] border-[#D8CBF8] text-[#402D7F] hover:bg-[#E7DFFC]'
                  : 'bg-[#39B982]/12 border-[#39B982]/30 text-[#238E60]'
              )}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>
                {uncheckedTodayCount > 0 ? (
                  <>ยังไม่เช็กเว็บวันนี้: <strong>{uncheckedTodayCount}</strong></>
                ) : (
                  <>เช็กเว็บวันนี้ครบแล้ว ✓</>
                )}
              </span>
            </button>
          </div>
        </div>
      </Card>

      {/* Customize Workspace Panel */}
      {customizeOpen && (
        <Card className="p-5 border-[#402D7F]/30 bg-gradient-to-br from-[#FAF8FE] via-white to-[#F4EFFC] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E7E1F5]">
            <div>
              <h2 className="text-[15px] font-bold text-[#312166]">ปรับแต่งหน้า My Workspace ของคุณ</h2>
              <p className="text-[12px] text-[#5E5A72]">
                เลือก Preset ตามตำแหน่ง หรือติ๊กเปิด/ปิด Widget ด้านล่าง — สามารถลากสลับตำแหน่งและปรับขนาดการ์ด (ครึ่งจอ/เต็มจอ) ได้ตรงมุมขวาบนของแต่ละการ์ด
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={resetToDefault}>
              <RotateCcw className="w-3.5 h-3.5" /> รีเซ็ตค่าเริ่มต้น
            </Button>
          </div>

          {/* Preset Pills */}
          <div className="space-y-1.5">
            <p className="text-[12px] font-semibold text-[#5E5A72]">1. เลือกรูปแบบตั้งต้นตามตำแหน่ง:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {WORKSPACE_PRESETS.map((preset) => {
                const active = config.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={cn(
                      'p-3 rounded-[12px] text-left border transition-all cursor-pointer',
                      active
                        ? 'bg-[#402D7F] text-white border-[#402D7F] shadow-sm'
                        : 'bg-white text-[#28243A] border-[#E7E1F5] hover:border-[#402D7F]/50'
                    )}
                  >
                    <p className="text-[13px] font-bold">{preset.shortLabel}</p>
                    <p className={cn('text-[11px] mt-0.5 line-clamp-2', active ? 'text-white/80' : 'text-[#5E5A72]')}>
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Widget Catalog Checkboxes */}
          <div className="space-y-2">
            <p className="text-[12px] font-semibold text-[#5E5A72]">2. เลือกการ์ดข้อมูล (Widget) ที่ต้องการแสดง:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {WORKSPACE_WIDGET_CATALOG.map((meta) => {
                const item = config.widgets.find((w) => w.id === meta.id);
                const enabled = Boolean(item?.visible);
                return (
                  <label
                    key={meta.id}
                    className={cn(
                      'p-2.5 rounded-[11px] border flex items-start gap-2.5 cursor-pointer transition-colors',
                      enabled
                        ? 'bg-white border-[#402D7F]/40 shadow-2xs'
                        : 'bg-white/60 border-[#ECE9F3] opacity-80 hover:opacity-100'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={() => toggleWidget(meta.id)}
                      className="accent-[#402D7F] mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12.5px] font-semibold text-[#28243A] truncate">{meta.title}</span>
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[9.5px] font-bold shrink-0',
                            meta.category === 'หลัก'
                              ? 'bg-[#F2EDFC] text-[#402D7F]'
                              : meta.category === 'เสริม'
                              ? 'bg-[#39B982]/14 text-[#238E60]'
                              : 'bg-[#E9AC50]/18 text-[#B57B1F]'
                          )}
                        >
                          {meta.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#706C84] line-clamp-1">{meta.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {/* Dynamic Widget Grid */}
      {visibleWidgets.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <p className="text-[15px] font-semibold text-[#28243A]">ยังไม่ได้เปิดแสดงการ์ดใดๆ บนหน้า Workspace</p>
          <Button onClick={() => setCustomizeOpen(true)}>
            <SlidersHorizontal className="w-4 h-4" /> เลือกการ์ดข้อมูลที่ต้องการ
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {visibleWidgets.map((widget, idx) => {
            const meta = WORKSPACE_WIDGET_CATALOG.find((m) => m.id === widget.id);
            const isBeingDragged = activeDrag?.id === widget.id;
            return (
              <div
                key={widget.id}
                ref={(el) => {
                  if (el) widgetRefs.current.set(widget.id, el);
                  else widgetRefs.current.delete(widget.id);
                }}
                onPointerDown={(e) => startPointerDrag(e, widget.id, meta?.title ?? 'Widget')}
                className={cn(
                  widget.span === 'full' ? 'lg:col-span-12' : 'lg:col-span-6',
                  customizeOpen &&
                    !isBeingDragged &&
                    'relative rounded-[18px] ring-2 ring-[#402D7F]/25 hover:ring-[#402D7F]/55 p-1.5 bg-[#FAF8FE]/70 cursor-grab active:cursor-grabbing touch-none shadow-soft-sm hover:shadow-soft-md transition-shadow',
                  isBeingDragged &&
                    'relative rounded-[18px] border-2 border-dashed border-[#402D7F]/45 bg-[#F2EDFC]/55 p-1.5 opacity-35 scale-[0.985] transition-all'
                )}
              >
                {customizeOpen && (
                  <div className="mb-1.5 px-2.5 py-1.5 rounded-[11px] bg-gradient-primary text-white flex items-center justify-between gap-2 text-[11.5px] shadow-xs select-none">
                    <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                      <GripVertical className="w-3.5 h-3.5 shrink-0 opacity-85" />
                      {meta?.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveWidget(widget.id, -1)}
                        disabled={idx === 0}
                        title="เลื่อนขึ้น"
                        className="p-1 rounded-md hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWidget(widget.id, 1)}
                        disabled={idx === visibleWidgets.length - 1}
                        title="เลื่อนลง"
                        className="p-1 rounded-md hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {widget.id !== 'kpi_strip' && (
                        <button
                          type="button"
                          onClick={() => toggleSpan(widget.id)}
                          title={widget.span === 'full' ? 'ย่อเป็นครึ่งจอ' : 'ขยายเต็มจอ'}
                          className="p-1 rounded-md hover:bg-white/20 cursor-pointer"
                        >
                          {widget.span === 'full' ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleWidget(widget.id)}
                        title="ซ่อนการ์ดนี้"
                        className="p-1 rounded-md hover:bg-[#E87586] cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
                {/* Prevent accidental clicks/navigation inside cards while in Customize Mode */}
                <div className={cn(customizeOpen && 'pointer-events-none select-none')}>
                  {renderWidgetContent(widget)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* iOS-style Floating Drag Ghost Portal */}
      {activeDrag &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              left: activeDrag.x - activeDrag.offsetX,
              top: activeDrag.y - activeDrag.offsetY,
              width: activeDrag.width,
              zIndex: 9999,
              pointerEvents: 'none',
            }}
            className="rounded-[18px] bg-white/95 backdrop-blur-md border-2 border-[#402D7F] shadow-[0_24px_48px_rgba(64,45,127,0.28)] p-3 scale-[1.02] rotate-[0.5deg] transition-transform duration-75"
          >
            <div className="px-3 py-2 rounded-[11px] bg-gradient-primary text-white flex items-center justify-between gap-2 text-[12.5px] font-bold">
              <span className="inline-flex items-center gap-2 truncate">
                <GripVertical className="w-4 h-4 shrink-0" />
                {activeDrag.title}
              </span>
              <span className="text-[10.5px] bg-white/20 px-2 py-0.5 rounded-full">กำลังย้าย...</span>
            </div>
            <div className="mt-2.5 h-16 rounded-[11px] bg-gradient-to-br from-[#FAF8FE] to-[#F2EDFC] border border-[#E7DFFC] flex items-center justify-center text-[12px] text-[#5E5A72] font-medium">
              ปล่อยเพื่อวางในตำแหน่งนี้
            </div>
          </div>,
          document.body
        )}

      <QuickReminderModal open={briefingReminderOpen} onClose={() => setBriefingReminderOpen(false)} />
    </div>
  );
};
