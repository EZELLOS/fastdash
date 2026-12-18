import React, { useState, useMemo, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Building2,
  Palette,
  CalendarDays,
  CalendarRange,
  FolderKanban,
  Globe,
  HardDrive,
  NotebookPen,
  CreditCard,
  KeyRound,
  Bell,
  Settings,
  Search,
  Plus,
  ChevronLeft,
  ChevronRight,
  Menu,
  Check,
  ChevronDown,
  ClipboardCheck,
  Repeat,
  Timer,
  UserCheck,
  Clock,
  Pause,
  Play,
  Square,
  X,
  LogOut,
  BookOpen,
  FlaskConical,
  Sparkles,
  AlarmClock,
  FileText,
} from 'lucide-react';
import { QuickReminderModal } from '@/components/QuickReminderModal';
import type { SiteMenuGroupKey } from '@/types/agency';
import { useAgency } from '@/store/AgencyContext';
import { Avatar, Badge, Button, Modal, ToastContainer } from '@/components/ui';
import { cn, thLabel } from '@/lib/utils';
import { runGlobalSearch, type GlobalSearchResult } from '@/lib/searchEngine';
import { formatSecondsClock } from '@/lib/timeEngine';
import { FastflowLogo } from '@/components/FastflowLogo';

const RECENT_SEARCH_KEY = 'fastdash_recent_searches';

const NAV_GROUPS: Array<{
  key: SiteMenuGroupKey;
  label: string;
  items: Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    key: 'main',
    label: 'พื้นที่ทำงานหลัก',
    items: [
      { to: '/', label: 'แดชบอร์ดภาพรวม', icon: LayoutDashboard },
      { to: '/timeline', label: 'แพลน Timeline รายเดือน', icon: CalendarRange },
      { to: '/clients', label: 'จัดการลูกค้า', icon: Building2 },
    ],
  },
  {
    key: 'web_content',
    label: 'พื้นที่จัดการเว็บไซต์และคอนเทนต์',
    items: [
      { to: '/content', label: 'บทความ AEO / SEO', icon: CalendarDays },
      { to: '/keywords', label: 'ช่วยคิดคีย์เวิร์ด', icon: Sparkles },
      { to: '/websites', label: 'จัดการเว็บไซต์', icon: Globe },
      { to: '/assets', label: 'คลังไฟล์และเครื่องมือ', icon: HardDrive },
    ],
  },
  {
    key: 'admin',
    label: 'บริหารจัดการและอัตโนมัติ',
    items: [
      { to: '/automations', label: 'งานประจำและอัตโนมัติ', icon: Repeat },
      { to: '/availability', label: 'ตารางความพร้อมทีม', icon: UserCheck },
      { to: '/meetings', label: 'โน้ตและสรุปคุยงาน', icon: NotebookPen },
      { to: '/subscriptions', label: 'จัดการแพ็กเกจรายเดือน', icon: CreditCard },
      { to: '/credentials', label: 'บัญชีและรหัสผ่าน', icon: KeyRound },
      { to: '/notifications', label: 'ศูนย์แจ้งเตือน', icon: Bell },
      { to: '/guide', label: 'คู่มือการใช้งานระบบ', icon: BookOpen },
      { to: '/settings', label: 'ตั้งค่าระบบ', icon: Settings },
    ],
  },
];

export const DEFAULT_MENU_ITEMS_FOR_BUILDER: Array<{
  to: string;
  defaultLabel: string;
  defaultGroup: SiteMenuGroupKey;
}> = [
  ...NAV_GROUPS.flatMap((g) => g.items.map((i) => ({ to: i.to, defaultLabel: i.label, defaultGroup: g.key }))),
  { to: '/creative', defaultLabel: 'กราฟิกและครีเอทีฟ', defaultGroup: 'beta' },
  { to: '/projects', defaultLabel: 'โปรเจกต์และงาน', defaultGroup: 'beta' },
  { to: '/approvals', defaultLabel: 'ศูนย์อนุมัติงาน', defaultGroup: 'beta' },
  { to: '/time-tracking', defaultLabel: 'บันทึกเวลาและภาระงาน', defaultGroup: 'beta' },
  { to: '/employees', defaultLabel: 'พนักงานและการลา', defaultGroup: 'beta' },
];

const BETA_SUBMENU_ITEMS = [
  { to: '/creative', label: 'กราฟิกและครีเอทีฟ', icon: Palette },
  { to: '/projects', label: 'โปรเจกต์และงาน', icon: FolderKanban },
  { to: '/approvals', label: 'ศูนย์อนุมัติงาน', icon: ClipboardCheck },
  { to: '/time-tracking', label: 'บันทึกเวลาและภาระงาน', icon: Timer },
  { to: '/employees', label: 'พนักงานและการลา', icon: Users },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'แดชบอร์ดภาพรวม',
  '/approvals': 'ศูนย์อนุมัติงาน',
  '/automations': 'งานประจำและอัตโนมัติ',
  '/time-tracking': 'บันทึกเวลาและภาระงาน',
  '/availability': 'ตารางความพร้อมทีม',
  '/employees': 'พนักงานและการลา',
  '/clients': 'จัดการลูกค้า',
  '/creative': 'กราฟิกและครีเอทีฟ (Beta)',
  '/timeline': 'แพลน Timeline รายเดือน',
  '/content': 'บทความ AEO / SEO',
  '/keywords': 'ช่วยคิดคีย์เวิร์ด',
  '/projects': 'โปรเจกต์และงาน',
  '/websites': 'จัดการเว็บไซต์',
  '/assets': 'คลังไฟล์และเครื่องมือ',
  '/meetings': 'โน้ตและสรุปคุยงาน',
  '/subscriptions': 'จัดการแพ็กเกจรายเดือน',
  '/credentials': 'บัญชีและรหัสผ่าน',
  '/notifications': 'ศูนย์แจ้งเตือน',
  '/settings': 'ตั้งค่าระบบ',
  '/guide': 'คู่มือการใช้งานระบบ',
};

