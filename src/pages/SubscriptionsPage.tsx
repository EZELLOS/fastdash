import React, { useMemo, useState } from 'react';
import {
  Plus,
  CreditCard,
  AlertTriangle,
  CalendarClock,
  Trash2,
  ExternalLink,
  PieChart as PieIcon,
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
  Badge,
  Button,
  Card,
  ConfirmDialog,
  FieldLabel,
  Input,
  Modal,
  PageHeader,
  Select,
  StatCard,
  statusTone,
} from '@/components/ui';
import type { SubscriptionCategory } from '@/types/agency';
import { daysUntil, formatCurrency, formatDate, thLabel } from '@/lib/utils';

const SUB_CATEGORIES: SubscriptionCategory[] = [
  'Software',
  'Design Tools',
  'Video Editing Tools',
  'AI Tools',
  'Hosting',
  'Domain',
  'Cloud Storage',
  'Marketing Tools',
  'SEO Tools',
  'Other Services',
];

export const SubscriptionsPage: React.FC = () => {
  const { db, addSubscription, deleteSubscription } = useAgency();

  const [catFilter, setCatFilter] = useState('All');
  const [scopeFilter, setScopeFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteSubTarget, setDeleteSubTarget] = useState<{ id: string; name: string } | null>(null);

  const [serviceName, setServiceName] = useState('');
  const [category, setCategory] = useState<SubscriptionCategory>('Software');
  const [provider, setProvider] = useState('');
  const [scope, setScope] = useState<'Company' | 'Client'>('Company');
  const [clientId, setClientId] = useState('');
  const [packageName, setPackageName] = useState('');
  const [price, setPrice] = useState(1990);
  const [billingCycle, setBillingCycle] = useState<'Monthly' | 'Annual'>('Monthly');
  const [renewalDate, setRenewalDate] = useState('2026-12-27');
  const [responsibleId, setResponsibleId] = useState(db.employees[0]?.id ?? '');

  const filtered = useMemo(() => {
    return db.subscriptions.filter((s) => {
      if (catFilter !== 'All' && s.category !== catFilter) return false;
      if (scopeFilter !== 'All' && s.scope !== scopeFilter) return false;
      return true;
    });
  }, [db.subscriptions, catFilter, scopeFilter]);

  const monthlyTotal = useMemo(
    () =>
      filtered.reduce((sum, s) => {
        if (s.status === 'Cancelled') return sum;
        return sum + (s.billingCycle === 'Monthly' ? s.price : s.price / 12);
      }, 0),
    [filtered]
  );

  const annualTotal = monthlyTotal * 12;
  const upcomingRenewals = filtered.filter((s) => daysUntil(s.renewalDate) <= 15).length;
  const unusedCount = filtered.filter((s) => s.status === 'Unused').length;

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    filtered.forEach((s) => {
      const m = s.billingCycle === 'Monthly' ? s.price : Math.round(s.price / 12);
      map.set(s.category, (map.get(s.category) ?? 0) + m);
    });
    return Array.from(map.entries()).map(([name, ค่าใช้จ่ายต่อเดือน]) => ({ name, ค่าใช้จ่ายต่อเดือน }));
  }, [filtered]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceName.trim()) return;
    addSubscription({
      serviceName,
      category,
      provider: provider || serviceName,
      serviceUrl: 'https://',
      scope,
      clientId: scope === 'Client' ? clientId || undefined : undefined,
      accountEmail: 'ops@agencyos.co.th',
      responsibleId,
      status: 'Active',
      packageName: packageName || 'Standard',
      price: Number(price) || 0,
      billingCycle,
      startDate: new Date().toISOString().slice(0, 10),
      expirationDate: renewalDate,
      renewalDate,
      autoRenewal: true,
      paymentMethod: 'บัตรบริษัท Visa •• 4821',
      notes: '',
    });
    setModalOpen(false);
    setServiceName('');
    setProvider('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="จัดการแพ็กเกจและค่าบริการรายเดือน"
        description="ติดตามค่าซอฟต์แวร์ เครื่องมือ AI โฮสติ้ง แจ้งเตือนก่อนตัดรอบบิล และตรวจสอบบริการที่ไม่ได้ใช้งาน"
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" /> เพิ่มบริการรายเดือน
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="ค่าใช้จ่ายเฉลี่ยต่อเดือน" value={formatCurrency(Math.round(monthlyTotal))} subtext="คำนวณรวมแพ็กเกจรายเดือน/ปี" icon={<CreditCard className="w-5 h-5" />} highlight />
        <StatCard label="ประมาณการต่อปี" value={formatCurrency(Math.round(annualTotal))} subtext="ค่าใช้จ่ายรวม 12 เดือน" icon={<PieIcon className="w-5 h-5" />} accent="purple" />
        <StatCard label="ใกล้ถึงวันต่ออายุ (15 วัน)" value={upcomingRenewals} icon={<CalendarClock className="w-5 h-5" />} accent="warning" />
        <StatCard label="บริการที่ไม่ได้ใช้งาน" value={unusedCount} subtext="ควรพิจารณายกเลิกเพื่อลดต้นทุน" icon={<AlertTriangle className="w-5 h-5" />} accent="danger" />
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[16px] font-semibold">ค่าใช้จ่ายรายเดือนแยกตามหมวดหมู่</h2>
            <p className="text-[12px] text-[#5E5A72]">แสดงยอดเฉลี่ยต่อเดือน (บาท)</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <Select
              aria-label="กรองตามประเภทบัญชี"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              className="w-full sm:w-36"
            >
              <option value="All">ทุกประเภทบัญชี</option>
              <option value="Company">ของบริษัท</option>
              <option value="Client">ของลูกค้า</option>
            </Select>
            <Select
              aria-label="กรองตามหมวดหมู่บริการ"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full sm:w-44"
            >
              <option value="All">ทุกหมวดหมู่</option>
              {SUB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={expenseByCategory} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1EEF7" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#77738A' }} />
              <YAxis tick={{ fontSize: 11, fill: '#77738A' }} />
              <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #ECE9F3', fontSize: 12 }} />
              <Bar dataKey="ค่าใช้จ่ายต่อเดือน" fill="#402D7F" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Mobile Stacked Card View (< md) (5.2) */}
      <div className="md:hidden space-y-3">
        {filtered.map((s) => {
          const owner = db.employees.find((e) => e.id === s.responsibleId);
          const client = s.clientId ? db.clients.find((c) => c.id === s.clientId) : null;
          return (
            <Card key={s.id} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#28243A] flex items-center gap-1.5 flex-wrap">
                    <span>{s.serviceName}</span>
                    {s.serviceUrl && s.serviceUrl !== 'https://' && (
                      <a
                        href={s.serviceUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`เปิดเว็บไซต์ ${s.serviceName}`}
                        className="text-[#706C84] hover:text-[#402D7F]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </p>
                  <p className="text-[12px] text-[#5E5A72] mt-0.5">{s.packageName} · {s.paymentMethod}</p>
                </div>
                <Badge tone={statusTone(s.status)}>{thLabel(s.status)}</Badge>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="purple">{s.category}</Badge>
                <Badge tone={s.scope === 'Client' ? 'info' : 'neutral'}>
                  {s.scope === 'Client' && client ? client.brandName : thLabel(s.scope)}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 p-2.5 rounded-[10px] bg-[#F8F6FD] text-[12px]">
                <div>
                  <p className="text-[#706C84]">ค่าบริการ</p>
                  <p className="font-semibold text-[#28243A] mt-0.5">
                    {formatCurrency(s.price)}/{s.billingCycle === 'Monthly' ? 'เดือน' : 'ปี'}
                  </p>
                </div>
                <div>
                  <p className="text-[#706C84]">ต่ออายุถัดไป</p>
                  <p className="font-semibold text-[#28243A] mt-0.5">{formatDate(s.renewalDate)}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7] text-[12px] text-[#5E5A72]">
                <span>ผู้ดูแล: {owner?.nickname ?? '—'} · {s.autoRenewal ? 'ต่ออายุอัตโนมัติ' : 'ต่ออายุเอง'}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`ลบบริการ ${s.serviceName}`}
                  onClick={() => setDeleteSubTarget({ id: s.id, name: s.serviceName })}
                >
                  <Trash2 className="w-4 h-4 text-[#B83249]" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Desktop & Tablet Table View (md+) */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[12px] font-semibold text-[#5E5A72]">
                <th className="py-3 px-4">ชื่อบริการ</th>
                <th className="py-3 px-4">หมวดหมู่และเจ้าของบัญชี</th>
                <th className="py-3 px-4">ค่าบริการ</th>
                <th className="py-3 px-4">วันต่ออายุถัดไป</th>
                <th className="py-3 px-4">ผู้รับผิดชอบ</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-right">ลบ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
              {filtered.map((s) => {
                const owner = db.employees.find((e) => e.id === s.responsibleId);
                const client = s.clientId ? db.clients.find((c) => c.id === s.clientId) : null;
                return (
                  <tr key={s.id} className="hover:bg-[#F8F6FD]/60">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#28243A] flex items-center gap-1.5">
                        {s.serviceName}
                        {s.serviceUrl && s.serviceUrl !== 'https://' && (
                          <a
                            href={s.serviceUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`เปิดเว็บไซต์ ${s.serviceName}`}
                            className="text-[#706C84] hover:text-[#402D7F]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </p>
                      <p className="text-[12px] text-[#5E5A72]">{s.packageName} · {s.paymentMethod}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge tone="purple">{s.category}</Badge>
                        <Badge tone={s.scope === 'Client' ? 'info' : 'neutral'}>
                          {s.scope === 'Client' && client ? client.brandName : thLabel(s.scope)}
                        </Badge>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#28243A]">
                      {formatCurrency(s.price)}
                      <span className="text-[11.5px] font-normal text-[#706C84]">/{s.billingCycle === 'Monthly' ? 'เดือน' : 'ปี'}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#5E5A72]">
                      <p className="font-medium text-[#28243A]">{formatDate(s.renewalDate)}</p>
                      <p className="text-[11.5px]">{s.autoRenewal ? 'ต่ออายุอัตโนมัติ' : 'ต่ออายุเอง'}</p>
                    </td>
                    <td className="py-3.5 px-4 text-[#5E5A72]">{owner?.nickname ?? '—'}</td>
                    <td className="py-3.5 px-4"><Badge tone={statusTone(s.status)}>{thLabel(s.status)}</Badge></td>
                    <td className="py-3.5 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`ลบบริการ ${s.serviceName}`}
                        title="ลบบริการรายเดือน"
                        onClick={() => setDeleteSubTarget({ id: s.id, name: s.serviceName })}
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

      <ConfirmDialog
        open={!!deleteSubTarget}
        onClose={() => setDeleteSubTarget(null)}
        onConfirm={() => {
          if (deleteSubTarget) deleteSubscription(deleteSubTarget.id);
        }}
        title="ยืนยันการลบบริการรายเดือน"
        description={
          deleteSubTarget
            ? `ต้องการลบรายการ "${deleteSubTarget.name}" ออกจากระบบติดตามค่าบริการรายเดือนใช่หรือไม่?`
            : ''
        }
        confirmLabel="ลบรายการ"
        variant="danger"
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="เพิ่มบริการรายเดือน (Subscription)">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ชื่อบริการ" required>
              <Input value={serviceName} onChange={(e) => setServiceName(e.target.value)} required placeholder="เช่น Notion Business" />
            </FieldLabel>
            <FieldLabel label="หมวดหมู่">
              <Select value={category} onChange={(e) => setCategory(e.target.value as SubscriptionCategory)}>
                {SUB_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ประเภทบัญชี">
              <Select value={scope} onChange={(e) => setScope(e.target.value as 'Company' | 'Client')}>
                <option value="Company">ของบริษัท</option>
                <option value="Client">ของลูกค้า</option>
              </Select>
            </FieldLabel>
            {scope === 'Client' && (
              <FieldLabel label="ลูกค้า">
                <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                  <option value="">เลือกลูกค้า...</option>
                  {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
                </Select>
              </FieldLabel>
            )}
            <FieldLabel label="ชื่อแพ็กเกจ">
              <Input value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="Pro / Team / Enterprise" />
            </FieldLabel>
            <FieldLabel label="ราคา (บาท)">
              <Input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </FieldLabel>
            <FieldLabel label="รอบการชำระเงิน">
              <Select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as 'Monthly' | 'Annual')}>
                <option value="Monthly">รายเดือน</option>
                <option value="Annual">รายปี</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="วันต่ออายุถัดไป">
              <Input type="date" value={renewalDate} onChange={(e) => setRenewalDate(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ผู้รับผิดชอบ">
              <Select value={responsibleId} onChange={(e) => setResponsibleId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">บันทึกข้อมูล</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
