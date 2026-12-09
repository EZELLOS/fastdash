import React, { useMemo, useState } from 'react';
import { AlarmClock, Check, Clock, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import { Badge, Button, Input, Modal } from '@/components/ui';
import { cn } from '@/lib/utils';

function toLocalDateTimeInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function getPresetDateTime(kind: '1h' | 'today17' | 'tomorrow9' | 'nextweek'): string {
  const now = new Date();
  if (kind === '1h') {
    return toLocalDateTimeInput(new Date(now.getTime() + 60 * 60 * 1000));
  }
  if (kind === 'today17') {
    const d = new Date(now);
    d.setHours(17, 0, 0, 0);
    if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
    return toLocalDateTimeInput(d);
  }
  if (kind === 'tomorrow9') {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return toLocalDateTimeInput(d);
  }
  const d = new Date(now);
  d.setDate(d.getDate() + 7);
  d.setHours(9, 0, 0, 0);
  return toLocalDateTimeInput(d);
}

interface QuickReminderModalProps {
  open: boolean;
  onClose: () => void;
}

export const QuickReminderModal: React.FC<QuickReminderModalProps> = ({ open, onClose }) => {
  const { db, addReminder, toggleReminderDone, snoozeReminder, deleteReminder } = useAgency();
  const [title, setTitle] = useState('');
  const [remindAt, setRemindAt] = useState<string>(() => getPresetDateTime('1h'));
  const [showCompleted, setShowCompleted] = useState(false);

  const reminders = db.reminders ?? [];
  const activeReminders = useMemo(
    () =>
      reminders
        .filter((r) => !r.done)
        .sort((a, b) => new Date(a.remindAt).getTime() - new Date(b.remindAt).getTime()),
    [reminders]
  );
  const completedReminders = useMemo(
    () => reminders.filter((r) => r.done).slice(0, 10),
    [reminders]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !remindAt) return;
    addReminder(title.trim(), remindAt);
    setTitle('');
    setRemindAt(getPresetDateTime('1h'));
  };

  const nowMs = Date.now();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="ตั้งเตือนฉันด่วน (Quick Reminder)"
      subtitle="กันลืมงานสำคัญ — ซิงก์ Supabase อัตโนมัติ พร้อมปุ่มเลื่อนเตือน (Snooze)"
      size="lg"
    >
      <div className="space-y-5">
        {/* Fast Add Form */}
        <form onSubmit={handleSubmit} className="p-4 rounded-[14px] bg-[#FAF8FE] border border-[#E7DFFC] space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
              placeholder="พิมพ์สิ่งที่ต้องจำ เช่น พรุ่งนี้ตามลูกค้าเรื่องต่อ Host..."
              className="bg-white flex-1"
            />
            <Button type="submit" className="shrink-0">
              <Plus className="w-4 h-4" /> ตั้งเตือน
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11.5px] font-semibold text-[#5E5A72]">เวลาด่วน:</span>
              {(
                [
                  { id: '1h', label: '+1 ชม.' },
                  { id: 'today17', label: 'วันนี้ 17:00' },
                  { id: 'tomorrow9', label: 'พรุ่งนี้ 09:00' },
                  { id: 'nextweek', label: 'สัปดาห์หน้า' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setRemindAt(getPresetDateTime(p.id))}
                  className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold bg-white border border-[#E4DFF2] text-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Input
              type="datetime-local"
              value={remindAt}
              onChange={(e) => setRemindAt(e.target.value)}
              className="w-auto h-8 text-[12px] bg-white"
            />
          </div>
        </form>

        {/* Active Reminders */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-[13px] font-bold text-[#28243A] flex items-center gap-1.5">
              <AlarmClock className="w-4 h-4 text-[#402D7F]" /> รายการที่ตั้งเตือนไว้ ({activeReminders.length})
            </h4>
            {completedReminders.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCompleted((v) => !v)}
                className="text-[11.5px] font-semibold text-[#402D7F] hover:underline cursor-pointer"
              >
                {showCompleted ? 'ซ่อนรายการที่เสร็จแล้ว' : `ดูที่เสร็จแล้ว (${completedReminders.length})`}
              </button>
            )}
          </div>

          {activeReminders.length === 0 ? (
            <div className="p-6 rounded-[12px] bg-[#FAF8FE] border border-dashed border-[#DCD4F0] text-center text-[12.5px] text-[#706C84]">
              ยังไม่มีรายการเตือนความจำค้างอยู่ — นึกอะไรออกพิมพ์เพิ่มด้านบนได้เลยครับ!
            </div>
          ) : (
            <div className="space-y-2 max-h-[38vh] overflow-y-auto pr-1">
              {activeReminders.map((rem) => {
                const isDue = new Date(rem.remindAt).getTime() <= nowMs;
                return (
                  <div
                    key={rem.id}
                    className={cn(
                      'p-3 rounded-[12px] border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors',
                      isDue ? 'bg-[#FFF5F7] border-[#F5C6D0]' : 'bg-white border-[#ECE9F3]'
                    )}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleReminderDone(rem.id)}
                        title="ติ๊กเสร็จแล้ว"
                        className="mt-0.5 w-5 h-5 rounded-full border-2 border-[#402D7F]/45 hover:border-[#39B982] hover:bg-[#39B982]/10 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Check className="w-3 h-3 text-transparent hover:text-[#39B982]" />
                      </button>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#28243A] leading-snug">{rem.title}</p>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#5E5A72]">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{rem.remindAt.replace('T', ' ')}</span>
                          {isDue && <Badge tone="danger">ถึงเวลาแล้ว!</Badge>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => snoozeReminder(rem.id, getPresetDateTime('1h'), 'อีก 1 ชม.')}
                        className="px-2 py-1 rounded-lg bg-[#FAF8FE] border border-[#E4DFF2] text-[11px] font-semibold text-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer"
                        title="เลื่อนเตือนอีก 1 ชั่วโมง"
                      >
                        Snooze +1ชม.
                      </button>
                      <button
                        type="button"
                        onClick={() => snoozeReminder(rem.id, getPresetDateTime('tomorrow9'), 'พรุ่งนี้ 09:00')}
                        className="px-2 py-1 rounded-lg bg-[#FAF8FE] border border-[#E4DFF2] text-[11px] font-semibold text-[#402D7F] hover:bg-[#F2EDFC] cursor-pointer"
                        title="เลื่อนเตือนพรุ่งนี้เช้า 09:00"
                      >
                        พรุ่งนี้ 9 โมง
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReminder(rem.id)}
                        className="p-1.5 rounded-lg text-[#8B86A0] hover:text-[#C94B5F] hover:bg-[#FFF5F7] cursor-pointer"
                        title="ลบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {showCompleted && completedReminders.length > 0 && (
            <div className="pt-2 space-y-1.5">
              <p className="text-[11.5px] font-semibold text-[#706C84]">รายการที่ทำเสร็จแล้ว</p>
              {completedReminders.map((rem) => (
                <div
                  key={rem.id}
                  className="px-3 py-2 rounded-[10px] bg-[#FAF8FE] border border-[#F1EEF7] flex items-center justify-between gap-2 text-[12px] text-[#706C84]"
                >
                  <span className="inline-flex items-center gap-2 line-through truncate">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#39B982] shrink-0" />
                    {rem.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteReminder(rem.id)}
                    className="p-1 hover:text-[#C94B5F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
