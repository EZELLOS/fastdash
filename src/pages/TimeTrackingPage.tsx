import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  Square,
  Plus,
  Clock,
  Trash2,
  BarChart3,
  Timer,
  Briefcase,
  Users,
  X,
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
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Tabs,
} from '@/components/ui';
import { formatMinutesToHours, formatSecondsClock } from '@/lib/timeEngine';

export const TimeTrackingPage: React.FC = () => {
  const {
    db,
    currentUser,
    canSeeAllClients,
    canAccessClient,
    activeTimer,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    discardTimer,
    addTimeEntry,
    deleteTimeEntry,
  } = useAgency();

  const [tab, setTab] = useState<'entries' | 'analytics'>('entries');
  const [tick, setTick] = useState(0);

  // Live timer starter inputs
  const [timerTaskId, setTimerTaskId] = useState(db.tasks[0]?.id ?? '');
  const [timerDesc, setTimerDesc] = useState('');

  // Filters
  const [empFilter, setEmpFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('2026-11-01');
  const [dateTo, setDateTo] = useState('2026-12-31');

  // Manual Entry Modal
  const [manualOpen, setManualOpen] = useState(false);
  const [mEmpId, setMEmpId] = useState(currentUser.id);
  const [mTaskId, setMTaskId] = useState(db.tasks[0]?.id ?? '');
  const [mStart, setMStart] = useState('2026-11-28T09:00');
  const [mEnd, setMEnd] = useState('2026-11-28T11:00');
  const [mDesc, setMDesc] = useState('');

  useEffect(() => {
    if (!activeTimer || activeTimer.isPaused) return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [activeTimer]);

  const elapsedSeconds = useMemo(() => {
    if (!activeTimer) return 0;
    const extra = activeTimer.isPaused ? 0 : Math.floor((Date.now() - activeTimer.startedAt) / 1000);
    return activeTimer.accumulatedSeconds + Math.max(0, extra);
  }, [activeTimer, tick]);

  const visibleTasks = useMemo(
    () => db.tasks.filter((t) => canAccessClient(t.clientId)),
    [db.tasks, canAccessClient]
  );

  const filteredEntries = useMemo(() => {
    return (db.timeEntries ?? []).filter((e) => {
      if (e.clientId && !canAccessClient(e.clientId)) return false;
      if (!canSeeAllClients && e.employeeId !== currentUser.id) return false;
      if (empFilter !== 'All' && e.employeeId !== empFilter) return false;
      if (clientFilter !== 'All' && e.clientId !== clientFilter) return false;
      if (projectFilter !== 'All' && e.projectId !== projectFilter) return false;
      const day = e.startTime.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      return true;
    });
  }, [db.timeEntries, canAccessClient, canSeeAllClients, currentUser.id, empFilter, clientFilter, projectFilter, dateFrom, dateTo]);

  const totalMinutes = filteredEntries.reduce((s, e) => s + e.durationMinutes, 0);

  const hoursByEmployee = useMemo(() => {
    const map = new Map<string, number>();
    filteredEntries.forEach((e) => {
      const emp = db.employees.find((x) => x.id === e.employeeId);
      const label = emp?.nickname ?? 'ไม่ระบุ';
      map.set(label, (map.get(label) ?? 0) + e.durationMinutes);
    });
    return Array.from(map.entries()).map(([พนักงาน, นาที]) => ({
      พนักงาน,
      ชั่วโมง: Number((นาที / 60).toFixed(1)),
    }));
  }, [filteredEntries, db.employees]);

  const hoursByClient = useMemo(() => {
    const map = new Map<string, number>();
    filteredEntries.forEach((e) => {
      const cli = db.clients.find((c) => c.id === e.clientId);
      const label = cli?.brandName ?? 'งานภายใน';
      map.set(label, (map.get(label) ?? 0) + e.durationMinutes);
    });
    return Array.from(map.entries()).map(([แบรนด์, นาที]) => ({
      แบรนด์,
      ชั่วโมง: Number((นาที / 60).toFixed(1)),
    }));
  }, [filteredEntries, db.clients]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const task = db.tasks.find((t) => t.id === mTaskId);
    const res = addTimeEntry({
      employeeId: canSeeAllClients ? mEmpId : currentUser.id,
      taskId: task?.id,
      projectId: task?.projectId,
      clientId: task?.clientId,
      startTime: mStart,
      endTime: mEnd,
      description: mDesc.trim() || task?.title || 'บันทึกเวลาทำงาน',
    });
    if (res.ok) {
      setManualOpen(false);
      setMDesc('');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="บันทึกเวลาและวิเคราะห์ภาระงาน (Time Tracking)"
        description="จับเวลาทำงานแบบเรียลไทม์ บันทึกเวลาย้อนหลังพร้อมป้องกันช่วงเวลาทับซ้อน และวิเคราะห์การจัดสรรเวลาแยกตามทีม/ลูกค้า"
        actions={
          <Button onClick={() => setManualOpen(true)}>
            <Plus className="w-4 h-4" /> บันทึกเวลาด้วยตนเอง
          </Button>
        }
      />

      {/* Live Timer Card */}
      <Card className="p-5 bg-gradient-banner border-[#E7DFFC]">
        {activeTimer ? (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="h-12 w-12 rounded-[14px] bg-gradient-primary text-white flex items-center justify-center shrink-0 shadow-purple-glow">
                <Timer className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge tone={activeTimer.isPaused ? 'warning' : 'success'}>
                    {activeTimer.isPaused ? 'พักชั่วคราว' : 'กำลังจับเวลา'}
                  </Badge>
                  <span className="font-mono text-[22px] font-bold text-[#312166]">
                    {formatSecondsClock(elapsedSeconds)}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-[#28243A] truncate mt-0.5">{activeTimer.description}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {activeTimer.isPaused ? (
                <Button size="sm" onClick={resumeTimer}><Play className="w-3.5 h-3.5" /> จับเวลาต่อ</Button>
              ) : (
                <Button size="sm" variant="secondary" onClick={pauseTimer}><Pause className="w-3.5 h-3.5" /> พักชั่วคราว</Button>
              )}
              <Button size="sm" onClick={() => stopTimer()}><Square className="w-3.5 h-3.5 fill-current" /> หยุดและบันทึก</Button>
              <Button size="icon" variant="ghost" onClick={discardTimer} aria-label="ยกเลิกการจับเวลา" title="ยกเลิก"><X className="w-4 h-4 text-[#B83249]" /></Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select aria-label="เลือกงานที่กำลังทำ" value={timerTaskId} onChange={(e) => setTimerTaskId(e.target.value)} className="bg-white">
                <option value="">— เลือกงานที่กำลังทำ —</option>
                {visibleTasks.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </Select>
              <Input
                aria-label="รายละเอียดงานที่กำลังทำ"
                value={timerDesc}
                onChange={(e) => setTimerDesc(e.target.value)}
                placeholder="รายละเอียดงานที่กำลังทำ (ไม่บังคับ)..."
                className="bg-white"
              />
            </div>
            <Button
              onClick={() => {
                const task = db.tasks.find((t) => t.id === timerTaskId);
                startTimer({
                  taskId: task?.id,
                  projectId: task?.projectId,
                  clientId: task?.clientId,
                  description: timerDesc.trim() || task?.title || 'ทำงานทั่วไป',
                });
                setTimerDesc('');
              }}
            >
              <Play className="w-4 h-4" /> เริ่มจับเวลา
            </Button>
          </div>
        )}
      </Card>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="เวลารวมที่บันทึก" value={formatMinutesToHours(totalMinutes)} subtext={`${filteredEntries.length} รายการ`} icon={<Clock className="w-5 h-5" />} highlight />
        <StatCard label="จำนวนพนักงานที่บันทึก" value={new Set(filteredEntries.map((e) => e.employeeId)).size} icon={<Users className="w-5 h-5" />} accent="info" />
        <StatCard label="โปรเจกต์ที่มีการบันทึก" value={new Set(filteredEntries.map((e) => e.projectId).filter(Boolean)).size} icon={<Briefcase className="w-5 h-5" />} accent="purple" />
        <StatCard
          label="เฉลี่ยต่อรายการ"
          value={filteredEntries.length ? formatMinutesToHours(Math.round(totalMinutes / filteredEntries.length)) : '0 นาที'}
          subtext="ข้อมูลการจัดสรรภาระงาน"
          icon={<BarChart3 className="w-5 h-5" />}
          accent="success"
        />
      </div>

      {/* Filters & Tabs */}
      <Card className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <Tabs
          active={tab}
          onChange={(id) => setTab(id as 'entries' | 'analytics')}
          tabs={[
            { id: 'entries', label: 'รายการบันทึกเวลา', count: filteredEntries.length },
            { id: 'analytics', label: 'วิเคราะห์การจัดสรรเวลา (Workload Analytics)' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Input aria-label="ตั้งแต่วันที่" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-full sm:w-36" />
          <span className="text-[#706C84] text-xs">ถึง</span>
          <Input aria-label="ถึงวันที่" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-full sm:w-36" />
          {canSeeAllClients && (
            <Select aria-label="กรองตามพนักงาน" value={empFilter} onChange={(e) => setEmpFilter(e.target.value)} className="w-full sm:w-36">
              <option value="All">ทุกคน</option>
              {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.nickname}</option>)}
            </Select>
          )}
          <Select aria-label="กรองตามลูกค้า" value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="w-full sm:w-40">
            <option value="All">ทุกลูกค้า</option>
            {db.clients.filter((c) => canAccessClient(c.id)).map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
          </Select>
        </div>
      </Card>

      {tab === 'entries' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                  <th className="py-3 px-4">พนักงาน</th>
                  <th className="py-3 px-4">งาน / รายละเอียด</th>
                  <th className="py-3 px-4">ลูกค้า / โปรเจกต์</th>
                  <th className="py-3 px-4">ช่วงเวลา</th>
                  <th className="py-3 px-4 text-right">ระยะเวลา</th>
                  <th className="py-3 px-4 text-right">ลบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                {filteredEntries.map((entry) => {
                  const emp = db.employees.find((e) => e.id === entry.employeeId);
                  const cli = db.clients.find((c) => c.id === entry.clientId);
                  const proj = db.projects.find((p) => p.id === entry.projectId);
                  return (
                    <tr key={entry.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {emp && <Avatar name={emp.fullName} color={emp.avatarColor} size="xs" />}
                          <span className="font-semibold text-[#28243A]">{emp?.nickname ?? '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-sm">
                        <p className="font-medium text-[#28243A] truncate">{entry.description}</p>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {cli && <Badge tone="purple">{cli.brandName}</Badge>}
                          {proj && <span className="text-[11.5px] text-[#5E5A72] truncate max-w-[160px]">{proj.name}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[12px] text-[#5E5A72] whitespace-nowrap">
                        {entry.startTime.slice(0, 10)} · {entry.startTime.slice(11, 16)}–{entry.endTime.slice(11, 16)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#312166]">
                        {formatMinutesToHours(entry.durationMinutes)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`ลบบันทึกเวลา ${entry.description}`}
                          title="ลบบันทึกเวลา"
                          onClick={() => deleteTimeEntry(entry.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[#B83249]" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="text-[15.5px] font-semibold text-[#28243A]">การจัดสรรชั่วโมงทำงานแยกตามพนักงาน</h3>
            <p className="text-[12px] text-[#5E5A72] mb-4">ใช้ดูความสมดุลภาระงานของทีม (ชั่วโมง)</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hoursByEmployee} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1EEF7" />
                  <XAxis dataKey="พนักงาน" tick={{ fontSize: 12, fill: '#28243A' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#77738A' }} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #ECE9F3', fontSize: 12 }} />
                  <Bar dataKey="ชั่วโมง" fill="#402D7F" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-[15.5px] font-semibold text-[#28243A]">การจัดสรรชั่วโมงทำงานแยกตามแบรนด์ลูกค้า</h3>
            <p className="text-[12px] text-[#5E5A72] mb-4">ดูสัดส่วนเวลาที่ทีมใช้ดูแลแต่ละแบรนด์ (ชั่วโมง)</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hoursByClient} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1EEF7" />
                  <XAxis dataKey="แบรนด์" tick={{ fontSize: 12, fill: '#28243A' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#77738A' }} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #ECE9F3', fontSize: 12 }} />
                  <Bar dataKey="ชั่วโมง" fill="#39B982" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Manual Time Entry Modal */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="บันทึกเวลาทำงานด้วยตนเอง"
        subtitle="ระบบตรวจสอบความถูกต้องและป้องกันการบันทึกช่วงเวลาทับซ้อนโดยอัตโนมัติ"
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {canSeeAllClients && (
              <FieldLabel label="พนักงาน">
                <Select value={mEmpId} onChange={(e) => setMEmpId(e.target.value)}>
                  {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                </Select>
              </FieldLabel>
            )}
            <FieldLabel label="งาน (Task)">
              <Select value={mTaskId} onChange={(e) => setMTaskId(e.target.value)}>
                <option value="">งานทั่วไป</option>
                {visibleTasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="เวลาเริ่มต้น" required>
              <Input type="datetime-local" value={mStart} onChange={(e) => setMStart(e.target.value)} required />
            </FieldLabel>
            <FieldLabel label="เวลาสิ้นสุด" required>
              <Input type="datetime-local" value={mEnd} onChange={(e) => setMEnd(e.target.value)} required />
            </FieldLabel>
          </div>
          <FieldLabel label="รายละเอียดงานที่ทำ" required>
            <Input value={mDesc} onChange={(e) => setMDesc(e.target.value)} required placeholder="เช่น ออกแบบแบนเนอร์ชุดของขวัญ v2" />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setManualOpen(false)}>ยกเลิก</Button>
            <Button type="submit">บันทึกเวลา</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
