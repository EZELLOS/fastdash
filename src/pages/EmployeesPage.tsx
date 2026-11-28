import React, { useMemo, useState } from 'react';
import {
  Search,
  Mail,
  Phone,
  Calendar,
  CheckCircle2,
  XCircle,
  UserPlus,
  FileText,
  Briefcase,
  Edit2,
  UserX,
} from 'lucide-react';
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
  ProgressBar,
  Select,
  StatCard,
  Tabs,
  Textarea,
  statusTone,
} from '@/components/ui';
import type { DepartmentName, Employee, EmployeeStatus, LeaveType, UserRole } from '@/types/agency';
import { formatDate, thLabel } from '@/lib/utils';

const DEPARTMENTS: DepartmentName[] = [
  'Graphic Design',
  'Video Production',
  'Website Development',
  'SEO & Content',
  'Account Executive',
  'Marketing',
  'Administration',
];

const STATUSES: EmployeeStatus[] = ['Working', 'On Leave', 'Sick Leave', 'Personal Leave', 'Vacation', 'Resigned'];
const ROLES: UserRole[] = ['Administrator', 'Management', 'Department Manager', 'Employee', 'Guest / Client'];

export const EmployeesPage: React.FC = () => {
  const { db, addEmployee, updateEmployee, deleteEmployee, addLeaveRequest, updateLeaveStatus } = useAgency();

  const [tab, setTab] = useState('directory');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');

  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState<DepartmentName>('Graphic Design');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [startDate, setStartDate] = useState('2026-11-27');
  const [status, setStatus] = useState<EmployeeStatus>('Working');
  const [role, setRole] = useState<UserRole>('Employee');

  const [lvEmpId, setLvEmpId] = useState(db.employees[0]?.id ?? '');
  const [lvType, setLvType] = useState<LeaveType>('Vacation');
  const [lvStart, setLvStart] = useState('2026-12-05');
  const [lvEnd, setLvEnd] = useState('2026-12-06');
  const [lvDays, setLvDays] = useState(2);
  const [lvReason, setLvReason] = useState('');
  const [lvDoc, setLvDoc] = useState('');

  const filteredEmployees = useMemo(() => {
    return db.employees.filter((e) => {
      if (deptFilter !== 'All' && e.department !== deptFilter) return false;
      if (
        search &&
        !e.fullName.toLowerCase().includes(search.toLowerCase()) &&
        !e.position.toLowerCase().includes(search.toLowerCase()) &&
        !e.email.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [db.employees, search, deptFilter]);

  const openCreateEmp = () => {
    setEditingEmp(null);
    setFullName('');
    setNickname('');
    setPosition('');
    setDepartment('Graphic Design');
    setEmail('');
    setPhone('');
    setStartDate(new Date().toISOString().slice(0, 10));
    setStatus('Working');
    setRole('Employee');
    setEmpModalOpen(true);
  };

  const openEditEmp = (emp: Employee) => {
    setEditingEmp(emp);
    setFullName(emp.fullName);
    setNickname(emp.nickname);
    setPosition(emp.position);
    setDepartment(emp.department);
    setEmail(emp.email);
    setPhone(emp.phone);
    setStartDate(emp.startDate);
    setStatus(emp.status);
    setRole(emp.role);
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    if (editingEmp) {
      updateEmployee(editingEmp.id, {
        fullName,
        nickname: nickname || fullName.split(' ')[0],
        position,
        department,
        email,
        phone,
        startDate,
        status,
        role,
        isActive: status !== 'Resigned',
      });
    } else {
      addEmployee({
        fullName,
        nickname: nickname || fullName.split(' ')[0],
        avatarColor: '#402D7F',
        position: position || 'เจ้าหน้าที่',
        department,
        email,
        phone,
        startDate,
        status,
        role,
        leaveQuota: { sick: 30, personal: 6, vacation: 10 },
        leaveUsed: { sick: 0, personal: 0, vacation: 0 },
        isActive: status !== 'Resigned',
      });
    }
    setEmpModalOpen(false);
  };

  const handleCreateLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lvEmpId || !lvReason.trim()) return;
    addLeaveRequest({
      employeeId: lvEmpId,
      leaveType: lvType,
      startDate: lvStart,
      endDate: lvEnd,
      days: Number(lvDays) || 1,
      reason: lvReason,
      documentName: lvDoc || undefined,
    });
    setLeaveModalOpen(false);
    setLvReason('');
    setLvDoc('');
  };

  const workingCount = db.employees.filter((e) => e.isActive && e.status === 'Working').length;
  const leaveCount = db.employees.filter((e) => e.isActive && e.status !== 'Working').length;
  const pendingLeaves = db.leaveRequests.filter((l) => l.status === 'Pending').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="จัดการพนักงานและการลา"
        description="ข้อมูลพนักงานทั้งหมด การอนุมัติวันลา สิทธิ์วันลาคงเหลือ และภาระงานรายบุคคล"
        actions={
          <>
            <Button variant="secondary" onClick={() => setLeaveModalOpen(true)}>
              <Calendar className="w-4 h-4" /> ยื่นคำขอลางาน
            </Button>
            <Button onClick={openCreateEmp}>
              <UserPlus className="w-4 h-4" /> เพิ่มพนักงาน
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="พนักงานที่ปฏิบัติงานอยู่" value={db.employees.filter((e) => e.isActive).length} icon={<Briefcase className="w-5 h-5" />} accent="purple" />
        <StatCard label="เข้างานวันนี้" value={workingCount} icon={<CheckCircle2 className="w-5 h-5" />} accent="success" />
        <StatCard label="ลางานวันนี้" value={leaveCount} icon={<Calendar className="w-5 h-5" />} accent="warning" />
        <StatCard label="คำขอลาที่รออนุมัติ" value={pendingLeaves} icon={<FileText className="w-5 h-5" />} accent="info" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'directory', label: 'รายชื่อพนักงาน', count: db.employees.length },
            { id: 'leaves', label: 'จัดการการลางาน', count: db.leaveRequests.length },
            { id: 'workload', label: 'ภาระงานพนักงาน' },
          ]}
        />
        {tab === 'directory' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#A5A1B2] absolute left-3 top-2.5" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาชื่อหรือตำแหน่ง..." className="pl-8" />
            </div>
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-full sm:w-44">
              <option value="All">ทุกแผนก</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{thLabel(d)}</option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {tab === 'directory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredEmployees.map((emp) => {
            const remVacation = emp.leaveQuota.vacation - emp.leaveUsed.vacation;
            const remPersonal = emp.leaveQuota.personal - emp.leaveUsed.personal;
            return (
              <Card key={emp.id} className="p-5 flex flex-col justify-between gap-4 hover:border-[#C7B7F5]">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.fullName} color={emp.avatarColor} size="lg" />
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#28243A] truncate">{emp.fullName}</p>
                        <p className="text-[12.5px] text-[#77738A] truncate">{emp.position}</p>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          <Badge tone="purple">{thLabel(emp.department)}</Badge>
                          <Badge tone={statusTone(emp.status)}>{thLabel(emp.status)}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[#F1EEF7] space-y-1.5 text-[12px] text-[#77738A]">
                    <p className="flex items-center gap-2 truncate"><Mail className="w-3.5 h-3.5 text-[#A5A1B2]" /> {emp.email}</p>
                    <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5 text-[#A5A1B2]" /> {emp.phone || '—'}</p>
                    <p className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-[#A5A1B2]" /> เริ่มงาน {formatDate(emp.startDate)} · {thLabel(emp.role)}</p>
                  </div>

                  <div className="mt-3 p-2.5 rounded-[10px] bg-[#F8F6FD] flex items-center justify-between text-[11.5px]">
                    <span className="text-[#77738A]">วันลาคงเหลือ</span>
                    <span className="font-medium text-[#28243A]">
                      พักร้อน: <strong className="text-[#402D7F]">{remVacation} วัน</strong> · ลากิจ: <strong>{remPersonal} วัน</strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1EEF7]">
                  <Button variant="outline" size="sm" onClick={() => openEditEmp(emp)}>
                    <Edit2 className="w-3.5 h-3.5" /> แก้ไข
                  </Button>
                  {emp.isActive && (
                    <Button variant="danger" size="sm" onClick={() => deleteEmployee(emp.id)}>
                      <UserX className="w-3.5 h-3.5" /> ปิดใช้งาน
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'leaves' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#77738A]">
                  <th className="py-3 px-4">พนักงาน</th>
                  <th className="py-3 px-4">ประเภทการลา</th>
                  <th className="py-3 px-4">ช่วงวันที่</th>
                  <th className="py-3 px-4">เหตุผลและเอกสารแนบ</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4 text-right">ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                {db.leaveRequests.map((req) => {
                  const emp = db.employees.find((e) => e.id === req.employeeId);
                  return (
                    <tr key={req.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          {emp && <Avatar name={emp.fullName} color={emp.avatarColor} size="sm" />}
                          <div>
                            <p className="font-semibold text-[#28243A]">{emp?.fullName ?? 'ไม่ระบุ'}</p>
                            <p className="text-[11.5px] text-[#77738A]">{emp ? thLabel(emp.department) : ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone="purple">{thLabel(req.leaveType)}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-[12.5px]">
                        <p className="font-medium text-[#28243A]">{formatDate(req.startDate)} → {formatDate(req.endDate)}</p>
                        <p className="text-[11.5px] text-[#77738A]">{req.days} วัน</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-[#28243A]">{req.reason}</p>
                        {req.documentName && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#402D7F] mt-1">
                            <FileText className="w-3 h-3" /> {req.documentName}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={statusTone(req.status)}>{thLabel(req.status)}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {req.status === 'Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button size="sm" onClick={() => updateLeaveStatus(req.id, 'Approved')}>
                              <CheckCircle2 className="w-3.5 h-3.5" /> อนุมัติ
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => updateLeaveStatus(req.id, 'Rejected')}>
                              <XCircle className="w-3.5 h-3.5" /> ปฏิเสธ
                            </Button>
                          </div>
                        ) : (
                          <span className="text-[12px] text-[#A5A1B2]">ดำเนินการแล้ว</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'workload' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#77738A]">
                  <th className="py-3 px-4">พนักงาน</th>
                  <th className="py-3 px-4">แผนก</th>
                  <th className="py-3 px-4 text-center">งานทั้งหมด</th>
                  <th className="py-3 px-4 text-center">กำลังทำ</th>
                  <th className="py-3 px-4 text-center">เสร็จแล้ว</th>
                  <th className="py-3 px-4 text-center">เลยกำหนด</th>
                  <th className="py-3 px-4 w-48">ระดับภาระงาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                {db.employees.filter((e) => e.isActive).map((emp) => {
                  const tasks = db.tasks.filter((t) => t.assigneeId === emp.id);
                  const inProg = tasks.filter((t) => t.status === 'In Progress' || t.status === 'Pending Approval' || t.status === 'In Revision').length;
                  const done = tasks.filter((t) => t.status === 'Completed').length;
                  const overdue = tasks.filter((t) => t.status === 'Overdue').length;
                  const openCount = tasks.length - done;
                  const capacity = Math.min(100, openCount * 30);
                  return (
                    <tr key={emp.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3.5 px-4 font-semibold text-[#28243A] flex items-center gap-2.5">
                        <Avatar name={emp.fullName} color={emp.avatarColor} size="sm" />
                        {emp.fullName}
                      </td>
                      <td className="py-3.5 px-4 text-[#77738A]">{thLabel(emp.department)}</td>
                      <td className="py-3.5 px-4 text-center font-semibold">{tasks.length}</td>
                      <td className="py-3.5 px-4 text-center text-[#402D7F] font-semibold">{inProg}</td>
                      <td className="py-3.5 px-4 text-center text-[#39B982] font-semibold">{done}</td>
                      <td className="py-3.5 px-4 text-center text-[#E87586] font-semibold">{overdue}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <ProgressBar value={capacity} color={capacity > 80 ? '#E87586' : '#402D7F'} />
                          <span className="text-[11.5px] font-medium text-[#77738A] w-9">{capacity}%</span>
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

      {/* Modal เพิ่ม/แก้ไขพนักงาน */}
      <Modal
        open={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title={editingEmp ? 'แก้ไขข้อมูลพนักงาน' : 'เพิ่มพนักงานใหม่'}
        subtitle="ข้อมูลพนักงานจะเชื่อมโยงกับทุกโมดูลในระบบโดยอัตโนมัติ"
      >
        <form onSubmit={handleSaveEmployee} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ชื่อ-นามสกุล" required>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="เช่น สมหญิง ใจดี" />
            </FieldLabel>
            <FieldLabel label="ชื่อเล่น">
              <Input value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder="เช่น หญิง" />
            </FieldLabel>
            <FieldLabel label="ตำแหน่ง" required>
              <Input value={position} onChange={(e) => setPosition(e.target.value)} required placeholder="เช่น UX/UI Designer" />
            </FieldLabel>
            <FieldLabel label="แผนก">
              <Select value={department} onChange={(e) => setDepartment(e.target.value as DepartmentName)}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{thLabel(d)}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="อีเมล" required>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@agencyos.co.th" />
            </FieldLabel>
            <FieldLabel label="เบอร์โทรศัพท์">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="081-xxx-xxxx" />
            </FieldLabel>
            <FieldLabel label="วันที่เริ่มงาน">
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="สถานะการทำงาน">
              <Select value={status} onChange={(e) => setStatus(e.target.value as EmployeeStatus)}>
                {STATUSES.map((s) => <option key={s} value={s}>{thLabel(s)}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="สิทธิ์ผู้ใช้งาน (RBAC)">
              <Select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                {ROLES.map((r) => <option key={r} value={r}>{thLabel(r)}</option>)}
              </Select>
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setEmpModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">{editingEmp ? 'บันทึกการแก้ไข' : 'เพิ่มพนักงาน'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal ยื่นคำขอลางาน */}
      <Modal
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="ยื่นคำขอลางาน"
        subtitle="ระบบจะแจ้งเตือนหัวหน้าแผนกเพื่อพิจารณาอนุมัติทันที"
      >
        <form onSubmit={handleCreateLeave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="พนักงาน" required>
              <Select value={lvEmpId} onChange={(e) => setLvEmpId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => (
                  <option key={e.id} value={e.id}>{e.fullName}</option>
                ))}
              </Select>
            </FieldLabel>
            <FieldLabel label="ประเภทการลา">
              <Select value={lvType} onChange={(e) => setLvType(e.target.value as LeaveType)}>
                <option value="Vacation">ลาพักร้อน</option>
                <option value="Sick Leave">ลาป่วย</option>
                <option value="Personal Leave">ลากิจ</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="วันที่เริ่มลา">
              <Input type="date" value={lvStart} onChange={(e) => setLvStart(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ถึงวันที่">
              <Input type="date" value={lvEnd} onChange={(e) => setLvEnd(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="จำนวนวันลา">
              <Input type="number" min={0.5} step={0.5} value={lvDays} onChange={(e) => setLvDays(Number(e.target.value))} />
            </FieldLabel>
            <FieldLabel label="ชื่อไฟล์เอกสารแนบ (ถ้ามี)">
              <Input value={lvDoc} onChange={(e) => setLvDoc(e.target.value)} placeholder="เช่น ใบรับรองแพทย์.pdf" />
            </FieldLabel>
          </div>
          <FieldLabel label="เหตุผลการลา" required>
            <Textarea rows={3} value={lvReason} onChange={(e) => setLvReason(e.target.value)} required placeholder="ระบุเหตุผลการลา..." />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setLeaveModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">ส่งคำขอลางาน</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
