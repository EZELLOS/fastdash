import React, { useState } from 'react';
import {
  Shield,
  Database,
  Activity,
  RotateCcw,
  Download,
  Building2,
  CheckCircle2,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  Avatar,
  Badge,
  Button,
  Card,
  FieldLabel,
  Input,
  PageHeader,
  Select,
  Tabs,
  statusTone,
} from '@/components/ui';
import type { UserRole } from '@/types/agency';
import { thLabel } from '@/lib/utils';

const ROLES: UserRole[] = ['Administrator', 'Management', 'Department Manager', 'Employee', 'Guest / Client'];

const ROLE_MATRIX = [
  { permission: 'จัดการข้อมูลลูกค้าและ Brand Guideline', Administrator: true, Management: true, 'Department Manager': true, Employee: false, 'Guest / Client': false },
  { permission: 'อนุมัติคำขอลางาน', Administrator: true, Management: true, 'Department Manager': true, Employee: false, 'Guest / Client': false },
  { permission: 'อนุมัติงานและงานกราฟิก', Administrator: true, Management: true, 'Department Manager': true, Employee: false, 'Guest / Client': true },
  { permission: 'จัดการค่าบริการรายเดือนและการเงิน', Administrator: true, Management: true, 'Department Manager': false, Employee: false, 'Guest / Client': false },
  { permission: 'ตั้งค่าระบบและสิทธิ์ผู้ใช้งาน (RBAC)', Administrator: true, Management: false, 'Department Manager': false, Employee: false, 'Guest / Client': false },
];

