import React, { useState } from 'react';
import {
  Repeat,
  Zap,
  Plus,
  Play,
  Trash2,
  Pause,
  CheckCircle2,
  AlertCircle,
  History,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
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
  Textarea,
} from '@/components/ui';
import type {
  AutomationActionType,
  AutomationTriggerType,
  DepartmentName,
  RecurrenceFrequency,
  TaskPriority,
} from '@/types/agency';
import { formatDate, thLabel } from '@/lib/utils';

const WEEKDAYS_TH = [
  { idx: 1, label: 'จ' },
  { idx: 2, label: 'อ' },
  { idx: 3, label: 'พ' },
  { idx: 4, label: 'พฤ' },
  { idx: 5, label: 'ศ' },
  { idx: 6, label: 'ส' },
  { idx: 0, label: 'อา' },
];

const FREQ_LABEL_TH: Record<RecurrenceFrequency, string> = {
  Daily: 'ทุกวัน',
  Weekly: 'รายสัปดาห์',
  Monthly: 'รายเดือน',
  Yearly: 'รายปี',
  Custom: 'กำหนดรอบเอง',
};

const TRIGGER_LABELS: Record<AutomationTriggerType, string> = {
  task_overdue: 'เมื่องานเลยกำหนดส่ง',
  task_approved: 'เมื่องานได้รับการอนุมัติ',
  employee_joined: 'เมื่อมีพนักงานใหม่เข้าร่วมทีม',
  recurring_due: 'เมื่อถึงรอบงานประจำ',
  domain_expiring: 'เมื่อโดเมนลูกค้าใกล้หมดอายุ',
  task_assigned: 'เมื่อมีการมอบหมายงานใหม่',
};

const ACTION_LABELS: Record<AutomationActionType, string> = {
  notify_assignee_and_manager: 'แจ้งเตือนผู้รับผิดชอบและหัวหน้างาน',
  create_onboarding_tasks: 'สร้างงาน Onboarding อัตโนมัติ',
  update_task_status: 'อัปเดตสถานะงานต้นทาง',
  generate_recurring_task: 'สร้างงานประจำลงบอร์ดโปรเจกต์',
  notify_responsible: 'แจ้งเตือนผู้ดูแลระบบ/เว็บไซต์',
};

