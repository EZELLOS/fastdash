import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Video,
  MapPin,
  Calendar,
  Sparkles,
  ArrowRightCircle,
  CheckCircle2,
  ExternalLink,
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
  Select,
  Textarea,
} from '@/components/ui';
import { formatDate, generateId } from '@/lib/utils';

export const MeetingsPage: React.FC = () => {
  const { db, addMeeting, updateMeeting, convertActionItemToTask, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedId, setSelectedId] = useState(db.meetings[0]?.id ?? '');
  const [clientFilter, setClientFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);

  const [topic, setTopic] = useState('');
  const [clientId, setClientId] = useState(db.clients[0]?.id ?? '');
  const [dateTime, setDateTime] = useState('2026-12-01T10:00');
  const [location, setLocation] = useState('Google Meet');
  const [meetingLink, setMeetingLink] = useState('https://meet.google.com/');
  const [notes, setNotes] = useState('');

  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionAssignee, setNewActionAssignee] = useState(db.employees[0]?.id ?? '');
  const [newActionDeadline, setNewActionDeadline] = useState('2026-12-05');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filteredMeetings = db.meetings.filter((m) => (clientFilter === 'All' ? true : m.clientId === clientFilter));
  const selected = filteredMeetings.find((m) => m.id === selectedId) ?? filteredMeetings[0] ?? null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    addMeeting({
      topic,
      clientId,
      projectId: db.projects.find((p) => p.clientId === clientId)?.id,
      participantIds: db.employees.slice(0, 3).map((e) => e.id),
      dateTime,
      location,
      meetingLink,
      notes,
      discussionPoints: notes ? notes.split('\n').filter(Boolean) : ['สรุปแผนงานและกำหนดส่งมอบ'],
      clientRequirements: [],
      aiSummary: `สรุปการประชุม "${topic}": ตกลงแผนงาน กรอบเวลา และผู้รับผิดชอบเรียบร้อยแล้ว`,
      actionItems: [],
      attachments: [],
    });
    setCreateOpen(false);
    setTopic('');
    setNotes('');
  };

  const handleAddActionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newActionTitle.trim()) return;
    updateMeeting(selected.id, {
      actionItems: [
        ...selected.actionItems,
        {
          id: generateId('ai'),
          title: newActionTitle,
          assigneeId: newActionAssignee,
          deadline: newActionDeadline,
          done: false,
        },
      ],
    });
    setNewActionTitle('');
    pushToast('เพิ่มรายการงานจากการประชุมแล้ว', 'สามารถคลิกแปลงเป็น Task ได้ทันที');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="การประชุมและสรุปงาน"
        description="นัดหมายประชุมลูกค้า บันทึกสรุปการประชุมด้วย AI และแปลง Action Items เป็นงาน (Task) ได้ในคลิกเดียว"
        actions={
          <>
            <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="w-44">
              <option value="All">ลูกค้าทุกราย</option>
              {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
            </Select>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> นัดหมายประชุม
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-3">
          {filteredMeetings.map((m) => {
            const client = db.clients.find((c) => c.id === m.clientId);
            const active = selected?.id === m.id;
            return (
              <Card
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                className={`p-4 cursor-pointer transition-all space-y-2 ${
                  active ? 'border-[#7957D5] ring-2 ring-[#7957D5]/15 bg-[#F8F6FD]/60' : 'hover:border-[#C7B7F5]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="purple">{client?.brandName}</Badge>
                  <span className="text-[11px] text-[#A5A1B2]">{m.dateTime.replace('T', ' ')}</span>
                </div>
                <h3 className="text-[14.5px] font-bold text-[#28243A] leading-snug">{m.topic}</h3>
                <div className="flex items-center justify-between text-[11.5px] text-[#77738A] pt-1">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {m.location}</span>
                  <span>{m.actionItems.length} รายการงาน</span>
                </div>
              </Card>
            );
          })}
        </div>

        {selected && (
          <Card className="lg:col-span-8 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#F1EEF7]">
              <div>
                <Badge tone="purple">{db.clients.find((c) => c.id === selected.clientId)?.brandName}</Badge>
                <h2 className="text-[20px] font-bold text-[#28243A] mt-1.5">{selected.topic}</h2>
                <div className="flex flex-wrap items-center gap-4 text-[12px] text-[#77738A] mt-1.5">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-[#7957D5]" /> {selected.dateTime.replace('T', ' ')}</span>
                  <span className="flex items-center gap-1"><Video className="w-3.5 h-3.5 text-[#7957D5]" /> {selected.location}</span>
                  {selected.meetingLink && (
                    <a href={selected.meetingLink} target="_blank" rel="noreferrer" className="text-[#7957D5] hover:underline inline-flex items-center gap-1">
                      ลิงก์เข้าประชุม <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex -space-x-2">
                {selected.participantIds.map((pid) => {
                  const emp = db.employees.find((e) => e.id === pid);
                  return emp ? <Avatar key={pid} name={emp.fullName} color={emp.avatarColor} size="sm" /> : null;
                })}
              </div>
            </div>

            <div className="p-4 rounded-[12px] bg-gradient-banner border border-[#E7DFFC] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#6242BD] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> สรุปการประชุมอัตโนมัติ (AI Summary)
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    updateMeeting(selected.id, {
                      aiSummary: `สรุปจากประเด็นหารือ ${selected.discussionPoints.length} ข้อ และงานติดตาม ${selected.actionItems.length} รายการ: ${selected.discussionPoints.join('; ')}`,
                    });
                    pushToast('สร้างสรุปใหม่เรียบร้อยแล้ว', undefined, 'info');
                  }}
                >
                  สรุปใหม่
                </Button>
              </div>
              <p className="text-[13px] text-[#28243A] leading-relaxed">{selected.aiSummary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[12px] bg-[#F8F6FD] space-y-2">
                <h4 className="text-[13px] font-semibold text-[#28243A]">ประเด็นสำคัญที่หารือ</h4>
                <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[#77738A]">
                  {selected.discussionPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                </ul>
              </div>
              <div className="p-4 rounded-[12px] bg-[#F8F6FD] space-y-2">
                <h4 className="text-[13px] font-semibold text-[#28243A]">ความต้องการของลูกค้า</h4>
                <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[#77738A]">
                  {selected.clientRequirements.length > 0 ? (
                    selected.clientRequirements.map((req, i) => <li key={i}>{req}</li>)
                  ) : (
                    <li>ไม่มีรายการเพิ่มเติม</li>
                  )}
                </ul>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#F1EEF7]">
              <h4 className="text-[14px] font-semibold text-[#28243A]">รายการงานที่ต้องทำต่อ (Action Items)</h4>
              <div className="space-y-2">
                {selected.actionItems.map((ai) => {
                  const assignee = db.employees.find((e) => e.id === ai.assigneeId);
                  return (
                    <div key={ai.id} className="p-3 rounded-[11px] border border-[#ECE9F3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#28243A]">{ai.title}</p>
                        <p className="text-[11.5px] text-[#77738A]">
                          ผู้รับผิดชอบ: <strong>{assignee?.fullName}</strong> · กำหนดส่ง {formatDate(ai.deadline)}
                        </p>
                      </div>
                      {ai.convertedTaskId ? (
                        <Badge tone="success">
                          <CheckCircle2 className="w-3 h-3" /> ส่งเข้าบอร์ดงานแล้ว
                        </Badge>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => convertActionItemToTask(selected.id, ai.id)}>
                          <ArrowRightCircle className="w-3.5 h-3.5" /> แปลงเป็น Task
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddActionItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
                <Input
                  value={newActionTitle}
                  onChange={(e) => setNewActionTitle(e.target.value)}
                  placeholder="เพิ่มรายการงานที่ต้องติดตาม..."
                  className="sm:col-span-5"
                />
                <Select value={newActionAssignee} onChange={(e) => setNewActionAssignee(e.target.value)} className="sm:col-span-3">
                  {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.nickname}</option>)}
                </Select>
                <Input type="date" value={newActionDeadline} onChange={(e) => setNewActionDeadline(e.target.value)} className="sm:col-span-2" />
                <Button type="submit" size="sm" className="sm:col-span-2">เพิ่มรายการ</Button>
              </form>
            </div>
          </Card>
        )}
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="นัดหมายการประชุมใหม่">
        <form onSubmit={handleCreate} className="space-y-4">
          <FieldLabel label="หัวข้อการประชุม" required>
            <Input value={topic} onChange={(e) => setTopic(e.target.value)} required placeholder="เช่น สรุปแผนแคมเปญเดือนธันวาคม" />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ลูกค้า">
              <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="วันและเวลา">
              <Input type="datetime-local" value={dateTime} onChange={(e) => setDateTime(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="สถานที่ / ช่องทาง">
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ลิงก์ประชุม">
              <Input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} />
            </FieldLabel>
          </div>
          <FieldLabel label="วาระการประชุม / บันทึก (แยกข้อด้วยการขึ้นบรรทัดใหม่)">
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="หัวข้อที่ 1&#10;หัวข้อที่ 2" />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>ยกเลิก</Button>
            <Button type="submit">บันทึกการนัดหมาย</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
