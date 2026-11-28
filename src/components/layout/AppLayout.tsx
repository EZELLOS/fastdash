import React, { useState, useMemo, useEffect } from 'react';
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
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Avatar, Badge, Button, Modal, ToastContainer } from '@/components/ui';
import { cn, thLabel } from '@/lib/utils';
import { runGlobalSearch, type GlobalSearchResult } from '@/lib/searchEngine';
import { formatSecondsClock } from '@/lib/timeEngine';
import { FastflowLogo } from '@/components/FastflowLogo';

const RECENT_SEARCH_KEY = 'fastdash_recent_searches';

const NAV_GROUPS = [
  {
    label: 'พื้นที่ทำงานหลัก',
    items: [
      { to: '/', label: 'แดชบอร์ดภาพรวม', icon: LayoutDashboard },
      { to: '/projects', label: 'โปรเจกต์และงาน', icon: FolderKanban },
      { to: '/approvals', label: 'ศูนย์อนุมัติงาน', icon: ClipboardCheck },
      { to: '/clients', label: 'จัดการลูกค้า', icon: Building2 },
    ],
  },
  {
    label: 'ครีเอทีฟและการตลาด',
    items: [
      { to: '/creative', label: 'กราฟิกและครีเอทีฟ', icon: Palette },
      { to: '/timeline', label: 'แพลน Timeline รายเดือน', icon: CalendarRange },
      { to: '/content', label: 'แพลนบทความและคอนเทนต์', icon: CalendarDays },
      { to: '/websites', label: 'จัดการเว็บไซต์', icon: Globe },
      { to: '/assets', label: 'คลังไฟล์และเครื่องมือ', icon: HardDrive },
    ],
  },
  {
    label: 'บริหารจัดการและอัตโนมัติ',
    items: [
      { to: '/automations', label: 'งานประจำและอัตโนมัติ', icon: Repeat },
      { to: '/availability', label: 'ตารางความพร้อมทีม', icon: UserCheck },
      { to: '/employees', label: 'พนักงานและการลา', icon: Users },
      { to: '/meetings', label: 'โน้ตและสรุปคุยงาน', icon: NotebookPen },
      { to: '/subscriptions', label: 'จัดการแพ็กเกจรายเดือน', icon: CreditCard },
      { to: '/credentials', label: 'บัญชีและรหัสผ่าน', icon: KeyRound },
      { to: '/notifications', label: 'ศูนย์แจ้งเตือน', icon: Bell },
      { to: '/settings', label: 'ตั้งค่าระบบ', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'แดชบอร์ดภาพรวม',
  '/approvals': 'ศูนย์อนุมัติงาน',
  '/automations': 'งานประจำและอัตโนมัติ',
  '/time-tracking': 'บันทึกเวลาและภาระงาน',
  '/availability': 'ตารางความพร้อมทีม',
  '/employees': 'พนักงานและการลา',
  '/clients': 'จัดการลูกค้า',
  '/creative': 'กราฟิกและครีเอทีฟ',
  '/timeline': 'แพลน Timeline รายเดือน',
  '/content': 'แพลนบทความและคอนเทนต์',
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
  const [timerTick, setTimerTick] = useState(0);

  const location = useLocation();
  const navigate = useNavigate();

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

  // Ctrl+K / Cmd+K to open search, Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setQuickOpen(false);
        setProfileOpen(false);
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
        { label: 'แพลนบทความและคอนเทนต์', to: '/content' },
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

  const SidebarBody = (
    <div className="flex flex-col h-full liquid-glass border-r border-white/75">
      <div className={cn('h-16 flex items-center justify-between px-4 border-b border-[#F1EEF7]', collapsed && 'justify-center px-2')}>
        <div className="flex items-center gap-2.5 min-w-0">
          <FastflowLogo compact={collapsed} />
        </div>
        <button
          onClick={() => setCollapsed((v) => !v)}
          className="hidden lg:flex h-7 w-7 rounded-lg items-center justify-center text-[#A5A1B2] hover:bg-[#F2EDFC] hover:text-[#402D7F] transition-colors cursor-pointer"
          title={collapsed ? 'ขยายแถบเมนู' : 'ย่อแถบเมนู'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 mb-1 text-[10.5px] font-semibold tracking-wide text-[#A5A1B2]">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isNotif = item.to === '/notifications';
                const isApproval = item.to === '/approvals';
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13px] font-medium transition-all duration-150',
                        collapsed && 'justify-center px-2',
                        isActive
                          ? 'bg-gradient-primary text-white shadow-sm'
                          : 'text-[#77738A] hover:bg-[#F8F6FD] hover:text-[#28243A]'
                      )
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                    {!collapsed && isNotif && unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#E87586] text-white leading-none">
                        {unreadCount}
                      </span>
                    )}
                    {!collapsed && isApproval && pendingApprovalCount > 0 && (
                      <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-[#E9AC50] text-white leading-none">
                        {pendingApprovalCount}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#F1EEF7] bg-[#F8F6FD]/60">
        <div className={cn('flex items-center gap-2.5', collapsed && 'justify-center')}>
          <Avatar name={currentUser.fullName} color={currentUser.avatarColor} size="sm" />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{currentUser.fullName}</p>
              <p className="text-[11px] text-[#77738A] truncate">{thLabel(currentUser.role)}</p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={() => navigate('/settings')}
              className="p-1.5 rounded-lg text-[#77738A] hover:bg-[#E7DFFC]/60 hover:text-[#312166] cursor-pointer"
              title="ตั้งค่าระบบ"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ambient-mesh text-[#28243A]">
      <aside
        className={cn(
          'hidden lg:block sticky top-0 h-screen shrink-0 transition-all duration-200 z-30',
          collapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        {SidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full shadow-xl">{SidebarBody}</div>
          <div className="flex-1 bg-[#28243A]/35 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 liquid-glass border-b border-white/75 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#77738A] hover:bg-[#F2EDFC] hover:text-[#402D7F] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 text-[12.5px] min-w-0 truncate">
              {breadcrumbs.map((b, i) => (
                <React.Fragment key={b.to + i}>
                  {i > 0 && <span className="text-[#C7B7F5]">/</span>}
                  <button
                    onClick={() => navigate(b.to)}
                    className={cn(
                      'truncate cursor-pointer transition-colors',
                      i === breadcrumbs.length - 1
                        ? 'font-semibold text-[#28243A]'
                        : 'text-[#77738A] hover:text-[#402D7F]'
                    )}
                  >
                    {b.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Active Timer Pill */}
            {activeTimer && (
              <div className="hidden md:flex items-center gap-2 h-9 px-3 rounded-[10px] liquid-glass-pill text-[12px]">
                <span className={cn('h-2 w-2 rounded-full', activeTimer.isPaused ? 'bg-[#E9AC50]' : 'bg-[#39B982] animate-pulse')} />
                <button
                  onClick={() => navigate('/time-tracking')}
                  className="font-mono font-bold text-[#312166] cursor-pointer"
                  title={activeTimer.description}
                >
                  {formatSecondsClock(activeTimerSeconds)}
                </button>
                <button
                  onClick={() => (activeTimer.isPaused ? resumeTimer() : pauseTimer())}
                  className="p-1 rounded hover:bg-white text-[#312166] cursor-pointer"
                  title={activeTimer.isPaused ? 'จับเวลาต่อ' : 'พักชั่วคราว'}
                >
                  {activeTimer.isPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                </button>
                <button
                  onClick={() => stopTimer()}
                  className="p-1 rounded hover:bg-white text-[#E87586] cursor-pointer"
                  title="หยุดและบันทึกเวลา"
                >
                  <Square className="w-3 h-3 fill-current" />
                </button>
              </div>
            )}

            {/* Global Search Trigger */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-[9px] bg-[#F8F6FD] border border-[#ECE9F3] text-[#77738A] hover:border-[#C7B7F5] text-[12.5px] transition-colors cursor-pointer w-48 lg:w-60"
            >
              <Search className="w-3.5 h-3.5 text-[#A5A1B2]" />
              <span className="flex-1 text-left truncate">ค้นหาทั้งระบบ...</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#ECE9F3] text-[#A5A1B2]">
                Ctrl K
              </kbd>
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="sm:hidden h-9 w-9 rounded-[9px] bg-[#F8F6FD] border border-[#ECE9F3] flex items-center justify-center text-[#77738A]"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Quick Create */}
            <div className="relative">
              <Button size="sm" onClick={() => { setQuickOpen((v) => !v); setNotifOpen(false); setProfileOpen(false); }}>
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden md:inline">สร้างด่วน</span>
              </Button>
              {quickOpen && (
                <div className="absolute right-0 mt-2 w-52 max-w-[calc(100vw-1.5rem)] liquid-glass-popover rounded-[14px] py-1.5 z-40 animate-popover-in">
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
                      onClick={() => {
                        setQuickOpen(false);
                        navigate(item.to);
                      }}
                      className="w-full text-left px-3.5 py-2 text-[12.5px] text-[#28243A] hover:bg-[#F8F6FD] hover:text-[#312166] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Smart Notification Bell */}
            <div className="relative">
              <button
                onClick={() => { setNotifOpen((v) => !v); setQuickOpen(false); setProfileOpen(false); }}
                className="relative h-9 w-9 rounded-[9px] border border-[#ECE9F3] bg-white hover:bg-[#F8F6FD] flex items-center justify-center text-[#77738A] hover:text-[#402D7F] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#E87586] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1.5rem)] liquid-glass-popover rounded-[16px] overflow-hidden z-40 animate-popover-in">
                  <div className="px-4 py-3 border-b border-[#F1EEF7] flex items-center justify-between bg-[#F8F6FD]/60">
                    <span className="text-[13px] font-semibold text-[#28243A]">การแจ้งเตือน ({unreadCount})</span>
                    <button
                      onClick={() => { setNotifOpen(false); navigate('/notifications'); }}
                      className="text-[11.5px] font-medium text-[#402D7F] hover:underline cursor-pointer"
                    >
                      ดูทั้งหมด
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#F1EEF7]">
                    {activeNotifs.length === 0 ? (
                      <p className="text-[12.5px] text-[#A5A1B2] text-center py-6">ไม่มีการแจ้งเตือนใหม่</p>
                    ) : (
                      activeNotifs.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id, true);
                            setNotifOpen(false);
                            navigate(n.link);
                          }}
                          className={cn(
                            'w-full text-left px-4 py-3 hover:bg-[#F8F6FD] transition-colors cursor-pointer block',
                            !n.isRead && 'bg-[#F2EDFC]/45'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-[#402D7F]">{n.type}</span>
                            <span className="text-[10px] text-[#A5A1B2]">{n.createdAt}</span>
                          </div>
                          <p className="text-[12.5px] font-semibold text-[#28243A] mt-0.5 line-clamp-1">{n.title}</p>
                          <p className="text-[11.5px] text-[#77738A] mt-0.5 line-clamp-2">{n.message}</p>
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
                onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); setQuickOpen(false); }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-[10px] border border-[#ECE9F3] hover:bg-[#F8F6FD] transition-colors cursor-pointer"
              >
                <Avatar name={currentUser.fullName} color={currentUser.avatarColor} size="xs" />
                <span className="hidden md:block text-[12.5px] font-medium text-[#28243A] max-w-[110px] truncate">
                  {currentUser.nickname}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#A5A1B2]" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] liquid-glass-popover rounded-[16px] py-2 z-40 animate-popover-in">
                  <div className="px-4 py-2 border-b border-[#F1EEF7]">
                    <p className="text-[13px] font-semibold text-[#28243A]">{currentUser.fullName}</p>
                    <p className="text-[11.5px] text-[#77738A]">{currentUser.position}</p>
                    <Badge tone="purple" className="mt-1.5">{thLabel(currentUser.role)}</Badge>
                  </div>
                  <div className="px-3 py-2">
                    <p className="px-1.5 pb-1 text-[10.5px] font-semibold text-[#A5A1B2]">
                      สลับบัญชีผู้ใช้งาน / สิทธิ์
                    </p>
                    <div className="max-h-44 overflow-y-auto space-y-0.5">
                      {db.employees.filter((e) => e.isActive).map((emp) => (
                        <button
                          key={emp.id}
                          onClick={() => {
                            switchUser(emp.id);
                            setProfileOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[12px] hover:bg-[#F8F6FD] cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar name={emp.fullName} color={emp.avatarColor} size="xs" />
                            <div className="text-left min-w-0">
                              <p className="font-medium text-[#28243A] truncate">{emp.nickname}</p>
                              <p className="text-[10px] text-[#A5A1B2] truncate">{thLabel(emp.role)}</p>
                            </div>
                          </div>
                          {emp.id === currentUser.id && <Check className="w-3.5 h-3.5 text-[#402D7F]" />}
                        </button>
                      ))}
                    </div>
                  </div>
                  {onLogout && (
                    <div className="px-3 pt-2 mt-1 border-t border-[#F1EEF7]">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onLogout();
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12.5px] font-semibold text-[#D44F64] hover:bg-[#FEF2F4] transition-colors cursor-pointer"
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

        <main className="flex-1 min-w-0 max-w-full p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <div key={location.pathname} className="animate-page-enter min-w-0 max-w-full">
            {children}
          </div>
        </main>
      </div>

      {/* FEATURE 1: PERMISSION-AWARE CATEGORIZED GLOBAL SEARCH MODAL */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="ค้นหาข้อมูลทั้งระบบ (Global Search)"
        subtitle="รองรับ Ctrl+K / Cmd+K · กด Esc เพื่อปิด · กรองสิทธิ์การเข้าถึงตามบัญชีของคุณโดยอัตโนมัติ"
        size="lg"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#A5A1B2] absolute left-3 top-3" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="พิมพ์ชื่อลูกค้า, โปรเจกต์, งาน, บทความ, กราฟิก, เว็บไซต์, ประชุม, ไฟล์ หรือพนักงาน..."
              className="w-full h-10 pl-9 pr-9 rounded-[10px] border border-[#ECE9F3] bg-[#F8F6FD] text-[13.5px] focus:outline-none focus:border-[#402D7F] focus:bg-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-3 text-[#A5A1B2] hover:text-[#28243A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searchQuery.trim() === '' ? (
            <div className="space-y-3 py-2">
              {recentSearches.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11.5px] text-[#77738A]">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#402D7F]" /> คำค้นหาล่าสุด
                    </span>
                    <button
                      onClick={() => {
                        setRecentSearches([]);
                        localStorage.removeItem(RECENT_SEARCH_KEY);
                      }}
                      className="text-[11px] text-[#A5A1B2] hover:text-[#E87586] cursor-pointer"
                    >
                      ล้างประวัติ
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        onClick={() => setSearchQuery(term)}
                        className="px-3 py-1 rounded-full bg-[#F2EDFC] text-[#312166] text-[12px] font-medium hover:bg-[#E7DFFC] cursor-pointer"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[12px] text-[#A5A1B2] text-center py-4">
                ลองค้นหาคำว่า <span className="text-[#402D7F] font-medium">Aura</span>,{' '}
                <span className="text-[#402D7F] font-medium">Velox</span>,{' '}
                <span className="text-[#402D7F] font-medium">เซรั่ม</span>,{' '}
                <span className="text-[#402D7F] font-medium">Logo</span> หรือชื่อพนักงาน
              </p>
            </div>
          ) : groupedSearchResults.length === 0 ? (
            <div className="text-center py-8 space-y-1">
              <p className="text-[13.5px] font-semibold text-[#28243A]">ไม่พบข้อมูลที่ตรงกับ "{searchQuery}"</p>
              <p className="text-[12px] text-[#A5A1B2]">ลองใช้คำค้นหาสั้นลง หรือตรวจสอบสิทธิ์การเข้าถึงลูกค้าของคุณ</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
              {groupedSearchResults.map(([category, items]) => (
                <div key={category} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11.5px] font-bold text-[#312166]">{category}</span>
                    <span className="text-[11px] text-[#A5A1B2]">{items.length} รายการ</span>
                  </div>
                  <div className="divide-y divide-[#F1EEF7] border border-[#ECE9F3] rounded-[12px] overflow-hidden bg-white">
                    {items.map((res) => (
                      <button
                        key={res.id}
                        onClick={() => {
                          saveRecentSearch(searchQuery);
                          setSearchOpen(false);
                          setSearchQuery('');
                          navigate(res.to);
                        }}
                        className="w-full flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#F8F6FD] text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#28243A] truncate">{res.title}</p>
                          <p className="text-[11.5px] text-[#77738A] truncate">{res.subtitle}</p>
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

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