export const AppLayout: React.FC<{ children: React.ReactNode; onLogout?: () => void }> = ({
  children,
  onLogout,
}) => {
  const {
    db,
    currentUser,
    syncStatus,
    canSeeAllClients,
    canAccessClient,
    visibleNotifications,
    switchUser,
    toasts,
    dismissToast,
    markNotificationRead,
    activeTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
  } = useAgency();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [betaMenuOpen, setBetaMenuOpen] = useState(() =>
    BETA_SUBMENU_ITEMS.some((b) => window.location.pathname.startsWith(b.to))
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCH_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [timerTick, setTimerTick] = useState(0);

  const headerActionsRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const closeAllDropdowns = () => {
    setNotifOpen(false);
    setQuickOpen(false);
    setProfileOpen(false);
  };

  // Close all dropdowns and mobile drawer whenever route changes (C-03)
  useEffect(() => {
    closeAllDropdowns();
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  // Click-outside listener for Header dropdowns (C-03)
  useEffect(() => {
    if (!notifOpen && !quickOpen && !profileOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (headerActionsRef.current && !headerActionsRef.current.contains(e.target as Node)) {
        closeAllDropdowns();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [notifOpen, quickOpen, profileOpen]);

  // Live 1-second tick for top bar timer pill
  useEffect(() => {
    if (!activeTimer || activeTimer.isPaused) return;
    const id = setInterval(() => setTimerTick((v) => v + 1), 1000);
    return () => clearInterval(id);
  }, [activeTimer]);

  const activeTimerSeconds = useMemo(() => {
    if (!activeTimer) return 0;
    const extra = activeTimer.isPaused ? 0 : Math.floor((Date.now() - activeTimer.startedAt) / 1000);
    return activeTimer.accumulatedSeconds + Math.max(0, extra);
  }, [activeTimer, timerTick]);

  const activeNotifs = useMemo(
    () => visibleNotifications.filter((n) => !n.isArchived),
    [visibleNotifications]
  );
  const unreadCount = activeNotifs.filter((n) => !n.isRead).length;

  // Pending approvals badge count (scoped by user permissions)
  const pendingApprovalCount = useMemo(() => {
    const t = db.tasks.filter((x) => canAccessClient(x.clientId) && x.status === 'Pending Approval').length;
    const a = db.artworks.filter(
      (x) => canAccessClient(x.clientId) && (x.status === 'Internal Review' || x.status === 'Client Review')
    ).length;
    const c = db.contentItems.filter((x) => canAccessClient(x.clientId) && x.status === 'Reviewing').length;
    const l = db.leaveRequests.filter((x) => x.status === 'Pending').length;
    return t + a + c + l;
  }, [db.tasks, db.artworks, db.contentItems, db.leaveRequests, canAccessClient]);

  // Ctrl+K / Cmd+K to open search, Escape to close dropdowns / drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        closeAllDropdowns();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        closeAllDropdowns();
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const saveRecentSearch = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((r) => r !== clean)].slice(0, 6);
    setRecentSearches(next);
    try {
      localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const breadcrumbs = useMemo(() => {
    if (location.pathname.startsWith('/clients/')) {
      const id = location.pathname.split('/')[2];
      const client = db.clients.find((c) => c.id === id);
      return [
        { label: 'Fastflow', to: '/' },
        { label: 'จัดการลูกค้า', to: '/clients' },
        { label: client?.brandName ?? 'ข้อมูลลูกค้า', to: location.pathname },
      ];
    }
    if (location.pathname.startsWith('/content/')) {
      const wId = location.pathname.split('/')[2];
      const site = db.websites.find((w) => w.id === wId);
      const client = site ? db.clients.find((c) => c.id === site.clientId) : null;
      return [
        { label: 'Fastflow', to: '/' },
        { label: 'บทความ AEO / SEO', to: '/content' },
        { label: wId === 'all' ? 'ภาพรวมทุกแบรนด์' : client?.brandName ?? site?.name ?? 'รายละเอียดบทความ', to: location.pathname },
      ];
    }
    if (location.pathname.startsWith('/timeline/')) {
      const cId = location.pathname.split('/')[2];
      const client = db.clients.find((c) => c.id === cId);
      return [
        { label: 'Fastflow', to: '/' },
        { label: 'แพลน Timeline รายเดือน', to: '/timeline' },
        { label: client?.brandName ?? 'แพลนรายเดือน', to: location.pathname },
      ];
    }
    const current = ROUTE_TITLES[location.pathname] ?? 'ภาพรวม';
    return location.pathname === '/'
      ? [{ label: 'Fastflow', to: '/' }, { label: 'แดชบอร์ดภาพรวม', to: '/' }]
      : [{ label: 'Fastflow', to: '/' }, { label: current, to: location.pathname }];
  }, [location.pathname, db.clients, db.websites]);

  const currentPageLabel = breadcrumbs[breadcrumbs.length - 1]?.label ?? 'Fastflow';

  // Permission-aware categorized Global Search
  const groupedSearchResults = useMemo(() => {
    const flat = runGlobalSearch(db, {
      query: searchQuery,
      canAccessClient,
      canSeeAllClients,
      currentUserId: currentUser.id,
      limitPerCategory: 5,
    });
    const groups = new Map<string, GlobalSearchResult[]>();
    flat.forEach((item) => {
      const list = groups.get(item.category) ?? [];
      list.push(item);
      groups.set(item.category, list);
    });
    return Array.from(groups.entries());
  }, [db, searchQuery, canAccessClient, canSeeAllClients, currentUser.id]);

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const siteCtrl = db.settings.siteControl;
    const overrides = siteCtrl?.menuOverrides ?? {};
    const customPages = (siteCtrl?.customPages ?? []).filter((p) => p.showInSidebar);

    // Flatten all built-in items and apply user's WordPress-style menu overrides (rename / hide / move group)
    const allBuiltIn = [
      ...NAV_GROUPS.flatMap((g) => g.items.map((item) => ({ ...item, defaultGroup: g.key }))),
      ...BETA_SUBMENU_ITEMS.map((item) => ({ ...item, defaultGroup: 'beta' as SiteMenuGroupKey })),
    ];

    const resolvedByGroup: Record<SiteMenuGroupKey, Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }> }>> = {
      main: [],
      web_content: [],
      admin: [],
      beta: [],
    };

    for (const item of allBuiltIn) {
      const ov = overrides[item.to];
      // Never allow accidentally hiding /settings so admin can always recover
      if (ov?.hidden && item.to !== '/settings') continue;
      const targetGroup: SiteMenuGroupKey = ov?.group ?? item.defaultGroup;
      const label = ov?.label?.trim() || item.label;
      resolvedByGroup[targetGroup].push({ to: item.to, label, icon: item.icon });
    }

    const activeNavGroups = NAV_GROUPS.map((g) => ({
      ...g,
      items: resolvedByGroup[g.key],
    })).filter((g) => g.items.length > 0);
    const activeBetaItems = resolvedByGroup.beta;

    return (
    <div
      className={cn(
        'flex flex-col h-full border-r border-[#ECE9F3]',
        isMobileDrawer ? 'liquid-glass-drawer' : 'liquid-glass'
      )}
    >
      <div
        className={cn(
          'h-16 flex items-center justify-between px-4 border-b border-[#F1EEF7] shrink-0 pt-safe',
          !isMobileDrawer && collapsed && 'justify-center px-2'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <FastflowLogo
            compact={!isMobileDrawer && collapsed}
            customLogoUrl={siteCtrl?.customLogoUrl}
            customName={db.settings.companyName}
          />
        </div>
        {isMobileDrawer ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="ปิดเมนูนำทาง"
            className="h-10 w-10 -mr-1.5 rounded-xl flex items-center justify-center text-[#5E5A72] hover:bg-[#F2EDFC] hover:text-[#402D7F] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'ขยายแถบเมนู' : 'ย่อแถบเมนู'}
            title={collapsed ? 'ขยายแถบเมนู' : 'ย่อแถบเมนู'}
            className="hidden lg:flex h-8 w-8 rounded-lg items-center justify-center text-[#706C84] hover:bg-[#F2EDFC] hover:text-[#402D7F] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Scrollable Navigation with bottom gradient fade indicator (M-05) */}
      <div className="relative flex-1 min-h-0 flex flex-col">
        <nav
          aria-label="เมนูหลัก"
          className="flex-1 overflow-y-auto overscroll-contain py-2.5 px-2.5 pb-6 space-y-3"
        >
          {activeNavGroups.map((group) => (
            <div key={group.label}>
              {(isMobileDrawer || !collapsed) && (
                <p className="px-3 mb-1 text-[11.5px] font-semibold tracking-wide text-[#706C84]">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isNotif = item.to === '/notifications';
                  const isApproval = item.to === '/approvals';
                  const isCompactDesktop = !isMobileDrawer && collapsed;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      onClick={() => setMobileOpen(false)}
                      title={isCompactDesktop ? item.label : undefined}
                      aria-label={isCompactDesktop ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 px-3 rounded-[10px] text-[13px] font-medium transition-all duration-150',
                          isMobileDrawer ? 'min-h-[44px] py-2.5' : 'py-1.5',
                          isCompactDesktop && 'justify-center px-2 py-2',
                          isActive
                            ? 'bg-gradient-primary text-white shadow-sm'
                            : 'text-[#5E5A72] hover:bg-[#F8F6FD] hover:text-[#28243A]'
                        )
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isCompactDesktop && <span className="flex-1 truncate">{item.label}</span>}
                      {!isCompactDesktop && isNotif && unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#C93B52] text-white leading-none">
                          {unreadCount}
                        </span>
                      )}
                      {!isCompactDesktop && isApproval && pendingApprovalCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#B57212] text-white leading-none">
                          {pendingApprovalCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Custom Elementor-style Pages added by Admin */}
          {customPages.length > 0 && (
            <div>
              {(isMobileDrawer || !collapsed) && (
                <p className="px-3 mb-1 text-[11.5px] font-semibold tracking-wide text-[#706C84]">
                  หน้าเพจที่สร้างเอง
                </p>
              )}
              <div className="space-y-0.5">
                {customPages.map((pg) => {
                  const isCompactDesktop = !isMobileDrawer && collapsed;
                  return (
                    <NavLink
                      key={pg.id}
                      to={`/p/${pg.slug}`}
                      onClick={() => setMobileOpen(false)}
                      title={isCompactDesktop ? pg.title : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2.5 px-3 rounded-[10px] text-[13px] font-medium transition-all duration-150',
                          isMobileDrawer ? 'min-h-[44px] py-2.5' : 'py-1.5',
                          isCompactDesktop && 'justify-center px-2 py-2',
                          isActive
                            ? 'bg-gradient-primary text-white shadow-sm'
                            : 'text-[#5E5A72] hover:bg-[#F8F6FD] hover:text-[#28243A]'
                        )
                      }
                    >
                      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isCompactDesktop && <span className="flex-1 truncate">{pg.title}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          )}

          {/* Beta Test collapsible submenu */}
          {activeBetaItems.length > 0 && (
          <div>
            {(isMobileDrawer || !collapsed) && (
              <p className="px-3 mb-1 text-[11.5px] font-semibold tracking-wide text-[#706C84]">
                ทดลองใช้งาน
              </p>
            )}
            <div className="space-y-0.5">
              {(() => {
                const isCompactDesktop = !isMobileDrawer && collapsed;
                const isBetaActive = activeBetaItems.some((b) => location.pathname.startsWith(b.to));
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (isCompactDesktop) {
                          navigate(activeBetaItems[0].to);
                        } else {
                          setBetaMenuOpen((v) => !v);
                        }
                      }}
                      title={isCompactDesktop ? 'Beta Test' : undefined}
                      aria-label={isCompactDesktop ? 'Beta Test' : undefined}
                      aria-expanded={!isCompactDesktop ? betaMenuOpen : undefined}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-3 rounded-[10px] text-[13px] font-medium transition-all duration-150 cursor-pointer',
                        isMobileDrawer ? 'min-h-[44px] py-2.5' : 'py-1.5',
                        isCompactDesktop && 'justify-center px-2 py-2',
                        isBetaActive && !betaMenuOpen
                          ? 'bg-gradient-primary text-white shadow-sm'
                          : isBetaActive
                          ? 'bg-[#F2EDFC] text-[#402D7F]'
                          : 'text-[#5E5A72] hover:bg-[#F8F6FD] hover:text-[#28243A]'
                      )}
                    >
                      <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isCompactDesktop && (
                        <>
                          <span className="flex-1 text-left truncate">Beta Test</span>
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded-full bg-[#402D7F]/12 text-[#402D7F] leading-none">
                            Beta
                          </span>
                          <ChevronDown
                            className={cn(
                              'w-3.5 h-3.5 shrink-0 transition-transform duration-150',
                              betaMenuOpen ? 'rotate-180' : ''
                            )}
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>

                    {!isCompactDesktop && betaMenuOpen && (
                      <div className="ml-4 pl-2.5 border-l border-[#E6E0F5] space-y-0.5 pt-0.5">
                        {activeBetaItems.map((sub) => {
                          const SubIcon = sub.icon;
                          return (
                            <NavLink
                              key={sub.to}
                              to={sub.to}
                              onClick={() => setMobileOpen(false)}
                              className={({ isActive }) =>
                                cn(
                                  'flex items-center gap-2 px-2.5 rounded-[9px] text-[12.5px] font-medium transition-all duration-150',
                                  isMobileDrawer ? 'min-h-[40px] py-2' : 'py-1.5',
                                  isActive
                                    ? 'bg-gradient-primary text-white shadow-sm'
                                    : 'text-[#5E5A72] hover:bg-[#F8F6FD] hover:text-[#28243A]'
                                )
                              }
                            >
                              <SubIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="flex-1 truncate">{sub.label}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
          )}
        </nav>
        {/* Subtle bottom fade hint showing there are more items below */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-white/95 via-white/60 to-transparent"
        />
      </div>

      <div className="p-3 border-t border-[#F1EEF7] bg-[#F8F6FD]/85 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className={cn('flex items-center gap-2.5', !isMobileDrawer && collapsed && 'justify-center')}>
          <Avatar name={currentUser.fullName} color={currentUser.avatarColor} size="sm" />
          {(isMobileDrawer || !collapsed) && (
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{currentUser.fullName}</p>
              <p className="text-[11.5px] text-[#5E5A72] truncate">{thLabel(currentUser.role)}</p>
            </div>
          )}
          {(isMobileDrawer || !collapsed) && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/settings');
              }}
              aria-label="ตั้งค่าระบบ"
              title="ตั้งค่าระบบ"
              className="h-9 w-9 rounded-lg flex items-center justify-center text-[#5E5A72] hover:bg-[#E7DFFC]/60 hover:text-[#312166] cursor-pointer shrink-0"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
    );
  };

  // Mobile Bottom Navigation items (5.1) — synced with current active menus
  const mobileBottomNav: Array<{
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    end: boolean;
    badge?: number;
  }> = [
    { to: '/', label: 'หน้าหลัก', icon: LayoutDashboard, end: true },
    { to: '/content', label: 'บทความ', icon: CalendarDays, end: false },
    { to: '/websites', label: 'เว็บไซต์', icon: Globe, end: false },
    { to: '/timeline', label: 'Timeline', icon: CalendarRange, end: false },
  ];

  return (
    <div className="min-h-screen flex bg-ambient-mesh text-[#28243A]">
      {/* Desktop Collapsible Sidebar (lg+) */}
      <aside
        className={cn(
          'hidden lg:block sticky top-0 h-screen shrink-0 transition-all duration-200 z-30',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile & Tablet Navigation Drawer (< lg) */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เมนูนำทางทั้งหมด"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div className="w-[280px] max-w-[85vw] h-full shadow-2xl">{renderSidebarBody(true)}</div>
          <div
            className="flex-1 bg-[#28243A]/45 backdrop-blur-[2px] animate-backdrop-fade"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 liquid-glass border-b border-white/80 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3 pt-safe">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {/* Tablet Hamburger Button (md to < lg). On < md phones, "เพิ่มเติม" in Bottom Nav opens the Drawer */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="เปิดเมนูนำทาง"
              className="hidden md:flex lg:hidden h-10 w-10 rounded-lg items-center justify-center text-[#5E5A72] hover:bg-[#F2EDFC] hover:text-[#402D7F] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Mobile (< sm): Compact Brand Mark + Clear Full Current Page Title (M-01) */}
            <div className="flex sm:hidden items-center gap-2 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label="กลับหน้าแดชบอร์ด Fastflow"
                className="shrink-0 rounded-lg p-0.5 cursor-pointer"
              >
                <FastflowLogo compact />
              </button>
              <span className="text-[14.5px] font-bold text-[#28243A] truncate">
                {currentPageLabel}
              </span>
            </div>

            {/* Tablet & Desktop (sm+): Full Clickable Breadcrumbs */}
            <nav aria-label="ตำแหน่งหน้าปัจจุบัน" className="hidden sm:flex items-center gap-1.5 text-[13px] min-w-0 truncate">
              {breadcrumbs.map((b, i) => (
                <React.Fragment key={b.to + i}>
                  {i > 0 && <span className="text-[#C7B7F5]" aria-hidden="true">/</span>}
                  <button
                    type="button"
                    onClick={() => navigate(b.to)}
                    className={cn(
                      'truncate cursor-pointer transition-colors py-1 rounded',
                      i === breadcrumbs.length - 1
                        ? 'font-semibold text-[#28243A]'
                        : 'text-[#5E5A72] hover:text-[#402D7F]'
                    )}
                  >
                    {b.label}
                  </button>
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div ref={headerActionsRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Real-time Cloud Sync Status Pill */}
            <div
              title={
                syncStatus === 'synced'
                  ? 'เชื่อมต่อ Supabase Real-time และบันทึกข้อมูลล่าสุดแล้ว'
                  : syncStatus === 'syncing'
                  ? 'กำลังบันทึกข้อมูลขึ้น Supabase...'
                  : syncStatus === 'connecting'
                  ? 'กำลังเชื่อมต่อฐานข้อมูล Supabase...'
                  : syncStatus === 'error'
                  ? 'เชื่อมต่อ Supabase ขัดข้อง (สำรองข้อมูลไว้ในเครื่องแล้ว)'
                  : 'ทำงานด้วยข้อมูลในเครื่อง (localStorage)'
              }
              className={cn(
                'inline-flex items-center gap-1.5 h-8 sm:h-9 px-2 sm:px-2.5 rounded-[10px] border text-[11.5px] font-medium select-none',
                syncStatus === 'synced' && 'bg-[#39B982]/10 border-[#39B982]/25 text-[#238E60]',
                syncStatus === 'syncing' && 'bg-[#402D7F]/10 border-[#402D7F]/25 text-[#402D7F]',
                syncStatus === 'connecting' && 'bg-[#E9AC50]/12 border-[#E9AC50]/30 text-[#B57B1F]',
                syncStatus === 'error' && 'bg-[#E87586]/12 border-[#E87586]/30 text-[#C94B5F]',
                syncStatus === 'local' && 'bg-[#F8F6FD] border-[#ECE9F3] text-[#5E5A72]'
              )}
            >
              <span
                className={cn(
                  'w-2 h-2 rounded-full shrink-0',
                  syncStatus === 'synced' && 'bg-[#39B982]',
                  syncStatus === 'syncing' && 'bg-[#402D7F] animate-pulse',
                  syncStatus === 'connecting' && 'bg-[#E9AC50] animate-pulse',
                  syncStatus === 'error' && 'bg-[#E87586]',
                  syncStatus === 'local' && 'bg-[#8B86A0]'
                )}
              />
              <span className="hidden md:inline whitespace-nowrap">
                {syncStatus === 'synced'
                  ? 'ซิงก์ออนไลน์แล้ว'
                  : syncStatus === 'syncing'
                  ? 'กำลังบันทึก...'
                  : syncStatus === 'connecting'
                  ? 'กำลังเชื่อมต่อ...'
                  : syncStatus === 'error'
                  ? 'ซิงก์ขัดข้อง'
                  : 'บันทึกในเครื่อง'}
              </span>
            </div>

            {/* Quick Reminder Button (Header top-right) */}
            {(() => {
              const activeRems = (db.reminders ?? []).filter((r) => !r.done);
              const dueCount = activeRems.filter((r) => new Date(r.remindAt).getTime() <= Date.now()).length;
              return (
                <button
                  type="button"
                  onClick={() => {
                    closeAllDropdowns();
                    setReminderOpen(true);
                  }}
                  title="ตั้งเตือนฉันด่วน (Quick Reminder + Snooze)"
                  className={cn(
                    'relative inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 rounded-[10px] border text-[12px] font-semibold transition-colors cursor-pointer',
                    dueCount > 0
                      ? 'bg-[#FFF5F7] border-[#F5C6D0] text-[#C94B5F] hover:bg-[#FEE8ED]'
                      : 'bg-[#F8F6FD] border-[#E7E1F5] text-[#402D7F] hover:bg-[#F2EDFC]'
                  )}
                >
                  <AlarmClock className={cn('w-4 h-4 shrink-0', dueCount > 0 && 'animate-pulse')} />
                  <span className="hidden sm:inline">เตือนฉัน</span>
                  {activeRems.length > 0 && (
                    <span
                      className={cn(
                        'min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-bold inline-flex items-center justify-center leading-none text-white',
                        dueCount > 0 ? 'bg-[#C94B5F]' : 'bg-[#402D7F]'
                      )}
                    >
                      {activeRems.length}
                    </span>
                  )}
                </button>
              );
            })()}

            {/* Active Timer Mini Pill on Mobile (< md) (5.3) */}
            {activeTimer && (
              <button
                type="button"
                onClick={() => navigate('/time-tracking')}
                aria-label={`กำลังจับเวลา ${formatSecondsClock(activeTimerSeconds)} กดเพื่อจัดการ`}
                className="flex md:hidden items-center gap-1.5 h-10 px-2.5 rounded-[10px] liquid-glass-pill text-[12px] cursor-pointer"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full shrink-0',
                    activeTimer.isPaused ? 'bg-[#E9AC50]' : 'bg-[#39B982] animate-pulse'
                  )}
                />
                <span className="font-mono font-bold text-[#312166]">
                  {formatSecondsClock(activeTimerSeconds)}
                </span>
              </button>
            )}

            {/* Live Active Timer Pill (md+) */}
            {activeTimer && (
              <div className="hidden md:flex items-center gap-2 h-9 px-3 rounded-[10px] liquid-glass-pill text-[12px]">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    activeTimer.isPaused ? 'bg-[#E9AC50]' : 'bg-[#39B982] animate-pulse'
                  )}
                />
                <button
                  type="button"
                  onClick={() => navigate('/time-tracking')}
                  className="font-mono font-bold text-[#312166] cursor-pointer"
                  title={activeTimer.description}
                  aria-label={`เปิดหน้าบันทึกเวลา กำลังจับเวลา ${formatSecondsClock(activeTimerSeconds)}`}
                >
                  {formatSecondsClock(activeTimerSeconds)}
                </button>
                <button
                  type="button"
                  onClick={() => (activeTimer.isPaused ? resumeTimer() : pauseTimer())}
                  className="p-1 rounded hover:bg-white text-[#312166] cursor-pointer"
                  aria-label={activeTimer.isPaused ? 'จับเวลาต่อ' : 'พักชั่วคราว'}
                  title={activeTimer.isPaused ? 'จับเวลาต่อ' : 'พักชั่วคราว'}
                >
                  {activeTimer.isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() => stopTimer()}
                  className="p-1 rounded hover:bg-white text-[#C93B52] cursor-pointer"
                  aria-label="หยุดและบันทึกเวลา"
                  title="หยุดและบันทึกเวลา"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
              </div>
            )}

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => {
                closeAllDropdowns();
                setSearchOpen(true);
              }}
              aria-label="ค้นหาข้อมูลทั้งระบบ (Ctrl+K)"
              className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-[9px] bg-[#F8F6FD] border border-[#ECE9F3] text-[#5E5A72] hover:border-[#C7B7F5] text-[12.5px] transition-colors cursor-pointer w-44 lg:w-60"
            >
              <Search className="w-3.5 h-3.5 text-[#706C84] shrink-0" aria-hidden="true" />
              <span className="flex-1 text-left truncate">ค้นหาทั้งระบบ...</span>
              <kbd className="text-[10.5px] px-1.5 py-0.5 rounded bg-white border border-[#ECE9F3] text-[#706C84]">
                Ctrl K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => {
                closeAllDropdowns();
                setSearchOpen(true);
              }}
              aria-label="ค้นหาข้อมูลทั้งระบบ"
              className="sm:hidden h-10 w-10 rounded-[10px] bg-[#F8F6FD] border border-[#ECE9F3] flex items-center justify-center text-[#5E5A72] hover:text-[#402D7F] cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Quick Create */}
            <div className="relative">
              <Button
                size="sm"
                aria-label="สร้างรายการด่วน"
                aria-expanded={quickOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setQuickOpen((v) => !v);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                className="h-10 w-10 px-0 justify-center sm:w-auto sm:px-3 sm:h-8"
              >
                <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden md:inline">สร้างด่วน</span>
              </Button>
              {quickOpen && (
                <div
                  role="menu"
                  aria-label="เมนูสร้างรายการด่วน"
                  className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-56 liquid-glass-popover rounded-[14px] py-1.5 z-40 animate-popover-in"
                >
                  {[
                    { label: 'เพิ่มลูกค้าใหม่', to: '/clients?new=1' },
                    { label: 'สร้างโปรเจกต์', to: '/projects?new=project' },
                    { label: 'สร้างงาน (Task)', to: '/projects?new=task' },
                    { label: 'เพิ่มบรีฟกราฟิก', to: '/creative?new=1' },
                    { label: 'เพิ่มแพลนบทความ', to: '/content?new=1' },
                    { label: 'จดโน้ตคุยงาน', to: '/meetings?new=1' },
                    { label: 'เพิ่มบัญชีรหัสผ่าน', to: '/credentials?new=1' },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(item.to);
                      }}
                      className="w-full text-left px-4 py-2.5 sm:py-2 text-[13.5px] sm:text-[12.5px] text-[#28243A] hover:bg-[#F8F6FD] hover:text-[#312166] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Smart Notification Bell (C-02 Fixed Viewport Positioning on Mobile) */}
            <div className="relative">
              <button
                type="button"
                aria-label={`การแจ้งเตือน ${unreadCount > 0 ? `(${unreadCount} รายการที่ยังไม่อ่าน)` : ''}`}
                aria-expanded={notifOpen}
                aria-haspopup="true"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setQuickOpen(false);
                  setProfileOpen(false);
                }}
                className="relative h-10 w-10 sm:h-9 sm:w-9 rounded-[10px] sm:rounded-[9px] border border-[#ECE9F3] bg-white hover:bg-[#F8F6FD] flex items-center justify-center text-[#5E5A72] hover:text-[#402D7F] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#C93B52] text-white text-[10.5px] font-bold flex items-center justify-center"
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div
                  role="region"
                  aria-label="รายการแจ้งเตือนล่าสุด"
                  className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 liquid-glass-popover rounded-[16px] overflow-hidden z-40 animate-popover-in"
                >
                  <div className="px-4 py-3 border-b border-[#F1EEF7] flex items-center justify-between bg-[#F8F6FD]">
                    <span className="text-[13px] font-semibold text-[#28243A]">การแจ้งเตือน ({unreadCount})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      className="text-[12px] font-medium text-[#402D7F] hover:underline cursor-pointer"
                    >
                      ดูทั้งหมด
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F1EEF7] bg-white/95">
                    {activeNotifs.length === 0 ? (
                      <p className="text-[12.5px] text-[#706C84] text-center py-6">ไม่มีการแจ้งเตือนใหม่</p>
                    ) : (
                      activeNotifs.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id, true);
                            setNotifOpen(false);
                            navigate(n.link);
                          }}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-[#F8F6FD] transition-colors cursor-pointer block',
                            !n.isRead && 'bg-[#F2EDFC]/55'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-medium text-[#402D7F]">{n.type}</span>
                            <span className="text-[11px] text-[#706C84]">{n.createdAt}</span>
                          </div>
                          <p className="text-[13px] font-semibold text-[#28243A] mt-0.5 line-clamp-1">{n.title}</p>
                          <p className="text-[12px] text-[#5E5A72] mt-0.5 line-clamp-2">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label={`บัญชีผู้ใช้ ${currentUser.fullName}`}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                  setQuickOpen(false);
                }}
                className="flex items-center gap-1.5 sm:gap-2 h-10 sm:h-9 pl-1.5 pr-2 sm:pr-2.5 rounded-[10px] border border-[#ECE9F3] bg-white hover:bg-[#F8F6FD] transition-colors cursor-pointer"
              >
                <Avatar name={currentUser.fullName} color={currentUser.avatarColor} size="xs" />
                <span className="hidden md:block text-[12.5px] font-medium text-[#28243A] max-w-[110px] truncate">
                  {currentUser.nickname}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#706C84]" aria-hidden="true" />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  aria-label="เมนูบัญชีผู้ใช้และสลับสิทธิ์"
                  className="fixed left-3 right-3 top-16 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-64 liquid-glass-popover rounded-[16px] py-2 z-40 animate-popover-in"
                >
                  <div className="px-4 py-2 border-b border-[#F1EEF7]">
                    <p className="text-[13.5px] font-semibold text-[#28243A]">{currentUser.fullName}</p>
                    <p className="text-[12px] text-[#5E5A72]">{currentUser.position}</p>
                    <Badge tone="purple" className="mt-1.5">{thLabel(currentUser.role)}</Badge>
                  </div>
                  <div className="px-3 py-2">
                    <p className="px-1.5 pb-1 text-[11.5px] font-semibold text-[#706C84]">
                      สลับบัญชีผู้ใช้งาน / สิทธิ์
                    </p>
                    <div className="max-h-48 overflow-y-auto space-y-0.5">
                      {db.employees
                        .filter((e) => e.isActive)
                        .map((emp) => (
                          <button
                            key={emp.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              switchUser(emp.id);
                              setProfileOpen(false);
                            }}
                            className="w-full flex items-center justify-between px-2 py-2 sm:py-1.5 rounded-lg text-[12.5px] hover:bg-[#F8F6FD] cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar name={emp.fullName} color={emp.avatarColor} size="xs" />
                              <div className="text-left min-w-0">
                                <p className="font-medium text-[#28243A] truncate">{emp.nickname}</p>
                                <p className="text-[11px] text-[#706C84] truncate">{thLabel(emp.role)}</p>
                              </div>
                            </div>
                            {emp.id === currentUser.id && (
                              <Check className="w-4 h-4 text-[#402D7F] shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        ))}
                    </div>
                  </div>
                  {onLogout && (
                    <div className="px-3 pt-2 mt-1 border-t border-[#F1EEF7]">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2.5 sm:py-2 rounded-lg text-[13px] font-semibold text-[#B83249] hover:bg-[#FEF2F4] transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" /> ออกจากระบบ
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content — pb-24 on Mobile (< md) so Bottom Nav never overlaps content */}
        <main className="flex-1 min-w-0 max-w-full p-4 pb-24 md:pb-6 lg:p-6 max-w-[1600px] w-full mx-auto">
          <div key={location.pathname} className="animate-page-enter min-w-0 max-w-full">
            {children}
          </div>
        </main>
      </div>

      {/* 5.1 Mobile Bottom Navigation Bar (< md, one-handed thumb access + iPhone Safe Area) */}
      <nav
        aria-label="แถบนำทางมือถือ"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 liquid-glass-drawer border-t border-[#ECE9F3] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {mobileBottomNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'relative flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors',
                    isActive ? 'text-[#402D7F] font-semibold' : 'text-[#5E5A72]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={cn(
                        'relative flex items-center justify-center h-7 w-11 rounded-full transition-colors',
                        isActive && 'bg-[#F2EDFC]'
                      )}
                    >
                      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="absolute -top-1 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#B57212] text-white text-[11px] font-bold flex items-center justify-center leading-none">
                          {item.badge > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    </div>
                    <span className="leading-none truncate max-w-full px-0.5">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="เปิดเมนูทั้งหมด"
            aria-expanded={mobileOpen}
            className={cn(
              'flex flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors cursor-pointer',
              mobileOpen ? 'text-[#402D7F] font-semibold' : 'text-[#5E5A72]'
            )}
          >
            <div
              className={cn(
                'flex items-center justify-center h-7 w-11 rounded-full transition-colors',
                mobileOpen && 'bg-[#F2EDFC]'
              )}
            >
              <Menu className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <span className="leading-none">เพิ่มเติม</span>
          </button>
        </div>
      </nav>

      {/* PERMISSION-AWARE CATEGORIZED GLOBAL SEARCH MODAL */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="ค้นหาข้อมูลทั้งระบบ (Global Search)"
        subtitle="รองรับ Ctrl+K / Cmd+K · กด Esc เพื่อปิด · กรองสิทธิ์การเข้าถึงตามบัญชีของคุณโดยอัตโนมัติ"
        size="lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#706C84] absolute left-3 top-3.5 sm:top-3" aria-hidden="true" />
            <input
              autoFocus
              aria-label="คำค้นหาข้อมูลทั้งระบบ"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="พิมพ์ชื่อลูกค้า, โปรเจกต์, งาน, บทความ, กราฟิก, เว็บไซต์, ประชุม, ไฟล์ หรือพนักงาน..."
              className="w-full h-11 sm:h-10 pl-9 pr-10 rounded-[10px] border border-[#ECE9F3] bg-[#F8F6FD] text-[14px] sm:text-[13.5px] text-[#28243A] placeholder:text-[#706C84] focus:outline-none focus:border-[#402D7F] focus:ring-2 focus:ring-[#402D7F]/20 focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="ล้างคำค้นหา"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 sm:top-1 h-8 w-8 rounded-md flex items-center justify-center text-[#706C84] hover:text-[#28243A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchQuery.trim() === '' ? (
            <div className="space-y-3 py-2">
              {recentSearches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-[#5E5A72]">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#402D7F]" aria-hidden="true" /> คำค้นหาล่าสุด
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearches([]);
                        localStorage.removeItem(RECENT_SEARCH_KEY);
                      }}
                      className="text-[12px] text-[#706C84] hover:text-[#B83249] cursor-pointer"
                    >
                      ล้างประวัติ
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setSearchQuery(term)}
                        className="px-3 py-1.5 rounded-full bg-[#F2EDFC] text-[#312166] text-[12px] font-medium hover:bg-[#E7DFFC] cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[12.5px] text-[#706C84] text-center py-4">
                ลองค้นหาคำว่า <span className="text-[#402D7F] font-medium">Aura</span>,{' '}
                <span className="text-[#402D7F] font-medium">Velox</span>,{' '}
                <span className="text-[#402D7F] font-medium">เซรั่ม</span>,{' '}
                <span className="text-[#402D7F] font-medium">Logo</span> หรือชื่อพนักงาน
              </p>
            </div>
          ) : groupedSearchResults.length === 0 ? (
            <div className="text-center py-8 space-y-1">
              <p className="text-[13.5px] font-semibold text-[#28243A]">ไม่พบข้อมูลที่ตรงกับ "{searchQuery}"</p>
              <p className="text-[12.5px] text-[#706C84]">ลองใช้คำค้นหาสั้นลง หรือตรวจสอบสิทธิ์การเข้าถึงลูกค้าของคุณ</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              {groupedSearchResults.map(([category, items]) => (
                <div key={category} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[12px] font-bold text-[#312166]">{category}</span>
                    <span className="text-[11.5px] text-[#706C84]">{items.length} รายการ</span>
                  </div>
                  <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[12px] overflow-hidden bg-white">
                    {items.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => {
                          saveRecentSearch(searchQuery);
                          setSearchOpen(false);
                          setSearchQuery('');
                          navigate(res.to);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-4 py-3 sm:py-2.5 hover:bg-[#F8F6FD] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#28243A] truncate">{res.title}</p>
                          <p className="text-[12px] text-[#5E5A72] truncate">{res.subtitle}</p>
                        </div>
                        {res.badge && <Badge tone="purple">{res.badge}</Badge>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <QuickReminderModal open={reminderOpen} onClose={() => setReminderOpen(false)} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
