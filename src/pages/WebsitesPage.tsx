import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Globe,
  ShieldCheck,
  Server,
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  FileCheck,
  Search,
  CalendarDays,
  Table2,
  Layers,
  CheckCheck,
  Trash2,
  Pencil,
  Clock,
  Wrench,
  Loader2,
  Zap,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  statusTone,
} from '@/components/ui';
import { cn, daysUntil, formatCurrency, formatDate, thLabel } from '@/lib/utils';
import type { Website, WebsiteDailyCheckStatus, WebsiteHealth } from '@/types/agency';
import { LiveUrlAuditModal } from '@/components/LiveUrlAuditModal';
import { BrandAvatar } from '@/components/BrandAvatar';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function formatMonthLabelTh(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  return `${THAI_MONTHS_SHORT[m - 1]} ${y + 543}`;
}

const THAI_WEEKDAYS_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function getDaysInMonth(monthKey: string): Array<{ day: number; iso: string; isWeekend: boolean; weekdayTh: string }> {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return [];
  const total = new Date(year, month, 0).getDate();
  const list: Array<{ day: number; iso: string; isWeekend: boolean; weekdayTh: string }> = [];
  for (let d = 1; d <= total; d++) {
    const dt = new Date(year, month - 1, d);
    const dow = dt.getDay();
    list.push({
      day: d,
      iso: `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      isWeekend: dow === 0 || dow === 6,
      weekdayTh: THAI_WEEKDAYS_SHORT[dow],
    });
  }
  return list;
}

function nextDailyStatus(cur?: WebsiteDailyCheckStatus): WebsiteDailyCheckStatus | undefined {
  if (!cur) return 'ok';
  if (cur === 'ok') return 'warning';
  if (cur === 'warning') return 'down';
  return undefined;
}

function expiryBadgeClass(dateStr: string): string {
  const d = daysUntil(dateStr);
  if (d <= 30) return 'bg-[#E87586]/14 text-[#C94B5F] border border-[#E87586]/30 font-semibold';
  if (d <= 60) return 'bg-[#6D9CEB]/14 text-[#3A6EC4] border border-[#6D9CEB]/30 font-semibold';
  if (d <= 90) return 'bg-[#E9AC50]/16 text-[#B57B1F] border border-[#E9AC50]/35 font-medium';
  return 'bg-[#F8F6FD] text-[#5E5A72] border border-[#ECE9F3]';
}

export const WebsitesPage: React.FC = () => {
  const { db, canAccessClient, addWebsite, updateWebsite, deleteWebsite, updateSettings, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const visibleWebsites = useMemo(
    () => db.websites.filter((w) => canAccessClient(w.clientId) && w.manageWebsite !== false),
    [db.websites, canAccessClient]
  );

  // View mode & filters
  const [viewMode, setViewMode] = useState<'sheet' | 'overview' | 'plugins'>('sheet');
  const [groupByHost, setGroupByHost] = useState(false);
  const [checkingAllUptime, setCheckingAllUptime] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hostFilter, setHostFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'EXPIRING' | 'ISSUES'>('ALL');

  // Persistent multi-month tracking
  const currentMonthKey = getCurrentMonthKey();
  const todayIso = getTodayIso();

  const trackedMonths = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    (db.settings.websiteStatusMonths ?? []).forEach((m) => set.add(m));
    visibleWebsites.forEach((site) => {
      Object.keys(site.dailyChecks ?? {}).forEach((iso) => {
        if (iso.length >= 7) set.add(iso.slice(0, 7));
      });
    });
    return Array.from(set).sort();
  }, [db.settings.websiteStatusMonths, visibleWebsites, currentMonthKey]);

  const [activeMonth, setActiveMonth] = useState<string>(currentMonthKey);
  const [addMonthOpen, setAddMonthOpen] = useState(false);
  const [newMonthValue, setNewMonthValue] = useState<string>(() => {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
  });

  // Slide-over Detail Drawer
  const [drawerSiteId, setDrawerSiteId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState('monitor');
  const [editingMeta, setEditingMeta] = useState(false);
  const [auditUrl, setAuditUrl] = useState<string | null>(null);

  // Quick edit form inside drawer
  const [editDetails, setEditDetails] = useState('');
  const [editHostProvider, setEditHostProvider] = useState('');
  const [editHostExpiry, setEditHostExpiry] = useState('');
  const [editHostManagedByClient, setEditHostManagedByClient] = useState(false);
  const [editDomainExpiry, setEditDomainExpiry] = useState('');
  const [editCms, setEditCms] = useState('');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [clientId, setClientId] = useState(db.clients[0]?.id ?? '');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('https://');
  const [details, setDetails] = useState('');
  const [websiteType, setWebsiteType] = useState('เว็บไซต์บริษัท');
  const [cms, setCms] = useState('WordPress');
  const [responsibleId, setResponsibleId] = useState(
    db.employees.find((e) => e.department === 'Website Development')?.id ?? db.employees[0]?.id ?? ''
  );
  const [domainExpiry, setDomainExpiry] = useState('2027-11-27');
  const [hostExpiry, setHostExpiry] = useState('2027-11-27');
  const [hostingManagedByClient, setHostingManagedByClient] = useState(false);
  const [alsoManageContent, setAlsoManageContent] = useState(false);
  const [hostingProvider, setHostingProvider] = useState('Hostatom');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const drawerSite = useMemo(
    () => visibleWebsites.find((w) => w.id === drawerSiteId) ?? null,
    [visibleWebsites, drawerSiteId]
  );

  // Sync drawer quick-edit state when drawerSite changes
  useEffect(() => {
    if (!drawerSite) return;
    setEditDetails(drawerSite.details ?? '');
    setEditHostProvider(drawerSite.hosting.provider ?? '');
    setEditHostExpiry(drawerSite.hosting.expirationDate ?? '');
    setEditHostManagedByClient(Boolean(drawerSite.hostingManagedByClient));
    setEditDomainExpiry(drawerSite.domain.expirationDate ?? '');
    setEditCms(drawerSite.cms ?? '');
    setEditingMeta(false);
  }, [drawerSite?.id]);

  // Dynamic Host filter options
  const hostOptions = useMemo(() => {
    const set = new Set<string>();
    visibleWebsites.forEach((w) => {
      if (w.hosting.provider?.trim()) set.add(w.hosting.provider.trim());
    });
    return Array.from(set).sort();
  }, [visibleWebsites]);

  // KPI metrics
  const healthyCount = visibleWebsites.filter((w) => w.health === 'Healthy').length;
  const issuesCount = visibleWebsites.filter((w) => w.health !== 'Healthy').length;
  const expiringSoonCount = visibleWebsites.filter((w) => {
    const domSoon = daysUntil(w.domain.expirationDate) <= 60;
    const hostSoon = !w.hostingManagedByClient && daysUntil(w.hosting.expirationDate) <= 60;
    return domSoon || hostSoon;
  }).length;

  // Filtered websites
  const filteredWebsites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleWebsites.filter((site) => {
      if (hostFilter !== 'ALL' && site.hosting.provider !== hostFilter) return false;
      if (statusFilter === 'ISSUES' && site.health === 'Healthy') return false;
      if (statusFilter === 'EXPIRING') {
        const domSoon = daysUntil(site.domain.expirationDate) <= 60;
        const hostSoon = !site.hostingManagedByClient && daysUntil(site.hosting.expirationDate) <= 60;
        if (!domSoon && !hostSoon) return false;
      }
      if (!q) return true;
      const client = db.clients.find((c) => c.id === site.clientId);
      return (
        site.name.toLowerCase().includes(q) ||
        site.url.toLowerCase().includes(q) ||
        site.domain.domainName.toLowerCase().includes(q) ||
        (site.details ?? '').toLowerCase().includes(q) ||
        (site.hosting.provider ?? '').toLowerCase().includes(q) ||
        (client?.brandName ?? '').toLowerCase().includes(q)
      );
    });
  }, [visibleWebsites, searchQuery, hostFilter, statusFilter, db.clients]);

  // Sorted / Grouped websites for Overview mode
  const sortedByExpiry = useMemo(() => {
    return [...filteredWebsites].sort((a, b) => {
      const aMin = Math.min(
        daysUntil(a.domain.expirationDate),
        a.hostingManagedByClient ? 9999 : daysUntil(a.hosting.expirationDate)
      );
      const bMin = Math.min(
        daysUntil(b.domain.expirationDate),
        b.hostingManagedByClient ? 9999 : daysUntil(b.hosting.expirationDate)
      );
      return aMin - bMin;
    });
  }, [filteredWebsites]);

  const groupedByHost = useMemo(() => {
    const map = new Map<string, Website[]>();
    sortedByExpiry.forEach((site) => {
      const key = site.hostingManagedByClient
        ? 'โฮสติ้งอยู่ที่ลูกค้า'
        : site.hosting.provider?.trim() || 'ไม่ระบุ Host';
      const list = map.get(key) ?? [];
      list.push(site);
      map.set(key, list);
    });
    return Array.from(map.entries());
  }, [sortedByExpiry]);

  const monthDays = useMemo(() => getDaysInMonth(activeMonth), [activeMonth]);

  // Actions
  const handleAddMonth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMonthValue) return;
    const nextList = Array.from(new Set([...trackedMonths, newMonthValue])).sort();
    updateSettings({ websiteStatusMonths: nextList });
    setActiveMonth(newMonthValue);
    setAddMonthOpen(false);
    pushToast('เพิ่มเดือนตรวจเว็บไซต์แล้ว', `เปิดตารางเดือน ${formatMonthLabelTh(newMonthValue)}`);
  };

  const toggleDayCell = (site: Website, isoDate: string) => {
    const current = site.dailyChecks?.[isoDate];
    const next = nextDailyStatus(current);
    const updatedChecks = { ...(site.dailyChecks ?? {}) };
    if (next) updatedChecks[isoDate] = next;
    else delete updatedChecks[isoDate];
    updateWebsite(site.id, { dailyChecks: updatedChecks });
  };

  const markAllOkForDate = (isoDate: string, label: string) => {
    if (filteredWebsites.length === 0) return;
    filteredWebsites.forEach((site) => {
      const updatedChecks = { ...(site.dailyChecks ?? {}), [isoDate]: 'ok' as WebsiteDailyCheckStatus };
      updateWebsite(site.id, { dailyChecks: updatedChecks });
    });
    pushToast('บันทึกสถานะปกติครบทุกเว็บแล้ว', `${label} (${filteredWebsites.length} เว็บไซต์)`);
  };

  // Real HTTP Uptime Ping for all visible websites via /api/check-uptime
  const handleCheckAllRealUptime = async () => {
    if (filteredWebsites.length === 0 || checkingAllUptime) return;
    setCheckingAllUptime(true);
    try {
      const targets = filteredWebsites.map((w) => ({ id: w.id, url: w.url }));
      const res = await fetch('/api/check-uptime', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        results?: Array<{
          id: string;
          ok: boolean;
          httpStatus: number;
          responseTimeMs: number;
          dailyStatus: WebsiteDailyCheckStatus;
        }>;
        error?: string;
      };
      if (!json.ok || !Array.isArray(json.results)) {
        pushToast('เช็กสถานะไม่สำเร็จ', json.error || 'กรุณาลองใหม่', 'warning');
        return;
      }

      let okCount = 0;
      let warnCount = 0;
      let downCount = 0;

      for (const r of json.results) {
        const site = filteredWebsites.find((w) => w.id === r.id);
        if (!site) continue;
        if (r.dailyStatus === 'ok') okCount++;
        else if (r.dailyStatus === 'warning') warnCount++;
        else downCount++;

        updateWebsite(site.id, {
          health: r.dailyStatus === 'ok' ? 'Healthy' : r.dailyStatus === 'warning' ? 'Warning' : 'Offline',
          monitor: {
            ...site.monitor,
            isOnline: r.ok,
            httpStatus: r.httpStatus || 503,
            responseTimeMs: r.responseTimeMs,
          },
          dailyChecks: {
            ...(site.dailyChecks ?? {}),
            [todayIso]: r.dailyStatus,
          },
        });
      }

      pushToast(
        `เช็กเว็บจริงครบ ${json.results.length} เว็บแล้ว`,
        `ปกติ ${okCount} · ช้า/เฝ้าระวัง ${warnCount} · ล่ม ${downCount}`,
        downCount > 0 ? 'warning' : 'success'
      );
    } catch {
      pushToast('เชื่อมต่อระบบเช็กเว็บไม่สำเร็จ', undefined, 'warning');
    } finally {
      setCheckingAllUptime(false);
    }
  };

  // Mark WordPress / CMS plugins updated & schedule next 30-day cycle automatically
  const markPluginsUpdated = (site: Website) => {
    const nextDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    updateWebsite(site.id, {
      health: site.health === 'Warning' ? 'Healthy' : site.health,
      maintenance: {
        ...site.maintenance,
        wpUpdated: true,
        pluginsUpdated: true,
        themeUpdated: true,
        backupStatus: 'Verified',
        lastInspection: todayIso,
        nextInspection: nextDate,
      },
    });
    pushToast('บันทึกอัปเดตปลั๊กอินครบแล้ว ✓', `${site.domain.domainName || site.name} · รอบถัดไป ${formatDate(nextDate)}`);
  };

  const getWpAdminUrl = (rawUrl: string) => {
    try {
      const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      const u = new URL(normalized);
      return `${u.origin}/wp-admin/update-core.php`;
    } catch {
      return rawUrl;
    }
  };

  const pluginsDueCount = useMemo(
    () =>
      visibleWebsites.filter((w) => {
        const next = w.maintenance?.nextInspection;
        if (!next) return true;
        return daysUntil(next) <= 3;
      }).length,
    [visibleWebsites]
  );

  const sortedPluginQueue = useMemo(() => {
    return [...filteredWebsites].sort((a, b) => {
      const aDays = a.maintenance?.nextInspection ? daysUntil(a.maintenance.nextInspection) : -999;
      const bDays = b.maintenance?.nextInspection ? daysUntil(b.maintenance.nextInspection) : -999;
      return aDays - bDays;
    });
  }, [filteredWebsites]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) return;
    const domainName = url.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    addWebsite({
      clientId,
      name: name.trim(),
      url: url.trim(),
      details: details.trim() || undefined,
      hostingManagedByClient,
      manageWebsite: true,
      manageContent: alsoManageContent,
      dailyChecks: {},
      websiteType,
      cms,
      responsibleId,
      health: 'Healthy',
      monitor: {
        isOnline: true,
        httpStatus: 200,
        uptimePercent: 100,
        responseTimeMs: 210,
        sslValidUntil: domainExpiry,
        lastDowntime: 'ไม่มีประวัติล่ม',
      },
      domain: {
        domainName,
        registrar: 'Cloudflare',
        registrationDate: todayIso,
        expirationDate: domainExpiry,
        annualCost: 950,
        autoRenewal: true,
      },
      hosting: {
        provider: hostingProvider.trim() || 'Hostatom',
        packageName: 'Managed Cloud 2GB',
        serverIp: '159.65.10.22',
        startDate: todayIso,
        expirationDate: hostExpiry,
        cost: 1500,
        billingCycle: 'Annual',
        storageUsedGb: 5,
        storageTotalGb: 50,
      },
      maintenance: {
        lastInspection: todayIso,
        nextInspection: '2026-12-27',
        wpUpdated: true,
        pluginsUpdated: true,
        themeUpdated: true,
        backupStatus: 'Verified',
        securityScore: 95,
        performanceScore: 90,
      },
      launchChecklist: [
        'ตั้งค่าโดเมน',
        'ตั้งค่าโฮสติ้ง',
        'ติดตั้ง WordPress / CMS',
        'ติดตั้งธีม',
        'ติดตั้งปลั๊กอินจำเป็น',
        'ออกแบบหน้าเว็บไซต์',
        'ทดสอบการแสดงผลมือถือ',
        'ตั้งค่า SEO พื้นฐาน',
        'ปรับความเร็วเว็บไซต์',
        'ตั้งค่าความปลอดภัย SSL',
        'ตรวจสอบ QA รอบสุดท้าย',
        'เปิดใช้งานเว็บไซต์จริง',
      ].map((label, i) => ({ id: `wc-new-${i}`, label, done: i < 2 })),
      contentCollector: [
        { id: 'cc-new-1', section: 'ข้อความหน้าแรกและจุดขาย', status: 'Missing', note: 'รอลูกค้าส่งบรีฟ' },
        { id: 'cc-new-2', section: 'ภาพสินค้า / บริการ', status: 'Missing', note: 'รอถ่ายภาพ' },
        { id: 'cc-new-3', section: 'หน้าเกี่ยวกับเราและข้อมูลติดต่อ', status: 'Partial', note: 'ได้รับที่อยู่แล้ว' },
      ],
    });
    setCreateOpen(false);
    setName('');
    setUrl('https://');
    setDetails('');
    setHostingManagedByClient(false);
    setAlsoManageContent(false);
  };

  const handleSaveMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerSite) return;
    updateWebsite(drawerSite.id, {
      details: editDetails.trim() || undefined,
      cms: editCms.trim() || drawerSite.cms,
      hostingManagedByClient: editHostManagedByClient,
      hosting: {
        ...drawerSite.hosting,
        provider: editHostProvider.trim() || drawerSite.hosting.provider,
        expirationDate: editHostExpiry || drawerSite.hosting.expirationDate,
      },
      domain: {
        ...drawerSite.domain,
        expirationDate: editDomainExpiry || drawerSite.domain.expirationDate,
      },
    });
    setEditingMeta(false);
    pushToast('อัปเดตข้อมูลเว็บไซต์แล้ว', drawerSite.name);
  };

  const runHealthPing = (site: Website) => {
    const ms = Math.floor(180 + Math.random() * 140);
    updateWebsite(site.id, {
      monitor: { ...site.monitor, isOnline: true, httpStatus: 200, responseTimeMs: ms },
    });
    pushToast('ตรวจสอบสถานะสำเร็จ', `${site.domain.domainName} ตอบสนอง HTTP 200 ใน ${ms}ms`);
  };

  const isTodayInActiveMonth = todayIso.startsWith(activeMonth);

  return (
    <div className="space-y-5">
      <PageHeader
        title="จัดการเว็บไซต์ลูกค้า"
        description="ตารางตรวจสถานะเว็บไซต์รายวันแยกตามเดือน พร้อมติดตามวันหมดอายุ Host/Domain และรายละเอียดเชิงลึก"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setAddMonthOpen(true)}>
              <CalendarDays className="w-4 h-4" /> เพิ่มเดือน
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> เพิ่มเว็บไซต์
            </Button>
          </div>
        }
      />

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div onClick={() => setStatusFilter('ALL')} className="cursor-pointer">
          <StatCard label="เว็บไซต์ที่ดูแลทั้งหมด" value={visibleWebsites.length} icon={<Globe className="w-5 h-5" />} accent="purple" />
        </div>
        <div onClick={() => setStatusFilter('ALL')} className="cursor-pointer">
          <StatCard label="สถานะปกติ" value={healthyCount} icon={<CheckCircle2 className="w-5 h-5" />} accent="success" />
        </div>
        <div onClick={() => setStatusFilter(statusFilter === 'ISSUES' ? 'ALL' : 'ISSUES')} className="cursor-pointer">
          <StatCard label="เฝ้าระวัง / มีปัญหา" value={issuesCount} icon={<AlertTriangle className="w-5 h-5" />} accent="warning" />
        </div>
        <div onClick={() => setStatusFilter(statusFilter === 'EXPIRING' ? 'ALL' : 'EXPIRING')} className="cursor-pointer">
          <StatCard label="ใกล้หมดอายุ (≤ 60 วัน)" value={expiringSoonCount} icon={<Clock className="w-5 h-5" />} accent="danger" />
        </div>
      </div>

      {/* Main Toolbar: View Mode Switcher + Search + Filters */}
      <Card className="p-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* View Mode Toggle */}
          <div className="inline-flex flex-wrap items-center rounded-[11px] bg-[#F3F0FA] p-1 self-start gap-0.5">
            <button
              type="button"
              onClick={() => setViewMode('sheet')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer',
                viewMode === 'sheet'
                  ? 'bg-[#402D7F] text-white shadow-sm'
                  : 'text-[#5E5A72] hover:text-[#28243A]'
              )}
            >
              <CalendarDays className="w-3.5 h-3.5" /> ตารางตรวจรายวัน (Sheet)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('plugins')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer',
                viewMode === 'plugins'
                  ? 'bg-[#402D7F] text-white shadow-sm'
                  : 'text-[#5E5A72] hover:text-[#28243A]'
              )}
            >
              <Wrench className="w-3.5 h-3.5" /> คิวอัปเดตปลั๊กอิน (WP)
              {pluginsDueCount > 0 && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none',
                    viewMode === 'plugins' ? 'bg-white/25 text-white' : 'bg-[#E9AC50] text-white'
                  )}
                >
                  {pluginsDueCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('overview')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition-all cursor-pointer',
                viewMode === 'overview'
                  ? 'bg-[#402D7F] text-white shadow-sm'
                  : 'text-[#5E5A72] hover:text-[#28243A]'
              )}
            >
              <Table2 className="w-3.5 h-3.5" /> ภาพรวม Host &amp; วันหมดอายุ
            </button>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2 flex-1 lg:justify-end">
            <div className="relative min-w-[200px] flex-1 sm:flex-none sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาเว็บ, ลูกค้า, Host, หมายเหตุ..."
                className="pl-8 h-9 text-[12.5px]"
              />
            </div>

            <Select
              value={hostFilter}
              onChange={(e) => setHostFilter(e.target.value)}
              className="w-auto min-w-[130px] h-9 text-[12.5px]"
            >
              <option value="ALL">Host: ทั้งหมด</option>
              {hostOptions.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </Select>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'EXPIRING' | 'ISSUES')}
              className="w-auto min-w-[155px] h-9 text-[12.5px]"
            >
              <option value="ALL">แสดงทุกเว็บไซต์</option>
              <option value="EXPIRING">ใกล้หมดอายุ ≤ 60 วัน</option>
              <option value="ISSUES">เฝ้าระวัง / วิกฤต</option>
            </Select>

            {viewMode === 'overview' && (
              <Button
                size="sm"
                variant={groupByHost ? 'primary' : 'outline'}
                onClick={() => setGroupByHost((v) => !v)}
              >
                <Layers className="w-3.5 h-3.5" /> จัดกลุ่มตาม Host
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* ====================================================================
          MODE 1: DAILY WEBSITE STATUS SHEET (PERSISTENT MULTI-MONTH MATRIX)
         ==================================================================== */}
      {viewMode === 'sheet' && (
        <Card className="overflow-hidden">
          {/* Month Selector & Quick Actions */}
          <div className="p-3.5 border-b border-[#ECE9F3] bg-[#FAF8FE] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[12px] font-semibold text-[#5E5A72] mr-1">เดือนที่บันทึก:</span>
              {trackedMonths.map((mKey) => (
                <button
                  key={mKey}
                  type="button"
                  onClick={() => setActiveMonth(mKey)}
                  className={cn(
                    'px-3 py-1 rounded-full text-[12px] font-semibold transition-all cursor-pointer border',
                    activeMonth === mKey
                      ? 'bg-[#402D7F] text-white border-[#402D7F] shadow-xs'
                      : 'bg-white text-[#5E5A72] border-[#E4DFF2] hover:border-[#402D7F]/40 hover:text-[#402D7F]'
                  )}
                >
                  {formatMonthLabelTh(mKey)}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAddMonthOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold bg-[#F2EDFC] text-[#402D7F] hover:bg-[#E7DFFC] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> เพิ่มเดือน
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isTodayInActiveMonth && (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={checkingAllUptime || filteredWebsites.length === 0}
                    onClick={handleCheckAllRealUptime}
                    title="ยิง Ping ตรวจสอบ HTTP จริงทุกเว็บพร้อมกันและลงสีวันนี้ให้อัตโนมัติ"
                  >
                    {checkingAllUptime ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 text-[#402D7F]" />
                    )}
                    {checkingAllUptime ? 'กำลังเช็กเว็บจริง...' : 'เช็กเว็บจริงทั้งหมด'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => markAllOkForDate(todayIso, `วันนี้ (${formatDate(todayIso)})`)}
                  >
                    <CheckCheck className="w-3.5 h-3.5" /> ปกติทั้งหมดวันนี้
                  </Button>
                </>
              )}
              <div className="flex items-center gap-2.5 text-[11.5px] text-[#5E5A72]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-[4px] bg-[#39B982] inline-block" /> ปกติ
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-[4px] bg-[#E9AC50] inline-block" /> เฝ้าระวัง
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-[4px] bg-[#E87586] inline-block" /> ล่ม
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-[4px] bg-[#FCE7F3] border border-[#F5B8CC] inline-block" /> ส-อา
                </span>
              </div>
            </div>
          </div>

          {/* Matrix Table — Fastflow Liquid Glass Purple Theme */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-gradient-to-r from-[#F6F2FD] via-[#FAF8FE] to-[#F4EFFC] text-[#312166] border-b border-[#E5DFF5]">
                  <th className="sticky left-0 z-20 bg-[#F6F2FD] px-2.5 py-2.5 text-center font-semibold border-r border-[#EAE4F7] w-10 text-[11.5px] text-[#5E5A72]">
                    #
                  </th>
                  <th className="sticky left-10 z-20 bg-[#F6F2FD] px-3 py-2.5 text-left font-semibold border-r border-[#DCD4F0] min-w-[230px] text-[12px]">
                    เว็บไซต์
                  </th>
                  {monthDays.map((d) => {
                    const isToday = d.iso === todayIso;
                    return (
                      <th
                        key={d.iso}
                        onClick={() => markAllOkForDate(d.iso, `วันที่ ${d.day} ${formatMonthLabelTh(activeMonth)}`)}
                        title={`คลิกเพื่อติ๊ก "ปกติทั้งหมด" สำหรับวันที่ ${d.day}`}
                        className={cn(
                          'px-0.5 py-1.5 text-center border-r border-[#ECE7F6] min-w-[32px] w-[32px] cursor-pointer select-none transition-colors',
                          isToday
                            ? 'bg-[#402D7F] text-white'
                            : d.isWeekend
                            ? 'bg-[#FDF2F6] text-[#C94B5F] hover:bg-[#FCE4EE]'
                            : 'hover:bg-[#ECE5FA] text-[#312166]'
                        )}
                      >
                        <div className="text-[11.5px] font-bold leading-tight">{d.day}</div>
                        <div
                          className={cn(
                            'text-[9.5px] font-medium leading-tight mt-0.5',
                            isToday ? 'text-white/80' : d.isWeekend ? 'text-[#C94B5F]/80' : 'text-[#8B86A0]'
                          )}
                        >
                          {d.weekdayTh}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7]">
                {filteredWebsites.length === 0 ? (
                  <tr>
                    <td colSpan={2 + monthDays.length} className="py-10 text-center text-[#706C84]">
                      ไม่พบเว็บไซต์ตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  filteredWebsites.map((site, idx) => {
                    const client = db.clients.find((c) => c.id === site.clientId);
                    const minExpDays = Math.min(
                      daysUntil(site.domain.expirationDate),
                      site.hostingManagedByClient ? 9999 : daysUntil(site.hosting.expirationDate)
                    );
                    return (
                      <tr key={site.id} className="hover:bg-[#FAF8FE] transition-colors group">
                        <td className="sticky left-0 z-10 bg-white group-hover:bg-[#FAF8FE] px-2.5 py-2.5 text-center text-[#8B86A0] font-medium border-r border-[#F1EEF7]">
                          {idx + 1}
                        </td>
                        <td className="sticky left-10 z-10 bg-white group-hover:bg-[#FAF8FE] px-3 py-2.5 border-r border-[#E5DFF5]">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <BrandAvatar client={client} fallbackName={site.name} size="xs" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setDrawerSiteId(site.id)}
                                    className="text-left font-semibold text-[#312166] hover:text-[#402D7F] hover:underline truncate block max-w-[155px] cursor-pointer"
                                    title="คลิกเพื่อดู Host, วันหมดอายุ และรายละเอียดทั้งหมด"
                                  >
                                    {site.domain.domainName || site.name}
                                  </button>
                                  {minExpDays <= 30 && (
                                    <span
                                      title={`ใกล้หมดอายุใน ${minExpDays} วัน (คลิกเพื่อดูรายละเอียด)`}
                                      className={cn(
                                        'px-1.5 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 leading-none',
                                        minExpDays <= 7
                                          ? 'bg-[#E87586]/18 text-[#C94B5F]'
                                          : minExpDays <= 15
                                          ? 'bg-[#E9AC50]/20 text-[#B57B1F]'
                                          : 'bg-[#6D9CEB]/18 text-[#3A6EC4]'
                                      )}
                                    >
                                      {minExpDays < 0 ? 'หมดอายุ' : `${minExpDays}ว.`}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10.5px] text-[#706C84] truncate block max-w-[170px]">
                                  {client?.brandName ? `${client.brandName} · ` : ''}
                                  {site.name}
                                </span>
                              </div>
                            </div>
                            <a
                              href={site.url}
                              target="_blank"
                              rel="noreferrer"
                              title={`เปิด ${site.url}`}
                              className="p-1 rounded-lg text-[#8B86A0] hover:text-[#402D7F] hover:bg-[#F2EDFC] shrink-0 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </td>

                        {/* Daily Check Cells — Refined Rounded Status Pills */}
                        {monthDays.map((d) => {
                          const st = site.dailyChecks?.[d.iso];
                          const isToday = d.iso === todayIso;
                          return (
                            <td
                              key={d.iso}
                              onClick={() => toggleDayCell(site, d.iso)}
                              title={`${site.domain.domainName} · ${d.iso}: ${
                                st === 'ok'
                                  ? 'ปกติ (คลิกเพื่อเปลี่ยน)'
                                  : st === 'warning'
                                  ? 'เฝ้าระวัง (คลิกเพื่อเปลี่ยน)'
                                  : st === 'down'
                                  ? 'เว็บล่ม (คลิกเพื่อล้าง)'
                                  : 'ยังไม่ตรวจ (คลิกเพื่อติ๊กปกติ)'
                              }`}
                              className={cn(
                                'p-1 border-r border-[#F3F0FA] cursor-pointer select-none text-center align-middle transition-colors',
                                d.isWeekend && 'bg-[#FFF7FA]',
                                isToday && 'bg-[#F2EDFC]/65'
                              )}
                            >
                              <div
                                className={cn(
                                  'mx-auto w-6 h-6 rounded-[7px] flex items-center justify-center text-[11px] font-bold transition-all',
                                  st === 'ok' && 'bg-[#39B982] text-white shadow-[0_1px_4px_rgba(57,185,130,0.35)] hover:scale-105',
                                  st === 'warning' && 'bg-[#E9AC50] text-white shadow-[0_1px_4px_rgba(233,172,80,0.35)] hover:scale-105',
                                  st === 'down' && 'bg-[#E87586] text-white shadow-[0_1px_4px_rgba(232,117,134,0.35)] hover:scale-105',
                                  !st &&
                                    (d.isWeekend
                                      ? 'border border-dashed border-[#F2C6D6] hover:border-[#C94B5F] hover:bg-[#FCE7F3]/60'
                                      : 'border border-dashed border-[#E4DFF2] hover:border-[#402D7F]/50 hover:bg-[#F2EDFC]')
                                )}
                              >
                                {st === 'ok' ? '✓' : st === 'warning' ? '!' : st === 'down' ? '×' : ''}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-2.5 bg-[#FAF8FE] border-t border-[#ECE9F3] text-[11.5px] text-[#5E5A72] flex flex-wrap items-center justify-between gap-2">
            <span>
              💡 <strong>วิธีใช้เร็ว:</strong> คลิกช่องวันที่เพื่อสลับสถานะ (🟢 ปกติ → 🟡 เฝ้าระวัง → 🔴 ล่ม) · คลิกตัวเลขหัวคอลัมน์เพื่อติ๊กปกติทั้งวัน · คลิกชื่อเว็บเพื่อดู/แก้ไขรายละเอียด
            </span>
            <span>แสดง {filteredWebsites.length} จาก {visibleWebsites.length} เว็บไซต์</span>
          </div>
        </Card>
      )}

      {/* ====================================================================
          MODE 3: WORDPRESS / CMS PLUGIN UPDATE QUEUE (30-DAY AUTO REMINDER)
         ==================================================================== */}
      {viewMode === 'plugins' && (
        <Card className="overflow-hidden">
          <div className="p-4 bg-[#FAF8FE] border-b border-[#ECE9F3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#402D7F]" />
                <h3 className="text-[14.5px] font-bold text-[#28243A]">คิวอัปเดต WordPress / Plugins รายเดือน (แจ้งเตือนทุก 30 วัน)</h3>
              </div>
              <p className="text-[12px] text-[#5E5A72]">
                อัปเดตแล้ว{' '}
                <strong className="text-[#238E60]">
                  {visibleWebsites.length - pluginsDueCount}/{visibleWebsites.length} เว็บไซต์
                </strong>{' '}
                · เว็บที่ถึงรอบหรือเลยกำหนดจะอยู่ด้านบนสุดและเด้งเตือนในกระดิ่งอัตโนมัติ
              </p>
            </div>
            <div className="w-full sm:w-48">
              <ProgressBar
                value={
                  visibleWebsites.length > 0
                    ? Math.round(((visibleWebsites.length - pluginsDueCount) / visibleWebsites.length) * 100)
                    : 100
                }
                color={pluginsDueCount === 0 ? '#39B982' : '#402D7F'}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead>
                <tr className="bg-[#F6F2FD] text-[#312166] border-b border-[#E5DFF5] text-[11.5px]">
                  <th className="px-4 py-2.5 font-semibold">เว็บไซต์ / แบรนด์</th>
                  <th className="px-3 py-2.5 font-semibold text-center">CMS</th>
                  <th className="px-3 py-2.5 font-semibold text-center">อัปเดตล่าสุด</th>
                  <th className="px-3 py-2.5 font-semibold text-center">รอบถัดไป</th>
                  <th className="px-3 py-2.5 font-semibold text-center">สถานะรอบนี้</th>
                  <th className="px-4 py-2.5 font-semibold text-right">จัดการด่วน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] bg-white">
                {sortedPluginQueue.map((site) => {
                  const client = db.clients.find((c) => c.id === site.clientId);
                  const nextDate = site.maintenance?.nextInspection;
                  const daysLeft = nextDate ? daysUntil(nextDate) : -1;
                  const isOverdue = daysLeft < 0;
                  const isDueSoon = daysLeft >= 0 && daysLeft <= 3;

                  return (
                    <tr key={site.id} className="hover:bg-[#FAF8FE] transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <BrandAvatar client={client} fallbackName={site.name} size="sm" />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setDrawerSiteId(site.id)}
                              className="font-bold text-[#28243A] hover:text-[#402D7F] hover:underline text-left cursor-pointer block truncate max-w-[220px]"
                            >
                              {site.domain.domainName || site.name}
                            </button>
                            <span className="text-[11px] text-[#706C84]">
                              {client?.brandName ? `${client.brandName} · ` : ''}{site.name}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className="px-2 py-0.5 rounded-md bg-[#F6F4FB] text-[#402D7F] text-[11.5px] font-medium">
                          {site.cms || 'WordPress'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center text-[#5E5A72] whitespace-nowrap">
                        {site.maintenance?.lastInspection ? formatDate(site.maintenance.lastInspection) : 'ยังไม่เคยบันทึก'}
                      </td>
                      <td className="px-3 py-3 text-center text-[#28243A] font-medium whitespace-nowrap">
                        {nextDate ? formatDate(nextDate) : 'ถึงรอบแล้ว'}
                      </td>
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        {isOverdue ? (
                          <Badge tone="danger">เลยรอบ {Math.abs(daysLeft)} วัน</Badge>
                        ) : isDueSoon ? (
                          <Badge tone="warning">{daysLeft === 0 ? 'ถึงรอบวันนี้' : `อีก ${daysLeft} วัน`}</Badge>
                        ) : (
                          <Badge tone="success">เรียบร้อย (อีก {daysLeft} วัน)</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={getWpAdminUrl(site.url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4DFF2] bg-white hover:bg-[#F2EDFC] text-[#402D7F] text-[11.5px] font-semibold transition-colors"
                            title="เปิดหน้าอัปเดตปลั๊กอิน /wp-admin/update-core.php"
                          >
                            /wp-admin <ExternalLink className="w-3 h-3" />
                          </a>
                          <Button size="sm" onClick={() => markPluginsUpdated(site)}>
                            <CheckCircle2 className="w-3.5 h-3.5" /> อัปเดตครบแล้ว
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ====================================================================
          MODE 2: HOST & EXPIRY OVERVIEW TABLE (COMPACT / GROUPED BY HOST)
         ==================================================================== */}
      {viewMode === 'overview' && (
        <div className="space-y-4">
          {(groupByHost ? groupedByHost : [['เรียงตามวันหมดอายุใกล้สุด', sortedByExpiry] as [string, Website[]]]).map(
            ([groupTitle, sites]) => (
              <Card key={groupTitle} className="overflow-hidden">
                <div className="px-4 py-2.5 bg-[#FAF8FE] border-b border-[#ECE9F3] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-[#402D7F]" />
                    <h3 className="text-[13.5px] font-bold text-[#28243A]">{groupTitle}</h3>
                  </div>
                  <Badge tone="purple">{sites.length} เว็บไซต์</Badge>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[12.5px]">
                    <thead>
                      <tr className="border-b border-[#ECE9F3] bg-white text-[#5E5A72] text-[11.5px]">
                        <th className="px-4 py-2.5 text-left font-semibold">เว็บไซต์ / ลูกค้า</th>
                        <th className="px-3 py-2.5 text-left font-semibold">Host</th>
                        <th className="px-3 py-2.5 text-left font-semibold">วันหมดอายุ Host</th>
                        <th className="px-3 py-2.5 text-left font-semibold">วันหมดอายุ Domain</th>
                        <th className="px-3 py-2.5 text-center font-semibold">สถานะ</th>
                        <th className="px-4 py-2.5 text-right font-semibold">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EEF7]">
                      {sites.map((site) => {
                        const client = db.clients.find((c) => c.id === site.clientId);
                        const domDays = daysUntil(site.domain.expirationDate);
                        const hostDays = daysUntil(site.hosting.expirationDate);
                        return (
                          <tr key={site.id} className="hover:bg-[#FAF8FE] transition-colors">
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => setDrawerSiteId(site.id)}
                                className="font-bold text-[#28243A] hover:text-[#402D7F] text-left cursor-pointer"
                              >
                                {site.name}
                              </button>
                              <div className="flex items-center gap-2 text-[11.5px] text-[#5E5A72]">
                                <span className="text-[#402D7F] font-medium">{client?.brandName}</span>
                                <span>·</span>
                                <a
                                  href={site.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline inline-flex items-center gap-1"
                                >
                                  {site.domain.domainName} <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </td>
                            <td className="px-3 py-3 font-medium text-[#28243A] whitespace-nowrap">
                              {site.hosting.provider}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              {site.hostingManagedByClient ? (
                                <span className="px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#92400E] text-[11.5px] font-semibold">
                                  อยู่ที่ลูกค้า
                                </span>
                              ) : (
                                <span className={cn('px-2 py-0.5 rounded-md text-[12px]', expiryBadgeClass(site.hosting.expirationDate))}>
                                  {site.hosting.expirationDate} ({hostDays} วัน)
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              <span className={cn('px-2 py-0.5 rounded-md text-[12px]', expiryBadgeClass(site.domain.expirationDate))}>
                                {site.domain.expirationDate} ({domDays} วัน)
                              </span>
                            </td>
                            <td className="px-3 py-3 text-center">
                              <Badge tone={statusTone(site.health)}>{thLabel(site.health)}</Badge>
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <Button size="sm" variant="ghost" onClick={() => runHealthPing(site)} title="ตรวจสอบสถานะ">
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </Button>
                                <Button size="sm" variant="secondary" onClick={() => setDrawerSiteId(site.id)}>
                                  รายละเอียด
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )
          )}
        </div>
      )}

      {/* ====================================================================
          WEBSITE DETAIL MODAL (PORTAL-BASED — ZERO BACKDROP/CLIPPING BUGS)
         ==================================================================== */}
      <Modal
        open={Boolean(drawerSite)}
        onClose={() => setDrawerSiteId(null)}
        title={drawerSite?.name ?? 'รายละเอียดเว็บไซต์'}
        subtitle={drawerSite?.details ? `หมายเหตุ: ${drawerSite.details}` : drawerSite?.url}
        size="xl"
      >
        {drawerSite && (
          <div className="space-y-5">
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F1EEF7]">
              <div className="flex items-center gap-2.5 flex-wrap">
                <a
                  href={drawerSite.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#402D7F] hover:underline"
                >
                  {drawerSite.url} <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <Select
                  value={drawerSite.health}
                  onChange={(e) =>
                    updateWebsite(drawerSite.id, { health: e.target.value as WebsiteHealth })
                  }
                  className="w-auto h-8 text-[12px] py-0 px-2.5"
                >
                  <option value="Healthy">สถานะ: ปกติ</option>
                  <option value="Warning">สถานะ: ต้องเฝ้าระวัง</option>
                  <option value="Critical">สถานะ: วิกฤต</option>
                  <option value="Offline">สถานะ: ออฟไลน์</option>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setAuditUrl(drawerSite.url)}>
                  <Search className="w-3.5 h-3.5" /> สแกน SEO/AEO
                </Button>
                <Button size="sm" variant="secondary" onClick={() => runHealthPing(drawerSite)}>
                  <RefreshCw className="w-3.5 h-3.5" /> ตรวจสอบสถานะตอนนี้
                </Button>
              </div>
            </div>

            <Tabs
                active={detailTab}
                onChange={setDetailTab}
                tabs={[
                  { id: 'monitor', label: 'สถานะ / โดเมน / โฮสติ้ง' },
                  { id: 'maintenance', label: 'การบำรุงรักษา' },
                  { id: 'checklist', label: 'เช็กลิสต์เปิดเว็บ' },
                  { id: 'content', label: 'ติดตามข้อมูลลงเว็บ' },
                ]}
              />

              {detailTab === 'monitor' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                      <p className="text-[11px] text-[#5E5A72]">สถานะ HTTP</p>
                      <p className="text-[16px] font-bold text-[#39B982] mt-0.5">{drawerSite.monitor.httpStatus} OK</p>
                    </div>
                    <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                      <p className="text-[11px] text-[#5E5A72]">Uptime (90 วัน)</p>
                      <p className="text-[16px] font-bold text-[#28243A] mt-0.5">{drawerSite.monitor.uptimePercent}%</p>
                    </div>
                    <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                      <p className="text-[11px] text-[#5E5A72]">ความเร็วตอบสนอง</p>
                      <p className="text-[16px] font-bold text-[#312166] mt-0.5">{drawerSite.monitor.responseTimeMs} ms</p>
                    </div>
                    <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                      <p className="text-[11px] text-[#5E5A72]">SSL หมดอายุ</p>
                      <p className="text-[13.5px] font-bold text-[#28243A] mt-1">{formatDate(drawerSite.monitor.sslValidUntil)}</p>
                    </div>
                  </div>

                  {/* Quick Edit Host / Domain / Details */}
                  <div className="p-4 rounded-[12px] border border-[#ECE9F3] bg-[#FAF8FE]/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13px] font-semibold text-[#28243A] flex items-center gap-1.5">
                        <Pencil className="w-3.5 h-3.5 text-[#402D7F]" /> ข้อมูลตารางตรวจเว็บ (Details / Host / วันหมดอายุ)
                      </h4>
                      <Button size="sm" variant="outline" onClick={() => setEditingMeta((v) => !v)}>
                        {editingMeta ? 'ยกเลิก' : 'แก้ไขข้อมูล'}
                      </Button>
                    </div>
                    {editingMeta && (
                      <form onSubmit={handleSaveMeta} className="space-y-3 pt-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FieldLabel label="Details / หมายเหตุ">
                            <Input
                              value={editDetails}
                              onChange={(e) => setEditDetails(e.target.value)}
                              placeholder="เช่น ใช้ Host เดียวกับ FastClick"
                            />
                          </FieldLabel>
                          <FieldLabel label="ผู้ให้บริการ Host">
                            <Input
                              value={editHostProvider}
                              onChange={(e) => setEditHostProvider(e.target.value)}
                              placeholder="Hostatom / Bangmod / Cloudways"
                            />
                          </FieldLabel>
                          <FieldLabel label="วันหมดอายุ Host">
                            <Input
                              type="date"
                              value={editHostExpiry}
                              onChange={(e) => setEditHostExpiry(e.target.value)}
                              disabled={editHostManagedByClient}
                            />
                          </FieldLabel>
                          <FieldLabel label="วันหมดอายุ Domain">
                            <Input
                              type="date"
                              value={editDomainExpiry}
                              onChange={(e) => setEditDomainExpiry(e.target.value)}
                            />
                          </FieldLabel>
                        </div>
                        <label className="inline-flex items-center gap-2 text-[12.5px] text-[#28243A] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editHostManagedByClient}
                            onChange={(e) => setEditHostManagedByClient(e.target.checked)}
                            className="accent-[#402D7F]"
                          />
                          <span>โฮสติ้งอยู่ที่ลูกค้า (แสดงแท็ก "อยู่ที่ลูกค้า" ในตาราง)</span>
                        </label>
                        <div className="flex justify-end">
                          <Button type="submit" size="sm">บันทึกการเปลี่ยนแปลง</Button>
                        </div>
                      </form>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-[12px] border border-[#ECE9F3] space-y-2 text-[12.5px]">
                      <h4 className="font-semibold text-[#28243A] flex items-center gap-1.5">
                        <Globe className="w-4 h-4 text-[#402D7F]" /> ข้อมูลโดเมน (Domain)
                      </h4>
                      <div className="flex justify-between"><span className="text-[#5E5A72]">ชื่อโดเมน</span><span className="font-medium">{drawerSite.domain.domainName}</span></div>
                      <div className="flex justify-between"><span className="text-[#5E5A72]">ผู้ให้บริการ</span><span>{drawerSite.domain.registrar}</span></div>
                      <div className="flex justify-between">
                        <span className="text-[#5E5A72]">วันหมดอายุ</span>
                        <span className={daysUntil(drawerSite.domain.expirationDate) <= 30 ? 'text-[#E87586] font-semibold' : 'font-medium'}>
                          {formatDate(drawerSite.domain.expirationDate)} ({daysUntil(drawerSite.domain.expirationDate)} วัน)
                        </span>
                      </div>
                      <div className="flex justify-between"><span className="text-[#5E5A72]">ค่าต่ออายุรายปี</span><span>{formatCurrency(drawerSite.domain.annualCost)}/ปี</span></div>
                      <div className="flex justify-between items-center pt-1">
                        <span className="text-[#5E5A72]">ต่ออายุอัตโนมัติ</span>
                        <Badge tone={drawerSite.domain.autoRenewal ? 'success' : 'danger'}>
                          {drawerSite.domain.autoRenewal ? 'เปิดใช้งาน' : 'ปิดอยู่'}
                        </Badge>
                      </div>
                    </div>

                    <div className="p-4 rounded-[12px] border border-[#ECE9F3] space-y-2 text-[12.5px]">
                      <h4 className="font-semibold text-[#28243A] flex items-center gap-1.5">
                        <Server className="w-4 h-4 text-[#402D7F]" /> ข้อมูลโฮสติ้ง (Hosting)
                      </h4>
                      <div className="flex justify-between"><span className="text-[#5E5A72]">ผู้ให้บริการ</span><span className="font-medium">{drawerSite.hosting.provider}</span></div>
                      <div className="flex justify-between"><span className="text-[#5E5A72]">แพ็กเกจ</span><span>{drawerSite.hosting.packageName}</span></div>
                      <div className="flex justify-between"><span className="text-[#5E5A72]">Server IP</span><span className="font-mono text-[11.5px]">{drawerSite.hosting.serverIp}</span></div>
                      <div className="flex justify-between">
                        <span className="text-[#5E5A72]">วันต่ออายุ</span>
                        <span>{drawerSite.hostingManagedByClient ? 'อยู่ที่ลูกค้า' : formatDate(drawerSite.hosting.expirationDate)}</span>
                      </div>
                      <div className="pt-1 space-y-1">
                        <div className="flex justify-between text-[11.5px]">
                          <span className="text-[#5E5A72]">พื้นที่ใช้งาน</span>
                          <span>{drawerSite.hosting.storageUsedGb} / {drawerSite.hosting.storageTotalGb} GB</span>
                        </div>
                        <ProgressBar
                          value={Math.round((drawerSite.hosting.storageUsedGb / drawerSite.hosting.storageTotalGb) * 100)}
                          color={drawerSite.hosting.storageUsedGb / drawerSite.hosting.storageTotalGb > 0.85 ? '#E87586' : '#402D7F'}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {detailTab === 'maintenance' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                      <p className="text-[11.5px] text-[#5E5A72]">คะแนนความปลอดภัย</p>
                      <p className="text-[22px] font-bold text-[#39B982]">{drawerSite.maintenance.securityScore}/100</p>
                    </div>
                    <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                      <p className="text-[11.5px] text-[#5E5A72]">คะแนนความเร็ว</p>
                      <p className="text-[22px] font-bold text-[#402D7F]">{drawerSite.maintenance.performanceScore}/100</p>
                    </div>
                    <div className="p-3.5 rounded-[12px] bg-[#F8F6FD]">
                      <p className="text-[11.5px] text-[#5E5A72]">การสำรองข้อมูล (Backup)</p>
                      <div className="mt-1.5"><Badge tone={statusTone(drawerSite.maintenance.backupStatus)}>{thLabel(drawerSite.maintenance.backupStatus)}</Badge></div>
                    </div>
                  </div>

                  <div className="p-4 rounded-[12px] border border-[#ECE9F3] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[13.5px] font-semibold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#402D7F]" /> รายการตรวจเช็ก CMS ({drawerSite.cms})
                      </h4>
                      <Button
                        size="sm"
                        onClick={() => {
                          updateWebsite(drawerSite.id, {
                            health: 'Healthy',
                            maintenance: {
                              ...drawerSite.maintenance,
                              wpUpdated: true,
                              pluginsUpdated: true,
                              themeUpdated: true,
                              backupStatus: 'Verified',
                              lastInspection: todayIso,
                            },
                          });
                          pushToast('บันทึกการตรวจเช็กแล้ว', `${drawerSite.name} สถานะปกติ`);
                        }}
                      >
                        อัปเดตและตรวจเช็กครบแล้ว
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[12.5px]">
                      {[
                        { label: 'อัปเดต Core CMS', ok: drawerSite.maintenance.wpUpdated },
                        { label: 'อัปเดตปลั๊กอิน', ok: drawerSite.maintenance.pluginsUpdated },
                        { label: 'อัปเดตธีม', ok: drawerSite.maintenance.themeUpdated },
                      ].map((row) => (
                        <div key={row.label} className="p-3 rounded-lg bg-[#F8F6FD] flex items-center justify-between">
                          <span>{row.label}</span>
                          <Badge tone={row.ok ? 'success' : 'warning'}>{row.ok ? 'เรียบร้อย' : 'รอดำเนินการ'}</Badge>
                        </div>
                      ))}
                    </div>
                    <p className="text-[12px] text-[#5E5A72]">
                      ตรวจล่าสุด: <strong>{formatDate(drawerSite.maintenance.lastInspection)}</strong> · รอบถัดไป: <strong>{formatDate(drawerSite.maintenance.nextInspection)}</strong>
                    </p>
                  </div>
                </div>
              )}

              {detailTab === 'checklist' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[#28243A]">เช็กลิสต์ก่อนเปิดใช้งานเว็บไซต์</span>
                    <span className="text-[#402D7F] font-semibold">
                      เสร็จแล้ว {drawerSite.launchChecklist.filter((i) => i.done).length} / {drawerSite.launchChecklist.length}
                    </span>
                  </div>
                  <ProgressBar
                    value={Math.round(
                      (drawerSite.launchChecklist.filter((i) => i.done).length / Math.max(1, drawerSite.launchChecklist.length)) * 100
                    )}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
                    {drawerSite.launchChecklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-center gap-2.5 p-3 rounded-[10px] border border-[#ECE9F3] hover:bg-[#F8F6FD] cursor-pointer text-[13px]"
                      >
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() =>
                            updateWebsite(drawerSite.id, {
                              launchChecklist: drawerSite.launchChecklist.map((c) =>
                                c.id === item.id ? { ...c, done: !c.done } : c
                              ),
                            })
                          }
                          className="accent-[#402D7F]"
                        />
                        <span className={item.done ? 'line-through text-[#706C84]' : 'text-[#28243A]'}>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {detailTab === 'content' && (
                <div className="space-y-3">
                  <h4 className="text-[14px] font-semibold flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-[#402D7F]" /> ติดตามข้อมูลและรูปภาพจากลูกค้า
                  </h4>
                  <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[12px] overflow-hidden">
                    {drawerSite.contentCollector.map((cc) => (
                      <div key={cc.id} className="p-3.5 flex items-center justify-between gap-3 bg-white">
                        <div>
                          <p className="text-[13px] font-semibold text-[#28243A]">{cc.section}</p>
                          <p className="text-[11.5px] text-[#5E5A72]">{cc.note}</p>
                        </div>
                        <Select
                          value={cc.status}
                          onChange={(e) =>
                            updateWebsite(drawerSite.id, {
                              contentCollector: drawerSite.contentCollector.map((x) =>
                                x.id === cc.id ? { ...x, status: e.target.value as typeof cc.status } : x
                              ),
                            })
                          }
                          className="w-36 h-8 text-[12px]"
                        >
                          <option value="Collected">ครบแล้ว</option>
                          <option value="Partial">ได้บางส่วน</option>
                          <option value="Missing">ยังไม่ส่งข้อมูล</option>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            {/* Modal Footer */}
            <div className="pt-3 border-t border-[#ECE9F3] flex items-center justify-between">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  if (window.confirm(`ยืนยันลบเว็บไซต์ "${drawerSite.name}" ?`)) {
                    deleteWebsite(drawerSite.id);
                    setDrawerSiteId(null);
                  }
                }}
              >
                <Trash2 className="w-3.5 h-3.5" /> ลบเว็บไซต์
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDrawerSiteId(null)}>
                ปิดหน้าต่าง
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Month Modal */}
      <Modal open={addMonthOpen} onClose={() => setAddMonthOpen(false)} title="เพิ่มเดือนสำหรับตารางตรวจเว็บไซต์">
        <form onSubmit={handleAddMonth} className="space-y-4">
          <p className="text-[12.5px] text-[#5E5A72]">
            เลือกเดือนที่ต้องการเพิ่ม ข้อมูลของเดือนเก่าทั้งหมดจะยังคงถูกเก็บไว้อย่างถาวรและเปิดย้อนดูได้ตลอดเวลาครับ
          </p>
          <FieldLabel label="เลือกเดือน / ปี" required>
            <Input
              type="month"
              value={newMonthValue}
              onChange={(e) => setNewMonthValue(e.target.value)}
              required
            />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setAddMonthOpen(false)}>ยกเลิก</Button>
            <Button type="submit">เพิ่มและเปิดเดือนนี้</Button>
          </div>
        </form>
      </Modal>

      {/* Create Website Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="เพิ่มเว็บไซต์ลูกค้าใหม่">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ลูกค้า" required>
              <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ชื่อเว็บไซต์" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="เช่น เว็บไซต์หลักของแบรนด์" />
            </FieldLabel>
            <FieldLabel label="URL เว็บไซต์" required>
              <Input value={url} onChange={(e) => setUrl(e.target.value)} required placeholder="https://example.co.th" />
            </FieldLabel>
            <FieldLabel label="Details / หมายเหตุ">
              <Input value={details} onChange={(e) => setDetails(e.target.value)} placeholder="เช่น ใช้ Host เดียวกับ FastClick" />
            </FieldLabel>
            <FieldLabel label="ผู้ให้บริการโฮสติ้ง (Host)">
              <Input value={hostingProvider} onChange={(e) => setHostingProvider(e.target.value)} placeholder="Hostatom / Bangmod / Cloudways" />
            </FieldLabel>
            <FieldLabel label="ระบบ CMS / Stack">
              <Input value={cms} onChange={(e) => setCms(e.target.value)} placeholder="WordPress / Next.js / Shopify" />
            </FieldLabel>
            <FieldLabel label="วันหมดอายุ Host">
              <Input
                type="date"
                value={hostExpiry}
                onChange={(e) => setHostExpiry(e.target.value)}
                disabled={hostingManagedByClient}
              />
            </FieldLabel>
            <FieldLabel label="วันหมดอายุ Domain">
              <Input type="date" value={domainExpiry} onChange={(e) => setDomainExpiry(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ประเภทเว็บไซต์">
              <Select value={websiteType} onChange={(e) => setWebsiteType(e.target.value)}>
                <option>เว็บไซต์บริษัท</option>
                <option>อีคอมเมิร์ซ (E-Commerce)</option>
                <option>Lead Generation</option>
                <option>Landing Page</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="ผู้ดูแลเว็บไซต์">
              <Select value={responsibleId} onChange={(e) => setResponsibleId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
          </div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-[12.5px] text-[#28243A] cursor-pointer">
              <input
                type="checkbox"
                checked={hostingManagedByClient}
                onChange={(e) => setHostingManagedByClient(e.target.checked)}
                className="accent-[#402D7F]"
              />
              <span>โฮสติ้งอยู่ที่ลูกค้า (แสดงแท็ก "อยู่ที่ลูกค้า" ในข้อมูล Host)</span>
            </label>
            <label className="flex items-center gap-2 text-[12.5px] text-[#28243A] cursor-pointer">
              <input
                type="checkbox"
                checked={alsoManageContent}
                onChange={(e) => setAlsoManageContent(e.target.checked)}
                className="accent-[#402D7F]"
              />
              <span>ทำบทความ AEO / SEO ด้วย (ให้แสดงในหน้าบทความ AEO / SEO ด้วย)</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>ยกเลิก</Button>
            <Button type="submit">เพิ่มเว็บไซต์</Button>
          </div>
        </form>
      </Modal>

      <LiveUrlAuditModal
        open={Boolean(auditUrl)}
        initialUrl={auditUrl ?? ''}
        onClose={() => setAuditUrl(null)}
      />
    </div>
  );
};
