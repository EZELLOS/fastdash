import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Pin,
  Copy,
  ArrowRightCircle,
  CheckCircle2,
  Save,
  NotebookPen,
  Trash2,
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
  Textarea,
} from '@/components/ui';
import { formatDate, generateId } from '@/lib/utils';

type NoteTag = 'โทรคุยลูกค้า' | 'วางแพลน' | 'บรีฟงาน' | 'ไอเดีย';

const NOTE_TAGS: NoteTag[] = ['โทรคุยลูกค้า', 'วางแพลน', 'บรีฟงาน', 'ไอเดีย'];
const NOTE_META_KEY = 'fastdash_note_meta_v1';

interface NoteMeta {
  tag?: NoteTag;
  pinned?: boolean;
}

function loadNoteMeta(): Record<string, NoteMeta> {
  try {
    const raw = localStorage.getItem(NOTE_META_KEY);
    return raw ? (JSON.parse(raw) as Record<string, NoteMeta>) : {};
  } catch {
    return {};
  }
}

function saveNoteMeta(meta: Record<string, NoteMeta>) {
  try {
    localStorage.setItem(NOTE_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export const MeetingsPage: React.FC = () => {
  const { db, currentUser, canAccessClient, addMeeting, updateMeeting, convertActionItemToTask, pushToast } =
    useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedId, setSelectedId] = useState(db.meetings[0]?.id ?? '');
  const [clientFilter, setClientFilter] = useState('All');
  const [tagFilter, setTagFilter] = useState<'All' | NoteTag>('All');
  const [search, setSearch] = useState('');
  const [metaMap, setMetaMap] = useState<Record<string, NoteMeta>>(() => loadNoteMeta());

  // Create Note Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newClientId, setNewClientId] = useState(db.clients[0]?.id ?? '');
  const [newTag, setNewTag] = useState<NoteTag>('โทรคุยลูกค้า');
  const [newNotes, setNewNotes] = useState('');

  // Live Editor State for selected note
  const [editTopic, setEditTopic] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [newActionTitle, setNewActionTitle] = useState('');
  const [newActionAssignee, setNewActionAssignee] = useState(db.employees[0]?.id ?? '');
  const [newActionDeadline, setNewActionDeadline] = useState(() =>
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const accessibleClients = useMemo(
    () => db.clients.filter((c) => canAccessClient(c.id)),
    [db.clients, canAccessClient]
  );

  const getTag = (id: string, fallbackLocation?: string): NoteTag => {
    const saved = metaMap[id]?.tag;
    if (saved) return saved;
    if (NOTE_TAGS.includes(fallbackLocation as NoteTag)) return fallbackLocation as NoteTag;
    return 'วางแพลน';
  };

  const isPinned = (id: string) => Boolean(metaMap[id]?.pinned);

  const updateMeta = (id: string, patch: Partial<NoteMeta>) => {
    setMetaMap((prev) => {
      const next = { ...prev, [id]: { ...prev[id], ...patch } };
      saveNoteMeta(next);
      return next;
    });
  };

  const filteredNotes = useMemo(() => {
    return db.meetings
      .filter((m) => {
        if (m.clientId && m.clientId !== 'internal' && !canAccessClient(m.clientId)) return false;
        if (clientFilter !== 'All' && m.clientId !== clientFilter) return false;
        const tag = getTag(m.id, m.location);
        if (tagFilter !== 'All' && tag !== tagFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (
            !m.topic.toLowerCase().includes(q) &&
            !m.notes.toLowerCase().includes(q) &&
            !m.discussionPoints.join(' ').toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const pinDiff = Number(isPinned(b.id)) - Number(isPinned(a.id));
        if (pinDiff !== 0) return pinDiff;
        return b.dateTime.localeCompare(a.dateTime);
      });
  }, [db.meetings, clientFilter, tagFilter, search, metaMap, canAccessClient]);

  const selected = filteredNotes.find((m) => m.id === selectedId) ?? filteredNotes[0] ?? null;

  useEffect(() => {
    if (selected) {
      setEditTopic(selected.topic);
      setEditNotes(
        selected.notes ||
          (selected.discussionPoints.length > 0
            ? selected.discussionPoints.map((pt) => `- ${pt}`).join('\n')
            : '')
      );
    }
  }, [selected?.id]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim()) return;
    const nowStr = new Date().toISOString().slice(0, 16);
    addMeeting({
      topic: newTopic.trim(),
      clientId: newClientId,
      projectId: db.projects.find((p) => p.clientId === newClientId)?.id,
      participantIds: [currentUser.id],
      dateTime: nowStr,
      location: newTag,
      meetingLink: '',
      notes: newNotes.trim(),
      discussionPoints: newNotes
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      clientRequirements: [],
      aiSummary: '',
      actionItems: [],
      attachments: [],
    });
    setCreateOpen(false);
    setNewTopic('');
    setNewNotes('');
    pushToast('สร้างโน้ตใหม่แล้ว', newTopic.trim());
  };

  const handleSaveSelected = () => {
    if (!selected || !editTopic.trim()) return;
    updateMeeting(selected.id, {
      topic: editTopic.trim(),
      notes: editNotes,
      discussionPoints: editNotes
        .split('\n')
        .map((s) => s.replace(/^[-•]\s*/, '').trim())
        .filter(Boolean),
    });
    pushToast('บันทึกโน้ตแล้ว', editTopic.trim());
  };

  const handleCopyForLine = async () => {
    if (!selected) return;
    const clientName =
      selected.clientId === 'internal'
        ? 'ภายในทีม'
        : db.clients.find((c) => c.id === selected.clientId)?.brandName ?? '';
    const datePart = selected.dateTime.slice(0, 10);
    const lines: string[] = [
      `📝 สรุปคุยงาน: ${editTopic || selected.topic}`,
      clientName ? `🏷️ แบรนด์: ${clientName} (${formatDate(datePart)})` : `📅 วันที่: ${formatDate(datePart)}`,
      '',
    ];
    if (editNotes.trim()) {
      lines.push('📌 รายละเอียดที่คุย:');
      lines.push(editNotes.trim());
      lines.push('');
    }
    if (selected.actionItems.length > 0) {
      lines.push('✅ สิ่งที่ต้องทำต่อ:');
      selected.actionItems.forEach((item, idx) => {
        const emp = db.employees.find((e) => e.id === item.assigneeId);
        lines.push(
          `${idx + 1}. ${item.title}${emp ? ` (${emp.nickname})` : ''}${
            item.deadline ? ` — ส่ง ${formatDate(item.deadline)}` : ''
          }`
        );
      });
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n').trim());
      pushToast('คัดลอกสรุปสำหรับส่ง LINE แล้ว', 'นำไปวางในแชทลูกค้าหรือกลุ่มทีมได้เลย');
    } catch {
      pushToast('คัดลอกไม่สำเร็จ', undefined, 'warning');
    }
  };

  const handleAddActionItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newActionTitle.trim()) return;
    updateMeeting(selected.id, {
      actionItems: [
        ...selected.actionItems,
        {
          id: generateId('ai'),
          title: newActionTitle.trim(),
          assigneeId: newActionAssignee,
          deadline: newActionDeadline,
          done: false,
        },
      ],
    });
    setNewActionTitle('');
    pushToast('เพิ่มรายการสิ่งที่ต้องทำแล้ว');
  };

  const handleToggleActionDone = (actionId: string) => {
    if (!selected) return;
    updateMeeting(selected.id, {
      actionItems: selected.actionItems.map((a) =>
        a.id === actionId ? { ...a, done: !a.done } : a
      ),
    });
  };

  const handleDeleteAction = (actionId: string) => {
    if (!selected) return;
    updateMeeting(selected.id, {
      actionItems: selected.actionItems.filter((a) => a.id !== actionId),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="โน้ตและสรุปคุยงาน"
        description="สมุดจดโน้ตตอนโทรคุยลูกค้า วางแพลนงาน แตกเป็น To-Do และคัดลอกสรุปส่ง LINE ได้ในคลิกเดียว"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> จดโน้ตใหม่
          </Button>
        }
      />

      {/* Search & Filters */}
      <Card className="p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTagFilter('All')}
            className={`px-3 py-1 rounded-full text-[12px] font-medium border cursor-pointer transition-colors ${
              tagFilter === 'All'
                ? 'bg-[#402D7F] text-white border-[#402D7F]'
                : 'bg-[#F8F6FD] text-[#5E5A72] border-[#ECE9F3]'
            }`}
          >
            ทั้งหมด
          </button>
          {NOTE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTagFilter(tag)}
              className={`px-3 py-1 rounded-full text-[12px] font-medium border cursor-pointer transition-colors ${
                tagFilter === tag
                  ? 'bg-[#402D7F] text-white border-[#402D7F]'
                  : 'bg-white text-[#28243A] border-[#ECE9F3] hover:border-[#C7B7F5]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-2.5" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาโน้ต..."
              className="pl-8"
            />
          </div>
          <Select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="All">ทุกแบรนด์และออฟฟิศ</option>
            <option value="internal">โน้ตภายในออฟฟิศ</option>
            {accessibleClients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.brandName}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Main 2-Column Notes Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[74vh] overflow-y-auto pr-0.5">
          {filteredNotes.map((m) => {
            const client = db.clients.find((c) => c.id === m.clientId);
            const active = selected?.id === m.id;
            const pinned = isPinned(m.id);
            const tag = getTag(m.id, m.location);
            return (
              <Card
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                className={`p-3.5 cursor-pointer transition-all space-y-1.5 ${
                  active
                    ? 'border-[#402D7F] ring-2 ring-[#402D7F]/15 bg-[#F8F6FD]/80'
                    : 'hover:border-[#C7B7F5]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {pinned && <Pin className="w-3 h-3 text-[#402D7F] fill-[#402D7F] shrink-0" />}
                    <Badge tone="purple" className="text-[11px]">
                      {client ? client.brandName : 'ภายในออฟฟิศ'}
                    </Badge>
                    <Badge tone="neutral" className="text-[11px]">
                      {tag}
                    </Badge>
                  </div>
                  <span className="text-[10.5px] text-[#706C84] shrink-0">
                    {formatDate(m.dateTime.slice(0, 10))}
                  </span>
                </div>
                <h2 className="text-[14px] font-bold text-[#28243A] leading-snug line-clamp-1">
                  {m.topic}
                </h2>
                <p className="text-[12px] text-[#5E5A72] line-clamp-2 leading-relaxed">
                  {m.notes || m.discussionPoints.join(' · ') || 'คลิกเพื่อพิมพ์โน้ต...'}
                </p>
              </Card>
            );
          })}

          {filteredNotes.length === 0 && (
            <Card className="p-8 text-center space-y-2">
              <NotebookPen className="w-7 h-7 text-[#C7B7F5] mx-auto" />
              <p className="text-[13px] font-semibold text-[#28243A]">ยังไม่มีโน้ตในหมวดนี้</p>
              <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
                <Plus className="w-3.5 h-3.5" /> จดโน้ตใหม่
              </Button>
            </Card>
          )}
        </div>

        {/* Right Live Editable Note Pad */}
        {selected && (
          <Card className="lg:col-span-8 p-5 sm:p-6 space-y-5">
            {/* Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#F1EEF7]">
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={selected.clientId || 'internal'}
                  onChange={(e) => updateMeeting(selected.id, { clientId: e.target.value })}
                  className="w-40 bg-[#F8F6FD]"
                >
                  <option value="internal">ภายในออฟฟิศ</option>
                  {accessibleClients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.brandName}
                    </option>
                  ))}
                </Select>
                <Select
                  value={getTag(selected.id, selected.location)}
                  onChange={(e) => {
                    const nextTag = e.target.value as NoteTag;
                    updateMeta(selected.id, { tag: nextTag });
                    updateMeeting(selected.id, { location: nextTag });
                  }}
                  className="w-36 bg-[#F8F6FD]"
                >
                  {NOTE_TAGS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  size="sm"
                  variant={isPinned(selected.id) ? 'secondary' : 'outline'}
                  onClick={() => updateMeta(selected.id, { pinned: !isPinned(selected.id) })}
                  title="ปักหมุดไว้ด้านบน"
                >
                  <Pin className="w-3.5 h-3.5" /> {isPinned(selected.id) ? 'ปักหมุดแล้ว' : 'ปักหมุด'}
                </Button>
                <Button size="sm" variant="outline" onClick={handleCopyForLine}>
                  <Copy className="w-3.5 h-3.5" /> คัดลอกส่ง LINE
                </Button>
                <Button size="sm" onClick={handleSaveSelected}>
                  <Save className="w-3.5 h-3.5" /> บันทึกโน้ต
                </Button>
              </div>
            </div>

            {/* Editable Title + Big Freeform Note Box */}
            <div className="space-y-3">
              <input
                type="text"
                value={editTopic}
                onChange={(e) => setEditTopic(e.target.value)}
                onBlur={handleSaveSelected}
                placeholder="หัวข้อโน้ต / เรื่องที่คุย..."
                className="w-full text-[20px] font-bold text-[#28243A] bg-transparent border-none rounded-md px-1 -mx-1 focus:outline-none focus:ring-2 focus:ring-[#402D7F]/25 placeholder:text-[#706C84]"
              />
              <Textarea
                rows={9}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                onBlur={handleSaveSelected}
                placeholder="พิมพ์จดรายละเอียดตอนคุยกับลูกค้า ไอเดีย หรือแพลนงานที่นี่ได้เลย (บันทึกอัตโนมัติเมื่อพิมพ์เสร็จ)..."
                className="bg-[#FAF9FE] border-[#ECE9F3] text-[13.5px] leading-relaxed"
              />
            </div>

            {/* Quick To-Do / Action Items */}
            <div className="pt-4 border-t border-[#F1EEF7] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#28243A]">
                  สิ่งที่ต้องทำต่อ (To-Do · {selected.actionItems.length})
                </h3>
                <span className="text-[11.5px] text-[#5E5A72]">กดแปลงเป็นงานเพื่อส่งเข้าบอร์ดโปรเจกต์ได้ทันที</span>
              </div>

              <div className="space-y-2">
                {selected.actionItems.map((item) => {
                  const emp = db.employees.find((e) => e.id === item.assigneeId);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-[10px] bg-[#F8F6FD] border border-[#ECE9F3]"
                    >
                      <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.done}
                          onChange={() => handleToggleActionDone(item.id)}
                          className="w-4 h-4 rounded accent-[#402D7F] cursor-pointer"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-[13px] font-medium truncate ${
                              item.done ? 'line-through text-[#706C84]' : 'text-[#28243A]'
                            }`}
                          >
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#5E5A72]">
                            {emp?.nickname ?? 'ทีม'} · กำหนดส่ง {formatDate(item.deadline)}
                          </p>
                        </div>
                      </label>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.convertedTaskId ? (
                          <Badge tone="success">
                            <CheckCircle2 className="w-3 h-3" /> ส่งเข้างานแล้ว
                          </Badge>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => convertActionItemToTask(selected.id, item.id)}
                          >
                            <ArrowRightCircle className="w-3.5 h-3.5" /> แปลงเป็นงาน
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAction(item.id)}
                          className="p-1.5 rounded-lg text-[#706C84] hover:text-[#E87586] cursor-pointer"
                          title="ลบรายการ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddActionItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
                <Input
                  value={newActionTitle}
                  onChange={(e) => setNewActionTitle(e.target.value)}
                  placeholder="เพิ่มสิ่งที่ต้องทำต่อ..."
                  className="sm:col-span-5"
                />
                <Select
                  value={newActionAssignee}
                  onChange={(e) => setNewActionAssignee(e.target.value)}
                  className="sm:col-span-3"
                >
                  {db.employees
                    .filter((e) => e.isActive)
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.nickname} ({e.position})
                      </option>
                    ))}
                </Select>
                <Input
                  type="date"
                  value={newActionDeadline}
                  onChange={(e) => setNewActionDeadline(e.target.value)}
                  className="sm:col-span-2"
                />
                <Button type="submit" size="sm" variant="secondary" className="sm:col-span-2">
                  <Plus className="w-3.5 h-3.5" /> เพิ่ม
                </Button>
              </form>
            </div>
          </Card>
        )}
      </div>

      {/* Quick Create Note Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="จดโน้ตคุยงานใหม่"
        subtitle="บันทึกสั้นๆ ตอนโทรคุย วางแพลน หรือบรีฟงาน"
        size="md"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <FieldLabel label="หัวข้อโน้ต" required>
            <Input
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              required
              autoFocus
              placeholder="เช่น คุยแพลนโปรโมชันเดือนหน้า..."
            />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FieldLabel label="แบรนด์ลูกค้า / ออฟฟิศ">
              <Select value={newClientId} onChange={(e) => setNewClientId(e.target.value)}>
                <option value="internal">โน้ตภายในออฟฟิศ</option>
                {accessibleClients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.brandName}
                  </option>
                ))}
              </Select>
            </FieldLabel>
            <FieldLabel label="ประเภทโน้ต">
              <Select value={newTag} onChange={(e) => setNewTag(e.target.value as NoteTag)}>
                {NOTE_TAGS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </FieldLabel>
          </div>
          <FieldLabel label="รายละเอียดที่คุย">
            <Textarea
              rows={5}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="จดประเด็นสำคัญ บรีฟ หรือสิ่งที่ตกลงกันไว้..."
            />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              ยกเลิก
            </Button>
            <Button type="submit">สร้างโน้ต</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