export const AutomationsPage: React.FC = () => {
  const {
    db,
    canAccessClient,
    addRecurringRule,
    updateRecurringRule,
    deleteRecurringRule,
    runDueRecurringRules,
    addAutomationRule,
    toggleAutomationRule,
    deleteAutomationRule,
    runAutomationsNow,
  } = useAgency();

  const [tab, setTab] = useState<'recurring' | 'automation' | 'logs'>('recurring');
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [autoModalOpen, setAutoModalOpen] = useState(false);

  // Recurring form
  const [rTitle, setRTitle] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rProjectId, setRProjectId] = useState(db.projects[0]?.id ?? '');
  const [rAssigneeId, setRAssigneeId] = useState(db.employees[0]?.id ?? '');
  const [rDept, setRDept] = useState<DepartmentName>('SEO & Content');
  const [rPriority, setRPriority] = useState<TaskPriority>('Medium');
  const [rFreq, setRFreq] = useState<RecurrenceFrequency>('Weekly');
  const [rInterval, setRInterval] = useState(7);
  const [rWeekdays, setRWeekdays] = useState<number[]>([1]);
  const [rStartDate, setRStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [rEndDate, setREndDate] = useState('');
  const [rMaxOcc, setRMaxOcc] = useState('');

  // Automation form
  const [aName, setAName] = useState('');
  const [aDesc, setADesc] = useState('');
  const [aTrigger, setATrigger] = useState<AutomationTriggerType>('task_overdue');
  const [aAction, setAAction] = useState<AutomationActionType>('notify_assignee_and_manager');
  const [aThreshold, setAThreshold] = useState(30);

  const visibleRecurring = (db.recurringRules ?? []).filter((r) => canAccessClient(r.clientId));
  const automationRules = db.automationRules ?? [];
  const automationLogs = db.automationLogs ?? [];

  const handleCreateRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim()) return;
    const proj = db.projects.find((p) => p.id === rProjectId);
    addRecurringRule({
      title: rTitle.trim(),
      description: rDesc.trim(),
      projectId: rProjectId,
      clientId: proj?.clientId ?? db.clients[0]?.id ?? '',
      assigneeId: rAssigneeId,
      department: rDept,
      priority: rPriority,
      frequency: rFreq,
      intervalDays: Number(rInterval) || 1,
      weekdays: rFreq === 'Weekly' ? rWeekdays : [],
      startDate: rStartDate,
      endDate: rEndDate || undefined,
      maxOccurrences: rMaxOcc ? Number(rMaxOcc) : undefined,
      nextRunDate: rStartDate,
      isActive: true,
    });
    setRecModalOpen(false);
    setRTitle('');
    setRDesc('');
  };

  const handleCreateAutomation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aName.trim()) return;
    addAutomationRule({
      name: aName.trim(),
      description: aDesc.trim() || `${TRIGGER_LABELS[aTrigger]} → ${ACTION_LABELS[aAction]}`,
      triggerType: aTrigger,
      conditionLabel: aTrigger === 'domain_expiring' ? `วันหมดอายุ <= ${aThreshold} วัน` : TRIGGER_LABELS[aTrigger],
      conditionThresholdDays: aTrigger === 'domain_expiring' ? aThreshold : undefined,
      actionType: aAction,
      actionLabel: ACTION_LABELS[aAction],
      isEnabled: true,
    });
    setAutoModalOpen(false);
    setAName('');
    setADesc('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="งานประจำและระบบอัตโนมัติ (Recurring & Automation)"
        description="ตั้งเวลางานประจำสร้าง Task อัตโนมัติ และสร้างกฎ Trigger → Condition → Action เชื่อมโยงทุกโมดูล"
        actions={
          <>
            <Button variant="secondary" onClick={runDueRecurringRules}>
              <Play className="w-3.5 h-3.5" /> สร้างงานประจำที่ถึงรอบ
            </Button>
            <Button variant="outline" onClick={runAutomationsNow}>
              <Zap className="w-3.5 h-3.5 text-[#402D7F]" /> รัน Automation ตอนนี้
            </Button>
            <Button onClick={() => (tab === 'automation' ? setAutoModalOpen(true) : setRecModalOpen(true))}>
              <Plus className="w-4 h-4" /> {tab === 'automation' ? 'สร้างกฎ Automation' : 'เพิ่มงานประจำ'}
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="กฎงานประจำที่เปิดใช้" value={visibleRecurring.filter((r) => r.isActive).length} subtext={`ทั้งหมด ${visibleRecurring.length} รายการ`} icon={<Repeat className="w-5 h-5" />} highlight />
        <StatCard label="กฎ Automation ที่เปิดใช้" value={automationRules.filter((r) => r.isEnabled).length} subtext={`ทั้งหมด ${automationRules.length} กฎ`} icon={<Zap className="w-5 h-5" />} accent="purple" />
        <StatCard label="จำนวนครั้งที่รันสำเร็จ" value={automationLogs.filter((l) => l.status === 'Success').length} icon={<CheckCircle2 className="w-5 h-5" />} accent="success" />
        <StatCard label="ข้อผิดพลาด / ล้มเหลว" value={automationLogs.filter((l) => l.status === 'Failed').length} icon={<AlertCircle className="w-5 h-5" />} accent="danger" />
      </div>

      <Tabs
        active={tab}
        onChange={(id) => setTab(id as 'recurring' | 'automation' | 'logs')}
        tabs={[
          { id: 'recurring', label: 'งานประจำ (Recurring Tasks)', count: visibleRecurring.length },
          { id: 'automation', label: 'ตัวสร้าง Automation', count: automationRules.length },
          { id: 'logs', label: 'ประวัติการทำงาน (Logs)', count: automationLogs.length },
        ]}
      />

      {tab === 'recurring' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleRecurring.map((rule) => {
            const client = db.clients.find((c) => c.id === rule.clientId);
            const assignee = db.employees.find((e) => e.id === rule.assigneeId);
            return (
              <Card key={rule.id} className="p-5 space-y-3 hover:border-[#C7B7F5]">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge tone="purple">{FREQ_LABEL_TH[rule.frequency]}</Badge>
                      <Badge tone={rule.isActive ? 'success' : 'neutral'}>{rule.isActive ? 'กำลังทำงาน' : 'หยุดชั่วคราว'}</Badge>
                      {client && <span className="text-[11.5px] font-medium text-[#402D7F]">{client.brandName}</span>}
                    </div>
                    <h2 className="text-[15px] font-bold text-[#28243A] mt-1.5">{rule.title}</h2>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => updateRecurringRule(rule.id, { isActive: !rule.isActive })}
                      title={rule.isActive ? 'หยุดชั่วคราว' : 'เปิดใช้งานต่อ'}
                    >
                      {rule.isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-[#39B982]" />}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`ลบงานประจำ ${rule.title}`}
                      title="ลบงานประจำ"
                      onClick={() => deleteRecurringRule(rule.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[#B83249]" />
                    </Button>
                  </div>
                </div>

                {rule.description && <p className="text-[12.5px] text-[#5E5A72]">{rule.description}</p>}

                <div className="grid grid-cols-3 gap-2 p-3 rounded-[11px] bg-[#F8F6FD] text-[11.5px]">
                  <div>
                    <p className="text-[#706C84]">ผู้รับผิดชอบ</p>
                    <p className="font-semibold text-[#28243A] truncate">{assignee?.nickname ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-[#706C84]">รอบถัดไป</p>
                    <p className="font-semibold text-[#312166]">{formatDate(rule.nextRunDate)}</p>
                  </div>
                  <div>
                    <p className="text-[#706C84]">สร้างไปแล้ว</p>
                    <p className="font-semibold text-[#28243A]">
                      {rule.occurrencesGenerated}{rule.maxOccurrences ? ` / ${rule.maxOccurrences}` : ''} ครั้ง
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'automation' && (
        <div className="space-y-3.5">
          {automationRules.map((rule) => (
            <Card key={rule.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone="purple">Trigger: {TRIGGER_LABELS[rule.triggerType]}</Badge>
                  <Badge tone="info">Action: {ACTION_LABELS[rule.actionType]}</Badge>
                </div>
                <h2 className="text-[15px] font-bold text-[#28243A]">{rule.name}</h2>
                <p className="text-[12.5px] text-[#5E5A72]">{rule.description}</p>
                <p className="text-[11.5px] text-[#706C84]">
                  เงื่อนไข: {rule.conditionLabel} · รันแล้ว {rule.runCount} ครั้ง {rule.lastRunAt ? `· ล่าสุด ${rule.lastRunAt}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[12.5px] font-medium">
                  <input
                    type="checkbox"
                    checked={rule.isEnabled}
                    onChange={(e) => toggleAutomationRule(rule.id, e.target.checked)}
                    className="h-4 w-4 accent-[#402D7F]"
                  />
                  <span>{rule.isEnabled ? 'เปิดใช้งาน' : 'ปิดอยู่'}</span>
                </label>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`ลบกฎอัตโนมัติ ${rule.name}`}
                  title="ลบกฎอัตโนมัติ"
                  onClick={() => deleteAutomationRule(rule.id)}
                >
                  <Trash2 className="w-3.5 h-3.5 text-[#B83249]" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'logs' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F8F6FD] border-b border-[#ECE9F3] flex items-center gap-2">
            <History className="w-4 h-4 text-[#402D7F]" />
            <span className="text-[14px] font-semibold">ประวัติการรัน Automation & Recurring Scheduler</span>
          </div>
          <div className="divide-y divide-[#F1EEF7]">
            {automationLogs.map((log) => (
              <div key={log.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone={log.status === 'Success' ? 'success' : log.status === 'Failed' ? 'danger' : 'neutral'}>
                      {log.status}
                    </Badge>
                    <span className="font-semibold text-[#28243A]">{log.ruleName}</span>
                  </div>
                  <p className="text-[12px] text-[#5E5A72] mt-1">{log.summary}</p>
                </div>
                <span className="text-[11.5px] text-[#706C84] shrink-0">{log.executedAt}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modal: Create Recurring Task Rule */}
      <Modal open={recModalOpen} onClose={() => setRecModalOpen(false)} title="สร้างกฎงานประจำ (Recurring Task)" size="lg">
        <form onSubmit={handleCreateRecurring} className="space-y-4">
          <FieldLabel label="ชื่องานประจำ" required>
            <Input value={rTitle} onChange={(e) => setRTitle(e.target.value)} required placeholder="เช่น รายงานสรุปยอดโฆษณาประจำสัปดาห์" />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="โปรเจกต์">
              <Select value={rProjectId} onChange={(e) => setRProjectId(e.target.value)}>
                {db.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ผู้รับผิดชอบ">
              <Select value={rAssigneeId} onChange={(e) => setRAssigneeId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="แผนก">
              <Select value={rDept} onChange={(e) => setRDept(e.target.value as DepartmentName)}>
                <option value="SEO & Content">SEO & คอนเทนต์</option>
                <option value="Graphic Design">กราฟิกดีไซน์</option>
                <option value="Website Development">พัฒนาเว็บไซต์</option>
                <option value="Marketing">การตลาดดิจิทัล</option>
                <option value="Video Production">ผลิตวิดีโอ</option>
                <option value="Account Executive">ดูแลลูกค้า (AE)</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="ความถี่">
              <Select value={rFreq} onChange={(e) => setRFreq(e.target.value as RecurrenceFrequency)}>
                <option value="Daily">ทุกวัน</option>
                <option value="Weekly">รายสัปดาห์</option>
                <option value="Monthly">รายเดือน</option>
                <option value="Yearly">รายปี</option>
                <option value="Custom">กำหนดจำนวนวันเอง</option>
              </Select>
            </FieldLabel>
            {rFreq === 'Custom' && (
              <FieldLabel label="ทุกกี่วัน">
                <Input type="number" min={1} value={rInterval} onChange={(e) => setRInterval(Number(e.target.value))} />
              </FieldLabel>
            )}
            <FieldLabel label="วันที่เริ่มรอบแรก">
              <Input type="date" value={rStartDate} onChange={(e) => setRStartDate(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="วันสิ้นสุด (ไม่บังคับ)">
              <Input type="date" value={rEndDate} onChange={(e) => setREndDate(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="จำนวนรอบสูงสุด (ไม่บังคับ)">
              <Input type="number" min={1} value={rMaxOcc} onChange={(e) => setRMaxOcc(e.target.value)} placeholder="ไม่จำกัด" />
            </FieldLabel>
            <FieldLabel label="ความสำคัญ">
              <Select value={rPriority} onChange={(e) => setRPriority(e.target.value as TaskPriority)}>
                <option value="Low">ต่ำ</option>
                <option value="Medium">ปานกลาง</option>
                <option value="High">สูง</option>
                <option value="Urgent">เร่งด่วน</option>
              </Select>
            </FieldLabel>
          </div>
          {rFreq === 'Weekly' && (
            <FieldLabel label="เลือกวันในสัปดาห์">
              <div className="flex gap-1.5">
                {WEEKDAYS_TH.map((d) => {
                  const sel = rWeekdays.includes(d.idx);
                  return (
                    <button
                      type="button"
                      key={d.idx}
                      onClick={() =>
                        setRWeekdays((prev) =>
                          prev.includes(d.idx) ? prev.filter((x) => x !== d.idx) : [...prev, d.idx]
                        )
                      }
                      className={`h-8 w-8 rounded-full text-[12px] font-semibold border cursor-pointer ${
                        sel ? 'bg-[#402D7F] text-white border-[#402D7F]' : 'bg-[#F8F6FD] text-[#5E5A72] border-[#ECE9F3]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </FieldLabel>
          )}
          <FieldLabel label="รายละเอียดงาน">
            <Textarea rows={2} value={rDesc} onChange={(e) => setRDesc(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setRecModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">บันทึกงานประจำ</Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Create Automation Rule */}
      <Modal open={autoModalOpen} onClose={() => setAutoModalOpen(false)} title="สร้างกฎ Automation ใหม่">
        <form onSubmit={handleCreateAutomation} className="space-y-4">
          <FieldLabel label="ชื่อกฎ Automation" required>
            <Input value={aName} onChange={(e) => setAName(e.target.value)} required placeholder="เช่น แจ้งเตือนโดเมนหมดอายุล่วงหน้า 15 วัน" />
          </FieldLabel>
          <FieldLabel label="เหตุการณ์กระตุ้น (Trigger)">
            <Select value={aTrigger} onChange={(e) => setATrigger(e.target.value as AutomationTriggerType)}>
              {(Object.keys(TRIGGER_LABELS) as AutomationTriggerType[]).map((k) => (
                <option key={k} value={k}>{TRIGGER_LABELS[k]}</option>
              ))}
            </Select>
          </FieldLabel>
          {aTrigger === 'domain_expiring' && (
            <FieldLabel label="แจ้งเตือนล่วงหน้า (วัน)">
              <Input type="number" min={1} max={180} value={aThreshold} onChange={(e) => setAThreshold(Number(e.target.value))} />
            </FieldLabel>
          )}
          <FieldLabel label="การทำงานอัตโนมัติ (Action)">
            <Select value={aAction} onChange={(e) => setAAction(e.target.value as AutomationActionType)}>
              {(Object.keys(ACTION_LABELS) as AutomationActionType[]).map((k) => (
                <option key={k} value={k}>{ACTION_LABELS[k]}</option>
              ))}
            </Select>
          </FieldLabel>
          <FieldLabel label="คำอธิบายเพิ่มเติม">
            <Textarea rows={2} value={aDesc} onChange={(e) => setADesc(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setAutoModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">สร้างกฎ</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
