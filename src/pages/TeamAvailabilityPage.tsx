import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserCheck,
  CalendarOff,
  Video,
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
} from '@/components/ui';
import { formatDate, thLabel } from '@/lib/utils';

type AvailabilityState = 'Available' | 'On Leave' | 'In Meeting' | 'Heavy Workload';

export const TeamAvailabilityPage: React.FC = () => {
  const { db } = useAgency();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'daily' | 'weekly'>('daily');
  const [selectedDate, setSelectedDate] = useState('2026-11-28');
  const [deptFilter, setDeptFilter] = useState('All');

  const activeEmployees = useMemo(
    () =>
      db.employees.filter(
        (e) => e.isActive && (deptFilter === 'All' || e.department === deptFilter)
      ),
    [db.employees, deptFilter]
  );

  // Derive real availability from existing Leave Requests (Approved), Meetings, and Tasks — zero duplicate records!
  const getEmployeeDayStatus = (empId: string, dateStr: string): {
    state: AvailabilityState;
    label: string;
    detail: string;
    openTasks: number;
    meetingsCount: number;
  } => {
    const emp = db.employees.find((e) => e.id === empId);
    const approvedLeave = db.leaveRequests.find(
      (l) =>
        l.employeeId === empId &&
        l.status === 'Approved' &&
        dateStr >= l.startDate &&
        dateStr <= l.endDate
    );
    const openTasks = db.tasks.filter((t) => t.assigneeId === empId && t.status !== 'Completed').length;
    const dayMeetings = db.meetings.filter(
      (m) => m.dateTime.slice(0, 10) === dateStr && m.participantIds.includes(empId)
    );

    if (approvedLeave) {
      return {
        state: 'On Leave',
        label: 'ลางาน (อนุมัติแล้ว)',
        detail: `${thLabel(approvedLeave.leaveType)} (${formatDate(approvedLeave.startDate)}–${formatDate(approvedLeave.endDate)})`,
        openTasks,
        meetingsCount: dayMeetings.length,
      };
    }

    if (dateStr === new Date().toISOString().slice(0, 10) && emp && emp.status !== 'Working') {
      return {
        state: 'On Leave',
        label: thLabel(emp.status),
        detail: 'สถานะประจำวัน: ลางาน',
        openTasks,
        meetingsCount: dayMeetings.length,
      };
    }

    if (dayMeetings.length > 0) {
      return {
        state: 'In Meeting',
        label: `ติดประชุม (${dayMeetings.length})`,
        detail: dayMeetings.map((m) => `${m.dateTime.slice(11, 16)} ${m.topic}`).join(', '),
        openTasks,
        meetingsCount: dayMeetings.length,
      };
    }

    if (openTasks >= 2) {
      return {
        state: 'Heavy Workload',
        label: 'ภาระงานหนาแน่น',
        detail: `มีงานค้าง ${openTasks} รายการ`,
        openTasks,
        meetingsCount: 0,
      };
    }

    return {
      state: 'Available',
      label: 'พร้อมรับงาน',
      detail: openTasks === 0 ? 'ว่างพร้อมรับงานใหม่' : `มีงานเปิดอยู่ ${openTasks} รายการ`,
      openTasks,
      meetingsCount: 0,
    };
  };

  const dailySummary = useMemo(() => {
    const rows = activeEmployees.map((emp) => ({
      emp,
      info: getEmployeeDayStatus(emp.id, selectedDate),
    }));
    return {
      rows,
      available: rows.filter((r) => r.info.state === 'Available').length,
      onLeave: rows.filter((r) => r.info.state === 'On Leave').length,
      inMeeting: rows.filter((r) => r.info.state === 'In Meeting').length,
      heavy: rows.filter((r) => r.info.state === 'Heavy Workload').length,
    };
  }, [activeEmployees, selectedDate, db.leaveRequests, db.meetings, db.tasks]);

  const weekDates = useMemo(() => {
    const base = new Date(`${selectedDate}T00:00:00`);
    const list: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      list.push(d.toISOString().slice(0, 10));
    }
    return list;
  }, [selectedDate]);

  const stateBadgeTone = (state: AvailabilityState) => {
    if (state === 'Available') return 'success';
    if (state === 'On Leave') return 'warning';
    if (state === 'In Meeting') return 'purple';
    return 'danger';
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตารางความพร้อมของทีม (Team Availability)"
        description="คำนวณความพร้อมจากข้อมูลจริงของการลาที่อนุมัติแล้ว ตารางประชุม และภาระงานปัจจุบัน (ไม่เปิดเผยรายละเอียดส่วนตัวของใบลา)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-40 bg-white"
            />
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-44 bg-white">
              <option value="All">ทุกแผนก</option>
              <option value="Graphic Design">กราฟิกดีไซน์</option>
              <option value="Video Production">ผลิตวิดีโอ</option>
              <option value="Website Development">พัฒนาเว็บไซต์</option>
              <option value="SEO & Content">SEO & คอนเทนต์</option>
              <option value="Account Executive">ดูแลลูกค้า (AE)</option>
              <option value="Marketing">การตลาดดิจิทัล</option>
            </Select>
            <div className="inline-flex rounded-[9px] border border-[#ECE9F3] overflow-hidden bg-white">
              <button
                onClick={() => setViewMode('daily')}
                className={`px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                  viewMode === 'daily' ? 'bg-[#402D7F] text-white' : 'text-[#5E5A72]'
                }`}
              >
                รายวัน
              </button>
              <button
                onClick={() => setViewMode('weekly')}
                className={`px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                  viewMode === 'weekly' ? 'bg-[#402D7F] text-white' : 'text-[#5E5A72]'
                }`}
              >
                รายสัปดาห์
              </button>
            </div>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="พร้อมรับงาน" value={dailySummary.available} icon={<UserCheck className="w-5 h-5" />} accent="success" />
        <StatCard label="ติดประชุมวันนี้" value={dailySummary.inMeeting} icon={<Video className="w-5 h-5" />} accent="purple" />
        <StatCard label="ลางาน (อนุมัติแล้ว)" value={dailySummary.onLeave} icon={<CalendarOff className="w-5 h-5" />} accent="warning" />
        <StatCard label="ภาระงานหนาแน่น" value={dailySummary.heavy} icon={<AlertTriangle className="w-5 h-5" />} accent="danger" />
      </div>

      {viewMode === 'daily' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {dailySummary.rows.map(({ emp, info }) => {
            const loadPct = Math.min(100, info.openTasks * 33);
            return (
              <Card key={emp.id} className="p-5 space-y-3.5 hover:border-[#C7B7F5]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={emp.fullName} color={emp.avatarColor} size="md" />
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-bold text-[#28243A] truncate">{emp.fullName}</p>
                      <p className="text-[12px] text-[#5E5A72] truncate">{emp.position} · {thLabel(emp.department)}</p>
                    </div>
                  </div>
                  <Badge tone={stateBadgeTone(info.state)}>{info.label}</Badge>
                </div>

                <p className="text-[12.5px] text-[#5E5A72] bg-[#F8F6FD] p-2.5 rounded-[10px] line-clamp-2">
                  {info.detail}
                </p>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11.5px]">
                    <span className="text-[#5E5A72]">ภาระงานเปิดอยู่</span>
                    <span className="font-semibold text-[#28243A]">{info.openTasks} งาน</span>
                  </div>
                  <ProgressBar value={loadPct} color={loadPct >= 66 ? '#E87586' : '#402D7F'} />
                </div>

                <div className="flex justify-end pt-2 border-t border-[#F1EEF7]">
                  <Button size="sm" variant="ghost" onClick={() => navigate('/employees')}>
                    ดูโปรไฟล์พนักงาน <ArrowUpRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F8F6FD] border-b border-[#ECE9F3] flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#402D7F]" />
            <span className="text-[14px] font-semibold">ตารางความพร้อมรายสัปดาห์ (เริ่ม {formatDate(selectedDate)})</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-[#F8F6FD]/60 border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                  <th className="py-3 px-4 w-56">พนักงาน</th>
                  {weekDates.map((d) => (
                    <th key={d} className="py-3 px-2.5 text-center">{formatDate(d)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[12px]">
                {activeEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#FAF8FF]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Avatar name={emp.fullName} color={emp.avatarColor} size="xs" />
                        <div className="min-w-0">
                          <p className="font-semibold text-[#28243A] truncate">{emp.nickname}</p>
                          <p className="text-[10.5px] text-[#706C84] truncate">{thLabel(emp.department)}</p>
                        </div>
                      </div>
                    </td>
                    {weekDates.map((d) => {
                      const info = getEmployeeDayStatus(emp.id, d);
                      return (
                        <td key={d} className="py-2.5 px-2 text-center" title={info.detail}>
                          <Badge tone={stateBadgeTone(info.state)} className="text-[10.5px]">
                            {info.state === 'Available' ? 'ว่าง' : info.state === 'On Leave' ? 'ลา' : info.state === 'In Meeting' ? 'ประชุม' : 'งานแน่น'}
                          </Badge>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
