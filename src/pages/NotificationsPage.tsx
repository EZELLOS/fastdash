import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Mail,
  MessageCircle,
  Smartphone,
  Send,
  Archive,
  Trash2,
  Filter,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Badge, Button, Card, PageHeader, Select, Tabs } from '@/components/ui';
import { cn, thLabel } from '@/lib/utils';
import type { NotificationPriority } from '@/types/agency';

const PRIORITY_TONE: Record<NotificationPriority, 'neutral' | 'info' | 'warning' | 'danger'> = {
  Low: 'neutral',
  Normal: 'info',
  High: 'warning',
  Urgent: 'danger',
};

export const NotificationsPage: React.FC = () => {
  const {
    db,
    visibleNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    archiveNotification,
    deleteNotification,
    updateNotificationPreference,
    triggerNotification,
  } = useAgency();
  const navigate = useNavigate();

  const [tab, setTab] = useState('all');
  const [typeFilter, setTypeFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');

  const activeList = useMemo(() => visibleNotifications.filter((n) => !n.isArchived), [visibleNotifications]);
  const archivedList = useMemo(() => visibleNotifications.filter((n) => n.isArchived), [visibleNotifications]);

  const typesAvailable = useMemo(
    () => Array.from(new Set(visibleNotifications.map((n) => n.type))),
    [visibleNotifications]
  );

  const filtered = useMemo(() => {
    const base = tab === 'archived' ? archivedList : tab === 'unread' ? activeList.filter((n) => !n.isRead) : activeList;
    return base.filter((n) => {
      if (typeFilter !== 'All' && n.type !== typeFilter) return false;
      if (priorityFilter !== 'All' && (n.priority ?? 'Normal') !== priorityFilter) return false;
      return true;
    });
  }, [tab, activeList, archivedList, typeFilter, priorityFilter]);

  const channelIcons = {
    'In-app': <Bell className="w-4 h-4 text-[#402D7F]" />,
    'Web Push': <Smartphone className="w-4 h-4 text-[#6D9CEB]" />,
    Email: <Mail className="w-4 h-4 text-[#E9AC50]" />,
    LINE: <MessageCircle className="w-4 h-4 text-[#39B982]" />,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ศูนย์แจ้งเตือนอัจฉริยะ (Smart Notification Center)"
        description="รวมการแจ้งเตือนจริงจากทุกโมดูล แยกตามสิทธิ์ผู้ใช้งาน ป้องกันแจ้งเตือนซ้ำ พร้อมกรองตามประเภทและความสำคัญ"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() =>
                triggerNotification(
                  'System Alert',
                  'ทดสอบระบบแจ้งเตือนอัจฉริยะ',
                  'ระบบตรวจสอบสิทธิ์และป้องกันการแจ้งเตือนซ้ำทำงานปกติ',
                  '/notifications',
                  'In-app',
                  { priority: 'Normal' }
                )
              }
            >
              <Send className="w-3.5 h-3.5" /> ทดสอบแจ้งเตือน
            </Button>
            <Button variant="outline" onClick={markAllNotificationsRead}>
              <CheckCheck className="w-4 h-4" /> อ่านทั้งหมดแล้ว
            </Button>
          </>
        }
      />

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'all', label: 'ทั้งหมด', count: activeList.length },
            { id: 'unread', label: 'ยังไม่อ่าน', count: activeList.filter((n) => !n.isRead).length },
            { id: 'archived', label: 'จัดเก็บแล้ว', count: archivedList.length },
            { id: 'settings', label: 'ตั้งค่าช่องทาง' },
          ]}
        />

        {tab !== 'settings' && (
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="w-4 h-4 text-[#A5A1B2] hidden sm:block" />
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-48">
              <option value="All">ทุกประเภทการแจ้งเตือน</option>
              {typesAvailable.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
            <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="w-full sm:w-36">
              <option value="All">ทุกระดับความสำคัญ</option>
              <option value="Urgent">เร่งด่วน</option>
              <option value="High">สูง</option>
              <option value="Normal">ปกติ</option>
              <option value="Low">ต่ำ</option>
            </Select>
          </div>
        )}
      </div>

      {tab !== 'settings' ? (
        <Card className="divide-y divide-[#F1EEF7] overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-[13px] text-[#A5A1B2]">ไม่มีการแจ้งเตือนในหมวดหมู่นี้</div>
          ) : (
            filtered.map((n) => {
              const prio = n.priority ?? 'Normal';
              return (
                <div
                  key={n.id}
                  className={cn(
                    'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors',
                    !n.isRead ? 'bg-[#F2EDFC]/45' : 'bg-white hover:bg-[#F8F6FD]/60'
                  )}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-[10px] bg-white border border-[#ECE9F3] flex items-center justify-center shrink-0">
                      {channelIcons[n.channel]}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge tone="purple">{n.type}</Badge>
                        <Badge tone={PRIORITY_TONE[prio]}>{thLabel(prio)}</Badge>
                        <Badge tone="neutral">{n.channel}</Badge>
                        <span className="text-[11px] text-[#A5A1B2]">{n.createdAt}</span>
                      </div>
                      <p className="text-[14px] font-semibold text-[#28243A] mt-1">{n.title}</p>
                      <p className="text-[12.5px] text-[#77738A] mt-0.5">{n.message}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button size="sm" variant="ghost" onClick={() => markNotificationRead(n.id, !n.isRead)}>
                      {n.isRead ? 'ยังไม่อ่าน' : 'อ่านแล้ว'}
                    </Button>
                    {!n.isArchived && (
                      <Button size="sm" variant="ghost" onClick={() => archiveNotification(n.id)} title="จัดเก็บ">
                        <Archive className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => deleteNotification(n.id)} title="ลบ">
                      <Trash2 className="w-3.5 h-3.5 text-[#E87586]" />
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        markNotificationRead(n.id, true);
                        navigate(n.link);
                      }}
                    >
                      เปิดดู
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.notificationPreferences.map((pref) => (
            <Card key={pref.channel} className="p-5 flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  {channelIcons[pref.channel]}
                  <h3 className="text-[15px] font-semibold text-[#28243A]">แจ้งเตือนผ่าน {pref.channel}</h3>
                </div>
                <p className="text-[12.5px] text-[#77738A]">รอบการส่ง: {pref.schedule}</p>
                {pref.configValue && (
                  <p className="text-[11.5px] text-[#312166] font-medium">{pref.configValue}</p>
                )}
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pref.enabled}
                  onChange={(e) => updateNotificationPreference(pref.channel, { enabled: e.target.checked })}
                  className="h-4 w-4 accent-[#402D7F]"
                />
                <span className="text-[12px] font-medium text-[#28243A]">{pref.enabled ? 'เปิด' : 'ปิด'}</span>
              </label>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