export const SettingsPage: React.FC = () => {
  const { db, updateSettings, updateEmployee, resetDemoData, pushToast } = useAgency();

  const [tab, setTab] = useState('general');
  const [companyName, setCompanyName] = useState(db.settings.companyName);
  const [tagline, setTagline] = useState(db.settings.companyTagline);
  const [timezone, setTimezone] = useState(db.settings.timezone);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ companyName, companyTagline: tagline, timezone });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agency-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('สำรองข้อมูลสำเร็จ', 'ดาวน์โหลดไฟล์ JSON เรียบร้อยแล้ว', 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตั้งค่าระบบและการบริหารจัดการ"
        description="จัดการข้อมูลบริษัท สิทธิ์ผู้ใช้งานตามบทบาท (RBAC) การเชื่อมต่อ Supabase และบันทึกการใช้งานระบบ"
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'general', label: 'ข้อมูลบริษัทและฐานข้อมูล' },
          { id: 'rbac', label: 'ผู้ใช้งานและสิทธิ์ (RBAC)' },
          { id: 'logs', label: 'บันทึกกิจกรรมระบบ', count: db.activityLogs.length },
        ]}
      />

      {tab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2 p-6">
            <h2 className="text-[16px] font-semibold flex items-center gap-2 mb-4">
              <Building2 className="w-4.5 h-4.5 text-[#7957D5]" /> ข้อมูลบริษัท
            </h2>
            <form onSubmit={handleSaveGeneral} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FieldLabel label="ชื่อบริษัท / เอเจนซี">
                  <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </FieldLabel>
                <FieldLabel label="เขตเวลา (Timezone)">
                  <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
                </FieldLabel>
              </div>
              <FieldLabel label="คำอธิบายสั้นๆ">
                <Input value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </FieldLabel>
              <div className="pt-2">
                <Button type="submit">บันทึกการตั้งค่า</Button>
              </div>
            </form>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="text-[16px] font-semibold flex items-center gap-2">
              <Database className="w-4.5 h-4.5 text-[#7957D5]" /> ฐานข้อมูลและระบบหลังบ้าน
            </h2>
            <div className="p-3.5 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold">Supabase PostgreSQL</span>
                <Badge tone={isSupabaseConfigured ? 'success' : 'purple'}>
                  {isSupabaseConfigured ? 'เชื่อมต่อแล้ว' : 'โหมด Local Storage'}
                </Badge>
              </div>
              <p className="text-[11.5px] text-[#77738A]">
                ไฟล์โครงสร้างฐานข้อมูลพร้อม RLS อยู่ที่ <code>supabase/schema.sql</code> สามารถใส่ค่า <code>VITE_SUPABASE_URL</code> ใน <code>.env</code> เพื่อเชื่อมต่อระบบคลาวด์ได้ทันที
              </p>
            </div>
            <div className="space-y-2 pt-2">
              <Button variant="secondary" className="w-full justify-center" onClick={handleExportJson}>
                <Download className="w-4 h-4" /> สำรองข้อมูลทั้งหมด (JSON)
              </Button>
              <Button variant="outline" className="w-full justify-center" onClick={resetDemoData}>
                <RotateCcw className="w-4 h-4" /> รีเซ็ตเป็นข้อมูลเริ่มต้น
              </Button>
            </div>
          </Card>
        </div>
      )}

      {tab === 'rbac' && (
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="p-4 border-b border-[#F1EEF7]">
              <h3 className="text-[15px] font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#7957D5]" /> จัดการสิทธิ์ผู้ใช้งานแต่ละคน
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#77738A]">
                    <th className="py-3 px-4">ผู้ใช้งาน</th>
                    <th className="py-3 px-4">แผนก</th>
                    <th className="py-3 px-4">สถานะ</th>
                    <th className="py-3 px-4 w-56">บทบาท / สิทธิ์</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                  {db.employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3 px-4 flex items-center gap-2.5">
                        <Avatar name={emp.fullName} color={emp.avatarColor} size="sm" />
                        <div>
                          <p className="font-semibold text-[#28243A]">{emp.fullName}</p>
                          <p className="text-[11.5px] text-[#77738A]">{emp.email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#77738A]">{thLabel(emp.department)}</td>
                      <td className="py-3 px-4"><Badge tone={statusTone(emp.status)}>{thLabel(emp.status)}</Badge></td>
                      <td className="py-3 px-4">
                        <Select
                          value={emp.role}
                          onChange={(e) => updateEmployee(emp.id, { role: e.target.value as UserRole })}
                          className="h-8 text-[12px]"
                        >
                          {ROLES.map((r) => <option key={r} value={r}>{thLabel(r)}</option>)}
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="p-4 border-b border-[#F1EEF7]">
              <h3 className="text-[15px] font-semibold">ตารางสิทธิ์การใช้งานตามบทบาท (RBAC Matrix)</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11px] font-semibold text-[#77738A]">
                    <th className="py-3 px-4">สิทธิ์การทำงาน</th>
                    {ROLES.map((r) => <th key={r} className="py-3 px-3 text-center">{thLabel(r)}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEF7]">
                  {ROLE_MATRIX.map((row) => (
                    <tr key={row.permission}>
                      <td className="py-3 px-4 font-medium text-[#28243A]">{row.permission}</td>
                      {ROLES.map((r) => (
                        <td key={r} className="py-3 px-3 text-center">
                          {row[r] ? <CheckCircle2 className="w-4 h-4 text-[#39B982] mx-auto" /> : <span className="text-[#D4CFE2]">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {tab === 'logs' && (
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-[#F1EEF7] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#7957D5]" />
            <h3 className="text-[15px] font-semibold">ประวัติการใช้งานระบบ (Audit Logs)</h3>
          </div>
          <div className="divide-y divide-[#F1EEF7]">
            {db.activityLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
                <div>
                  <span className="font-semibold text-[#28243A]">{log.actor}</span>{' '}
                  <span className="text-[#77738A]">{log.action}</span>{' '}
                  <span className="font-medium text-[#6242BD]">{log.target}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone="purple">{log.module}</Badge>
                  <span className="text-[11.5px] text-[#A5A1B2]">{log.createdAt}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
