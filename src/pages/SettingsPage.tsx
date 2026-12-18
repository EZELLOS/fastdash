import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SiteBuilderPanel } from '@/components/SiteBuilderPanel';
import {
  Shield,
  Database,
  Activity,
  RotateCcw,
  Download,
  Upload,
  FileSpreadsheet,
  Building2,
  CheckCircle2,
  BookOpen,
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState(() => searchParams.get('tab') || 'builder');
  const [builderPageId, setBuilderPageId] = useState<string | null>(() => searchParams.get('page'));
  const [companyName, setCompanyName] = useState(db.settings.companyName);
  const [tagline, setTagline] = useState(db.settings.companyTagline);
  const [timezone, setTimezone] = useState(db.settings.timezone);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const qTab = searchParams.get('tab');
    const qPage = searchParams.get('page');
    if (qTab) setTab(qTab);
    if (qPage) setBuilderPageId(qPage);
  }, [searchParams]);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ companyName, companyTagline: tagline, timezone });
  };

  const EXTRA_STORAGE_KEYS = [
    'fastdash_monthly_timelines_v1',
    'fastdash_credentials_v1',
    'fastdash_creative_months',
    'fastdash_creative_board_bg_v1',
    'fastdash_note_meta_v1',
  ] as const;

  const handleExportJson = () => {
    const extras: Record<string, unknown> = {};
    EXTRA_STORAGE_KEYS.forEach((k) => {
      try {
        const raw = localStorage.getItem(k);
        if (raw) extras[k] = JSON.parse(raw);
      } catch {
        // ignore
      }
    });
    const payload = {
      app: 'Fastflow',
      exportedAt: new Date().toISOString(),
      db,
      extras,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Fastflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('สำรองข้อมูลทั้งระบบสำเร็จ', 'รวมลูกค้า งาน กราฟิก Timeline และรหัสผ่านแล้ว', 'info');
  };

  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const restoredDb = parsed.db && parsed.db.clients ? parsed.db : parsed.clients ? parsed : null;
        if (!restoredDb) {
          pushToast('ไฟล์สำรองไม่ถูกต้อง', 'กรุณาเลือกไฟล์ .json ที่ส่งออกจาก Fastflow', 'warning');
          return;
        }
        localStorage.setItem('agency_os_db_v3', JSON.stringify(restoredDb));
        if (parsed.extras && typeof parsed.extras === 'object') {
          EXTRA_STORAGE_KEYS.forEach((k) => {
            if (parsed.extras[k] !== undefined) {
              localStorage.setItem(k, JSON.stringify(parsed.extras[k]));
            }
          });
        }
        pushToast('กู้คืนข้อมูลสำเร็จ', 'กำลังรีเฟรชหน้าเพื่อโหลดข้อมูลล่าสุด...');
        setTimeout(() => window.location.reload(), 700);
      } catch {
        pushToast('อ่านไฟล์สำรองไม่สำเร็จ', 'ไฟล์อาจเสียหายหรือไม่ใช่รูปแบบ JSON', 'warning');
      }
    };
    reader.readAsText(file);
  };

  /** Export UTF-8 BOM CSV so Thai characters open cleanly in Microsoft Excel */
  const downloadCsv = (filename: string, headers: string[], rows: (string | number | undefined)[][]) => {
    const escapeCell = (val: string | number | undefined) => {
      const s = String(val ?? '').replace(/\r?\n/g, ' ');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const csvLines = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\r\n');
    const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('ส่งออกไฟล์ Excel (CSV) สำเร็จ', `${filename}.csv`);
  };

  const exportClientsCsv = () => {
    downloadCsv(
      'Fastflow-clients',
      ['แบรนด์', 'บริษัท', 'ผู้ติดต่อ', 'เบอร์โทร', 'อีเมล', 'LINE', 'เว็บไซต์', 'สถานะ', 'ค่าบริการรายเดือน (บาท)'],
      db.clients.map((c) => [
        c.brandName,
        c.companyName,
        c.contactPerson,
        c.phone,
        c.email,
        c.lineContact,
        c.website,
        c.status,
        c.monthlyRetainer,
      ])
    );
  };

  const exportTasksCsv = () => {
    downloadCsv(
      'Fastflow-tasks',
      ['ชื่องาน', 'ลูกค้า', 'แผนก', 'ผู้รับผิดชอบ', 'ความสำคัญ', 'สถานะ', 'วันเริ่ม', 'กำหนดส่ง'],
      db.tasks.map((t) => [
        t.title,
        db.clients.find((c) => c.id === t.clientId)?.brandName ?? '',
        thLabel(t.department),
        db.employees.find((e) => e.id === t.assigneeId)?.fullName ?? '',
        thLabel(t.priority),
        thLabel(t.status),
        t.startDate,
        t.deadline,
      ])
    );
  };

  const exportArtworksCsv = () => {
    downloadCsv(
      'Fastflow-artworks',
      ['ชื่องานกราฟิก', 'ลูกค้า', 'เดือน', 'ประเภท', 'ขนาด', 'ดีไซเนอร์', 'สถานะ', 'แก้ไขแล้ว/โควตา', 'ข้อความบนภาพ (Text Design)'],
      db.artworks.map((a) => [
        a.name,
        db.clients.find((c) => c.id === a.clientId)?.brandName ?? '',
        a.monthKey ?? a.deadline.slice(0, 7),
        a.artworkType,
        a.dimensions,
        db.employees.find((e) => e.id === a.designerId)?.fullName ?? '',
        thLabel(a.status),
        `${a.usedRevisions}/${a.revisionQuota}`,
        a.textDesign ?? '',
      ])
    );
  };

  const exportContentCsv = () => {
    downloadCsv(
      'Fastflow-content',
      ['หัวข้อบทความ', 'ลูกค้า', 'หมวดหมู่', 'คีย์เวิร์ดหลัก', 'สถานะ', 'วันเผยแพร่', 'ลิงก์บทความ'],
      db.contentItems.map((c) => [
        c.topic,
        db.clients.find((cl) => cl.id === c.clientId)?.brandName ?? '',
        c.category,
        c.targetKeyword,
        thLabel(c.status),
        c.publishDate,
        c.articleUrl ?? '',
      ])
    );
  };

  const exportWebsitesCsv = () => {
    downloadCsv(
      'Fastflow-websites',
      ['ชื่อเว็บไซต์', 'ลูกค้า', 'URL', 'CMS', 'วันหมดอายุโดเมน', 'วันหมดอายุโฮสติ้ง', 'สถานะ'],
      db.websites.map((w) => [
        w.name,
        db.clients.find((c) => c.id === w.clientId)?.brandName ?? '',
        w.url,
        w.cms,
        w.domain.expirationDate,
        w.hosting.expirationDate,
        thLabel(w.health),
      ])
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ตั้งค่าระบบและการบริหารจัดการ"
        description="จัดการข้อมูลบริษัท สิทธิ์ผู้ใช้งานตามบทบาท (RBAC) การเชื่อมต่อ Supabase และบันทึกการใช้งานระบบ"
        actions={
          <Button variant="secondary" onClick={() => navigate('/guide')}>
            <BookOpen className="w-4 h-4" /> คู่มือการใช้งานระบบ
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'builder', label: 'ปรับแต่งเว็บ (Site Builder)' },
          { id: 'general', label: 'ข้อมูลบริษัทและฐานข้อมูล' },
          { id: 'rbac', label: 'ผู้ใช้งานและสิทธิ์ (RBAC)' },
          { id: 'logs', label: 'บันทึกกิจกรรมระบบ', count: db.activityLogs.length },
        ]}
      />

      {tab === 'builder' && <SiteBuilderPanel initialPageId={builderPageId} />}

      {tab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2 p-6">
            <h2 className="text-[16px] font-semibold flex items-center gap-2 mb-4">
              <Building2 className="w-4.5 h-4.5 text-[#402D7F]" /> ข้อมูลบริษัท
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
              <Database className="w-4.5 h-4.5 text-[#402D7F]" /> ฐานข้อมูลและระบบหลังบ้าน
            </h2>
            <div className="p-3.5 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-semibold">Supabase PostgreSQL</span>
                <Badge tone={isSupabaseConfigured ? 'success' : 'purple'}>
                  {isSupabaseConfigured ? 'เชื่อมต่อแล้ว' : 'โหมด Local Storage'}
                </Badge>
              </div>
              <p className="text-[11.5px] text-[#5E5A72]">
                ไฟล์โครงสร้างฐานข้อมูลพร้อม RLS อยู่ที่ <code>supabase/schema.sql</code> สามารถใส่ค่า <code>VITE_SUPABASE_URL</code> ใน <code>.env</code> เพื่อเชื่อมต่อระบบคลาวด์ได้ทันที
              </p>
            </div>
            <div className="space-y-2 pt-2">
              <input
                ref={restoreInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleRestoreJson}
              />
              <Button variant="secondary" className="w-full justify-center" onClick={handleExportJson}>
                <Download className="w-4 h-4" /> สำรองข้อมูลทั้งระบบ (Backup JSON)
              </Button>
              <Button
                variant="outline"
                className="w-full justify-center"
                onClick={() => restoreInputRef.current?.click()}
              >
                <Upload className="w-4 h-4" /> กู้คืนข้อมูลจากไฟล์ (Restore JSON)
              </Button>
              <Button variant="outline" className="w-full justify-center" onClick={resetDemoData}>
                <RotateCcw className="w-4 h-4" /> รีเซ็ตเป็นข้อมูลเริ่มต้น
              </Button>
            </div>
          </Card>

          {/* Export Excel (CSV) Card */}
          <Card className="lg:col-span-3 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold flex items-center gap-2">
                  <FileSpreadsheet className="w-4.5 h-4.5 text-[#402D7F]" /> ส่งออกข้อมูลเป็น Excel (CSV ภาษาไทย)
                </h2>
                <p className="text-[12px] text-[#5E5A72] mt-0.5">
                  เปิดใน Microsoft Excel หรือ Google Sheets ได้ทันทีโดยภาษาไทยไม่เพี้ยน (UTF-8 BOM)
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <Button variant="outline" className="justify-center" onClick={exportClientsCsv}>
                <Download className="w-3.5 h-3.5" /> ลูกค้า ({db.clients.length})
              </Button>
              <Button variant="outline" className="justify-center" onClick={exportTasksCsv}>
                <Download className="w-3.5 h-3.5" /> งานโปรเจกต์ ({db.tasks.length})
              </Button>
              <Button variant="outline" className="justify-center" onClick={exportArtworksCsv}>
                <Download className="w-3.5 h-3.5" /> งานกราฟิก ({db.artworks.length})
              </Button>
              <Button variant="outline" className="justify-center" onClick={exportContentCsv}>
                <Download className="w-3.5 h-3.5" /> บทความ ({db.contentItems.length})
              </Button>
              <Button variant="outline" className="justify-center" onClick={exportWebsitesCsv}>
                <Download className="w-3.5 h-3.5" /> เว็บไซต์ ({db.websites.length})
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
                <Shield className="w-4 h-4 text-[#402D7F]" /> จัดการสิทธิ์ผู้ใช้งานแต่ละคน
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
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
                          <p className="text-[11.5px] text-[#5E5A72]">{emp.email}</p>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#5E5A72]">{thLabel(emp.department)}</td>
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
                  <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11px] font-semibold text-[#5E5A72]">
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
            <Activity className="w-4 h-4 text-[#402D7F]" />
            <h3 className="text-[15px] font-semibold">ประวัติการใช้งานระบบ (Audit Logs)</h3>
          </div>
          <div className="divide-y divide-[#F1EEF7]">
            {db.activityLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
                <div>
                  <span className="font-semibold text-[#28243A]">{log.actor}</span>{' '}
                  <span className="text-[#5E5A72]">{log.action}</span>{' '}
                  <span className="font-medium text-[#312166]">{log.target}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge tone="purple">{log.module}</Badge>
                  <span className="text-[11.5px] text-[#706C84]">{log.createdAt}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
