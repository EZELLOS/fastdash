import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Building2,
  FolderKanban,
  AlertTriangle,
  Clock,
  CheckCircle2,
  CalendarDays,
  Plus,
  ArrowUpRight,
  Activity,
  Sparkles,
  Globe,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { useAgency } from '@/store/AgencyContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  statusTone,
} from '@/components/ui';
import { daysUntil, formatDate, thLabel } from '@/lib/utils';

export const DashboardPage: React.FC = () => {
  const { db, currentUser, canAccessClient } = useAgency();
  const navigate = useNavigate();

  const [deptFilter, setDeptFilter] = useState<string>('All');
  const [clientFilter, setClientFilter] = useState<string>('All');
  const [periodFilter, setPeriodFilter] = useState<string>('เดือนนี้');
  const [workTab, setWorkTab] = useState<string>('due_today');

  const filteredTasks = useMemo(() => {
    return db.tasks.filter((t) => {
      if (!canAccessClient(t.clientId)) return false;
      if (deptFilter !== 'All' && t.department !== deptFilter) return false;
      if (clientFilter !== 'All' && t.clientId !== clientFilter) return false;
      return true;
    });
  }, [db.tasks, canAccessClient, deptFilter, clientFilter]);

  const filteredProjects = useMemo(() => {
    return db.projects.filter(
      (p) => canAccessClient(p.clientId) && (clientFilter === 'All' ? true : p.clientId === clientFilter)
    );
  }, [db.projects, canAccessClient, clientFilter]);

  const activeEmployees = db.employees.filter((e) => e.isActive);
  const workingToday = activeEmployees.filter((e) => e.status === 'Working').length;
  const onLeaveToday = activeEmployees.filter((e) => e.status !== 'Working').length;
  const activeClients = db.clients.filter((c) => c.status === 'Active').length;
  const activeProjects = filteredProjects.filter((p) => p.status === 'Active' || p.status === 'Delayed').length;
  const completedProjects = filteredProjects.filter((p) => p.status === 'Completed').length;
  const pendingTasks = filteredTasks.filter((t) => t.status !== 'Completed').length;
  const overdueTasks = filteredTasks.filter((t) => t.status === 'Overdue' || (t.status !== 'Completed' && daysUntil(t.deadline) < 0)).length;

  const workTabTasks = useMemo(() => {
    switch (workTab) {
      case 'due_today':
        return filteredTasks.filter((t) => t.status !== 'Completed' && daysUntil(t.deadline) >= 0 && daysUntil(t.deadline) <= 3);
      case 'overdue':
        return filteredTasks.filter((t) => t.status === 'Overdue' || (t.status !== 'Completed' && daysUntil(t.deadline) < 0));
      case 'approval':
        return filteredTasks.filter((t) => t.status === 'Pending Approval');
      case 'revision':
        return filteredTasks.filter((t) => t.status === 'In Revision');
      case 'completed':
        return filteredTasks.filter((t) => t.status === 'Completed');
      default:
        return filteredTasks;
    }
  }, [filteredTasks, workTab]);

  const departmentWorkload = useMemo(() => {
    const depts = [
      { key: 'Graphic Design', label: 'กราฟิก' },
      { key: 'Video Production', label: 'วิดีโอ' },
      { key: 'Website Development', label: 'เว็บไซต์' },
      { key: 'SEO & Content', label: 'คอนเทนต์' },
      { key: 'Marketing', label: 'การตลาด' },
    ];
    return depts.map((d) => {
      const deptTasks = db.tasks.filter((t) => t.department === d.key);
      return {
        department: d.label,
        กำลังทำ: deptTasks.filter((t) => t.status !== 'Completed').length,
        เสร็จแล้ว: deptTasks.filter((t) => t.status === 'Completed').length,
      };
    });
  }, [db.tasks]);

  const upcomingCalendar = useMemo(() => {
    const events: { id: string; date: string; title: string; type: string; link: string; tone: 'purple' | 'info' | 'warning' | 'danger' | 'success' }[] = [];
    db.meetings.forEach((m) =>
      events.push({
        id: m.id,
        date: m.dateTime.slice(0, 10),
        title: m.topic,
        type: 'ประชุม',
        link: '/meetings',
        tone: 'purple',
      })
    );
    db.contentItems
      .filter((c) => c.status !== 'Published')
      .forEach((c) =>
        events.push({
          id: c.id,
          date: c.publishDate,
          title: c.topic,
          type: `บทความ · ${c.category}`,
          link: '/content',
          tone: 'info',
        })
      );
    db.websites.forEach((w) => {
      if (daysUntil(w.domain.expirationDate) <= 30) {
        events.push({
          id: `${w.id}-dom`,
          date: w.domain.expirationDate,
          title: `โดเมนใกล้หมดอายุ: ${w.domain.domainName}`,
          type: 'โดเมน',
          link: '/websites',
          tone: 'danger',
        });
      }
      if (daysUntil(w.hosting.expirationDate) <= 30) {
        events.push({
          id: `${w.id}-host`,
          date: w.hosting.expirationDate,
          title: `โฮสติ้งใกล้หมดอายุ: ${w.name}`,
          type: 'โฮสติ้ง',
          link: '/websites',
          tone: 'warning',
        });
      }
    });
    db.subscriptions
      .filter((s) => daysUntil(s.renewalDate) <= 14)
      .forEach((s) =>
        events.push({
          id: s.id,
          date: s.renewalDate,
          title: `ครบกำหนดต่ออายุ: ${s.serviceName}`,
          type: 'แพ็กเกจ',
          link: '/subscriptions',
          tone: 'warning',
        })
      );
    return events.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  }, [db.meetings, db.contentItems, db.websites, db.subscriptions]);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-[16px] bg-gradient-banner border border-[#E7DFFC] p-5 lg:p-6 shadow-soft flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/85 border border-[#E7DFFC] text-[11.5px] font-medium text-[#312166]">
            <Sparkles className="w-3 h-3" aria-hidden="true" /> ศูนย์ควบคุมการทำงาน Fastflow
          </div>
          <h1 className="text-[22px] lg:text-[26px] font-bold text-[#28243A] tracking-tight">
            สวัสดีครับ, คุณ {currentUser.nickname}
          </h1>
          <p className="text-[13px] text-[#5E5A72] max-w-2xl">
            วันนี้พนักงานเข้างาน {workingToday} จาก {activeEmployees.length} คน · โปรเจกต์ที่กำลังทำ {activeProjects} โปรเจกต์ จากลูกค้า {activeClients} ราย · งานเลยกำหนด {overdueTasks} รายการ
          </p>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 xl:flex xl:items-center gap-2 shrink-0">
          <Select
            aria-label="ช่วงเวลาที่แสดง"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value)}
            className="w-full xl:w-32 bg-white"
          >
            <option>สัปดาห์นี้</option>
            <option>เดือนนี้</option>
            <option>ไตรมาสนี้</option>
          </Select>
          <Select
            aria-label="กรองตามแผนก"
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="w-full xl:w-40 bg-white"
          >
            <option value="All">ทุกแผนก</option>
            <option value="Graphic Design">กราฟิกดีไซน์</option>
            <option value="Video Production">ผลิตวิดีโอ</option>
            <option value="Website Development">พัฒนาเว็บไซต์</option>
            <option value="SEO & Content">SEO & คอนเทนต์</option>
            <option value="Marketing">การตลาดดิจิทัล</option>
          </Select>
          <Select
            aria-label="กรองตามลูกค้า"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full xl:w-40 bg-white"
          >
            <option value="All">ลูกค้าทุกราย</option>
            {db.clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.brandName}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Quick Actions Strip (2-col grid on Mobile so no buttons clip off-screen, inline flex on sm+) */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
        {[
          { label: 'เพิ่มลูกค้า', to: '/clients?new=1', icon: Building2 },
          { label: 'สร้างโปรเจกต์', to: '/projects?new=project', icon: FolderKanban },
          { label: 'สร้างงานใหม่', to: '/projects?new=task', icon: Plus },
          { label: 'แพลนบทความ', to: '/content?new=1', icon: CalendarDays },
          { label: 'เพิ่มเว็บไซต์', to: '/websites?new=1', icon: Globe },
          { label: 'จดโน้ตคุยงาน', to: '/meetings?new=1', icon: Users },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <Button
              key={qa.label}
              variant="outline"
              size="sm"
              onClick={() => navigate(qa.to)}
              className="bg-white justify-center sm:justify-start"
            >
              <Icon className="w-3.5 h-3.5 text-[#402D7F] shrink-0" aria-hidden="true" />
              <span className="truncate">{qa.label}</span>
            </Button>
          );
        })}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="โปรเจกต์ที่กำลังทำ"
          value={activeProjects}
          subtext={`เสร็จแล้ว ${completedProjects} · ทั้งหมด ${filteredProjects.length}`}
          icon={<FolderKanban className="w-5 h-5" />}
          highlight
        />
        <StatCard
          label="พนักงานเข้างานวันนี้"
          value={`${workingToday}/${activeEmployees.length}`}
          subtext={`ลางานวันนี้ ${onLeaveToday} คน`}
          icon={<Users className="w-5 h-5" />}
          accent="info"
        />
        <StatCard
          label="ลูกค้าที่ดูแลอยู่"
          value={activeClients}
          subtext={`ดูแลเว็บไซต์ ${db.websites.length} เว็บ`}
          icon={<Building2 className="w-5 h-5" />}
          accent="success"
        />
        <StatCard
          label="งานค้าง / เลยกำหนด"
          value={`${pendingTasks} / ${overdueTasks}`}
          subtext={overdueTasks > 0 ? 'มีงานเลยกำหนดต้องเร่งติดตาม' : 'ทุกงานตรงตามกำหนด'}
          icon={overdueTasks > 0 ? <AlertTriangle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
          accent={overdueTasks > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* Work Overview + Calendar Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2 p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#28243A]">ภาพรวมงานทั้งหมด</h2>
              <p className="text-[12px] text-[#5E5A72]">ติดตามงานใกล้ครบกำหนด งานรออนุมัติ และงานแก้ไข</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
              ดูงานทั้งหมด <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <Tabs
            active={workTab}
            onChange={setWorkTab}
            className="mb-4"
            tabs={[
              { id: 'due_today', label: 'ใกล้ครบกำหนด', count: filteredTasks.filter((t) => t.status !== 'Completed' && daysUntil(t.deadline) >= 0 && daysUntil(t.deadline) <= 3).length },
              { id: 'overdue', label: 'เลยกำหนด', count: overdueTasks },
              { id: 'approval', label: 'รออนุมัติ', count: filteredTasks.filter((t) => t.status === 'Pending Approval').length },
              { id: 'revision', label: 'กำลังแก้ไข', count: filteredTasks.filter((t) => t.status === 'In Revision').length },
              { id: 'completed', label: 'เสร็จสิ้น', count: filteredTasks.filter((t) => t.status === 'Completed').length },
            ]}
          />

          <div className="space-y-2.5 flex-1">
            {workTabTasks.length === 0 ? (
              <div className="text-center py-10 text-[13px] text-[#706C84] bg-[#F8F6FD] rounded-[12px]">
                ไม่มีรายการงานในหมวดหมู่นี้
              </div>
            ) : (
              workTabTasks.map((task) => {
                const assignee = db.employees.find((e) => e.id === task.assigneeId);
                const client = db.clients.find((c) => c.id === task.clientId);
                return (
                  <div
                    key={task.id}
                    onClick={() => navigate('/projects')}
                    className="p-3.5 rounded-[12px] border border-[#F1EEF7] hover:border-[#C7B7F5] hover:bg-[#F8F6FD]/60 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13.5px] font-semibold text-[#28243A] truncate">{task.title}</span>
                        <Badge tone={statusTone(task.priority)}>{thLabel(task.priority)}</Badge>
                      </div>
                      <p className="text-[12px] text-[#5E5A72] mt-0.5">
                        {client?.brandName ?? 'งานภายใน'} · {thLabel(task.department)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <Badge tone={statusTone(task.status)}>{thLabel(task.status)}</Badge>
                        <p className="text-[11px] text-[#706C84] mt-1 flex items-center justify-end gap-1">
                          <Clock className="w-3 h-3" /> {formatDate(task.deadline)}
                        </p>
                      </div>
                      {assignee && <Avatar name={assignee.fullName} color={assignee.avatarColor} size="sm" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Calendar Overview */}
        <Card className="p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#28243A]">ตารางนัดหมายและกำหนดการ</h2>
              <p className="text-[12px] text-[#5E5A72]">ประชุม บทความ และวันต่ออายุบริการ</p>
            </div>
            <CalendarDays className="w-4.5 h-4.5 text-[#402D7F]" />
          </div>
          <div className="space-y-2.5 flex-1">
            {upcomingCalendar.map((ev) => (
              <button
                key={ev.id}
                onClick={() => navigate(ev.link)}
                className="w-full text-left p-3 rounded-[11px] bg-[#F8F6FD] hover:bg-[#F2EDFC] border border-[#F1EEF7] transition-colors cursor-pointer flex items-start gap-3"
              >
                <div className="px-2 py-1 rounded-lg bg-white border border-[#ECE9F3] text-center shrink-0 min-w-[50px]">
                  <p className="text-[11px] font-semibold text-[#402D7F]">
                    {new Date(ev.date).toLocaleDateString('th-TH', { month: 'short' })}
                  </p>
                  <p className="text-[14px] font-bold text-[#28243A] leading-tight">
                    {new Date(ev.date).getDate()}
                  </p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{ev.title}</p>
                  <Badge tone={ev.tone} className="mt-1">{ev.type}</Badge>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Workload + Team Status + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-5">
          <h2 className="text-[16px] font-semibold text-[#28243A]">ปริมาณงานแต่ละแผนก</h2>
          <p className="text-[12px] text-[#5E5A72] mb-4">เปรียบเทียบงานที่กำลังทำกับงานที่เสร็จแล้ว</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentWorkload} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1EEF7" />
                <XAxis dataKey="department" interval={0} tick={{ fontSize: 11, fill: '#77738A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#77738A' }} />
                <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #ECE9F3', fontSize: 12 }} />
                <Bar dataKey="กำลังทำ" fill="#402D7F" radius={[6, 6, 0, 0]} />
                <Bar dataKey="เสร็จแล้ว" fill="#C7B7F5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#28243A]">สถานะทีมและภาระงาน</h2>
              <p className="text-[12px] text-[#5E5A72]">ความพร้อมในการทำงานวันนี้</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/employees')}>
              ดูทั้งหมด
            </Button>
          </div>
          <div className="space-y-3">
            {activeEmployees.slice(0, 6).map((emp) => {
              const assigned = db.tasks.filter((t) => t.assigneeId === emp.id && t.status !== 'Completed').length;
              const loadPct = Math.min(100, assigned * 33);
              return (
                <div key={emp.id} className="flex items-center gap-3">
                  <Avatar name={emp.fullName} color={emp.avatarColor} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-semibold text-[#28243A] truncate">{emp.fullName}</p>
                      <Badge tone={statusTone(emp.status)}>{thLabel(emp.status)}</Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <ProgressBar value={loadPct} color={loadPct > 80 ? '#E87586' : '#402D7F'} />
                      <span className="text-[11px] text-[#5E5A72] shrink-0">{assigned} งาน</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#28243A]">กิจกรรมล่าสุด</h2>
              <p className="text-[12px] text-[#5E5A72]">ความเคลื่อนไหวภายในระบบแบบเรียลไทม์</p>
            </div>
            <Activity className="w-4 h-4 text-[#402D7F]" />
          </div>
          <div className="space-y-3">
            {db.activityLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="flex items-start gap-2.5 text-[12.5px]">
                <span className="h-2 w-2 rounded-full bg-[#402D7F] mt-1.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-[#28243A] leading-snug">
                    <span className="font-semibold">{log.actor}</span>{' '}
                    <span className="text-[#5E5A72]">{log.action}</span>{' '}
                    <span className="font-medium text-[#312166]">{log.target}</span>
                  </p>
                  <p className="text-[11px] text-[#706C84] mt-0.5">
                    {log.module} · {log.createdAt}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
