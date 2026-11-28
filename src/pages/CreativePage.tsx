import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Layers,
  MessageSquare,
  Download,
  History,
  CheckCircle2,
  GitCompare,
  Sparkles,
  X,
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
  Tabs,
  Textarea,
  statusTone,
} from '@/components/ui';
import type { Artwork, ArtworkStatus } from '@/types/agency';
import { formatDate, generateId, thLabel } from '@/lib/utils';

const ARTWORK_STATUSES: ArtworkStatus[] = [
  'New',
  'Briefing',
  'In Progress',
  'Internal Review',
  'Client Review',
  'Revision',
  'Approved',
  'Completed',
];

export const CreativePage: React.FC = () => {
  const { db, currentUser, canAccessClient, addArtwork, updateArtwork, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState('board');
  const [clientFilter, setClientFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedArtworkId, setSelectedArtworkId] = useState<string | null>(null);

  // Trello Drag & Drop + Quick Add for Creative Board
  const [draggingArtId, setDraggingArtId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ArtworkStatus | null>(null);
  const [addingStage, setAddingStage] = useState<ArtworkStatus | null>(null);
  const [quickArtTitle, setQuickArtTitle] = useState('');

  const [name, setName] = useState('');
  const [clientId, setClientId] = useState(db.clients[0]?.id ?? '');
  const [artworkType, setArtworkType] = useState('Social Media Banner');
  const [dimensions, setDimensions] = useState('1080 × 1350 px (4:5)');
  const [designerId, setDesignerId] = useState(db.employees.find((e) => e.department === 'Graphic Design')?.id ?? db.employees[0]?.id ?? '');
  const [deadline, setDeadline] = useState('2026-12-08');
  const [revisionQuota, setRevisionQuota] = useState(3);
  const [description, setDescription] = useState('');

  const [revNote, setRevNote] = useState('');
  const [fbComment, setFbComment] = useState('');
  const [fbPoint, setFbPoint] = useState('');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filteredArtworks = useMemo(() => {
    return db.artworks.filter((a) => {
      if (!canAccessClient(a.clientId)) return false;
      if (clientFilter !== 'All' && a.clientId !== clientFilter) return false;
      if (search && !a.name.toLowerCase().includes(search.toLowerCase()) && !a.artworkType.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [db.artworks, clientFilter, search]);

  const selectedArtwork = db.artworks.find((a) => a.id === selectedArtworkId) ?? null;

  const handleCreateArtwork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clientId) return;
    const client = db.clients.find((c) => c.id === clientId);
    addArtwork({
      name,
      clientId,
      projectId: db.projects.find((p) => p.clientId === clientId)?.id,
      artworkType,
      description,
      dimensions,
      designerId,
      startDate: new Date().toISOString().slice(0, 10),
      deadline,
      status: 'Briefing',
      revisionQuota: Number(revisionQuota) || 3,
      usedRevisions: 0,
      previewGradient: `linear-gradient(135deg, ${client?.logoColor ?? '#7957D5'} 0%, #C7B7F5 100%)`,
      referenceFiles: [],
      sourceFiles: [],
      finalFiles: [],
      revisions: [],
      feedbacks: [],
    });
    setCreateOpen(false);
    setName('');
    setDescription('');
  };

  const handleLogRevision = (art: Artwork) => {
    if (!revNote.trim()) return;
    const nextNum = art.usedRevisions + 1;
    updateArtwork(art.id, {
      usedRevisions: nextNum,
      status: 'Internal Review',
      revisions: [
        ...art.revisions,
        {
          id: generateId('rev'),
          version: `v${nextNum + 1}.0`,
          date: new Date().toISOString().slice(0, 10),
          notes: revNote,
          designerName: currentUser.fullName,
        },
      ],
    });
    setRevNote('');
    pushToast('บันทึกการแก้ไขงานแล้ว', `เวอร์ชัน v${nextNum + 1}.0`);
  };

  const handleAddFeedback = (art: Artwork) => {
    if (!fbComment.trim()) return;
    updateArtwork(art.id, {
      status: 'Revision',
      feedbacks: [
        {
          id: generateId('fb'),
          author: currentUser.fullName,
          comment: fbComment,
          revisionPoints: fbPoint ? fbPoint.split(',').map((s) => s.trim()).filter(Boolean) : [],
          status: 'Open',
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
        ...art.feedbacks,
      ],
    });
    setFbComment('');
    setFbPoint('');
    pushToast('เพิ่มความคิดเห็นแล้ว', 'ย้ายสถานะงานเป็น "แก้ไขงาน"', 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="จัดการงานกราฟิกและครีเอทีฟ"
        description="ติดตามบรีฟงานออกแบบ โควตาการแก้ไขงาน ความคิดเห็นลูกค้า และการเปรียบเทียบเวอร์ชัน"
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="w-4 h-4" /> สร้างบรีฟงานกราฟิก
          </Button>
        }
      />

      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            active={view}
            onChange={setView}
            tabs={[
              { id: 'gallery', label: 'แกลเลอรีงานกราฟิก', count: filteredArtworks.length },
              { id: 'board', label: 'บอร์ดขั้นตอนงาน' },
              { id: 'revisions', label: 'ติดตามโควตาแก้ไข' },
            ]}
          />
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-[#A5A1B2] absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหางานกราฟิก..." className="pl-8" />
          </div>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pt-1">
          <button
            onClick={() => setClientFilter('All')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors ${
              clientFilter === 'All' ? 'bg-[#7957D5] text-white border-[#7957D5]' : 'bg-[#F8F6FD] text-[#77738A] border-[#ECE9F3]'
            }`}
          >
            ลูกค้าทั้งหมด ({db.artworks.length})
          </button>
          {db.clients.map((c) => {
            const count = db.artworks.filter((a) => a.clientId === c.id).length;
            return (
              <button
                key={c.id}
                onClick={() => setClientFilter(c.id)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                  clientFilter === c.id
                    ? 'bg-[#7957D5] text-white border-[#7957D5]'
                    : 'bg-white text-[#28243A] border-[#ECE9F3] hover:border-[#C7B7F5]'
                }`}
              >
                {c.brandName} ({count})
              </button>
            );
          })}
        </div>
      </Card>

      {view === 'gallery' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredArtworks.map((art) => {
            const client = db.clients.find((c) => c.id === art.clientId);
            const designer = db.employees.find((e) => e.id === art.designerId);
            const revPct = Math.min(100, Math.round((art.usedRevisions / Math.max(1, art.revisionQuota)) * 100));
            return (
              <Card
                key={art.id}
                onClick={() => setSelectedArtworkId(art.id)}
                className="overflow-hidden hover:border-[#C7B7F5] hover:shadow-soft-md transition-all cursor-pointer flex flex-col"
              >
                <div
                  style={{ background: art.previewGradient }}
                  className="h-40 p-4 flex flex-col justify-between text-white relative"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-medium">
                      {client?.brandName}
                    </span>
                    <Badge tone={statusTone(art.status)} className="bg-white/95 border-none">
                      {thLabel(art.status)}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-[11px] text-white/80">{art.artworkType}</p>
                    <h3 className="text-[16px] font-bold leading-snug line-clamp-2">{art.name}</h3>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <p className="text-[12.5px] text-[#77738A] line-clamp-2">{art.description}</p>
                    <div className="flex items-center justify-between text-[11.5px] text-[#77738A]">
                      <span>{art.dimensions}</span>
                      <span>ส่งงาน {formatDate(art.deadline)}</span>
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t border-[#F1EEF7]">
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#77738A] flex items-center gap-1">
                        <History className="w-3 h-3" /> ใช้สิทธิ์แก้ไขแล้ว
                      </span>
                      <span className="font-semibold text-[#28243A]">
                        {art.usedRevisions} / {art.revisionQuota} ครั้ง
                      </span>
                    </div>
                    <ProgressBar value={revPct} color={revPct >= 100 ? '#E87586' : '#7957D5'} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7]">
                    <div className="flex items-center gap-2">
                      {designer && <Avatar name={designer.fullName} color={designer.avatarColor} size="xs" />}
                      <span className="text-[12px] text-[#28243A] font-medium">{designer?.nickname ?? 'ยังไม่ระบุ'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11.5px] text-[#77738A]">
                      <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {art.feedbacks.length}</span>
                      <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" /> v{art.revisions.length + 1}</span>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === 'board' && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {ARTWORK_STATUSES.map((st) => {
            const items = filteredArtworks.filter((a) => a.status === st);
            const isOver = dragOverStage === st;
            return (
              <div
                key={st}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStage !== st) setDragOverStage(st);
                }}
                onDragLeave={() => {
                  if (dragOverStage === st) setDragOverStage(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingArtId) {
                    const art = db.artworks.find((a) => a.id === draggingArtId);
                    if (art && art.status !== st) {
                      updateArtwork(art.id, { status: st });
                      pushToast(`ย้ายงานไป "${thLabel(st)}" แล้ว`, art.name);
                    }
                  }
                  setDraggingArtId(null);
                  setDragOverStage(null);
                }}
                className={`w-[272px] shrink-0 rounded-[14px] p-3 border transition-all flex flex-col gap-2.5 ${
                  isOver
                    ? 'bg-[#F2EDFC] border-[#7957D5] ring-2 ring-[#7957D5]/25'
                    : 'bg-[#F3F0FA]/75 border-[#ECE9F3]'
                }`}
              >
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12.5px] font-bold text-[#28243A]">{thLabel(st)}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#7957D5]">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {items.map((art) => {
                    const client = db.clients.find((c) => c.id === art.clientId);
                    const designer = db.employees.find((e) => e.id === art.designerId);
                    const isDragging = draggingArtId === art.id;
                    const overQuota = art.usedRevisions >= art.revisionQuota;
                    return (
                      <div
                        key={art.id}
                        draggable
                        onDragStart={() => setDraggingArtId(art.id)}
                        onDragEnd={() => {
                          setDraggingArtId(null);
                          setDragOverStage(null);
                        }}
                        onClick={() => setSelectedArtworkId(art.id)}
                        className={`bg-white rounded-[12px] border border-[#ECE9F3] shadow-soft hover:border-[#7957D5] overflow-hidden cursor-grab active:cursor-grabbing transition-all ${
                          isDragging ? 'opacity-45 scale-[0.98]' : ''
                        }`}
                      >
                        {/* Trello Visual Card Cover */}
                        <div
                          style={{ background: art.previewGradient }}
                          className="h-14 px-3 py-2 flex items-end justify-between text-white"
                        >
                          <span className="text-[10.5px] font-semibold bg-black/20 backdrop-blur-xs px-2 py-0.5 rounded-full">
                            {client?.brandName}
                          </span>
                          <span className="text-[10px] text-white/90">{art.dimensions.split(' ')[0]}</span>
                        </div>
                        <div className="p-3 space-y-2">
                          <p className="text-[13px] font-semibold text-[#28243A] leading-snug">{art.name}</p>
                          <div className="flex items-center justify-between text-[11px]">
                            <Badge tone={overQuota ? 'danger' : 'purple'}>
                              แก้ไข {art.usedRevisions}/{art.revisionQuota}
                            </Badge>
                            <span className="text-[#77738A]">{formatDate(art.deadline)}</span>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7]">
                            <div className="flex items-center gap-1.5">
                              {designer && <Avatar name={designer.fullName} color={designer.avatarColor} size="xs" />}
                              <span className="text-[11px] text-[#77738A]">{designer?.nickname}</span>
                            </div>
                            <span className="text-[11px] text-[#A5A1B2] flex items-center gap-1">
                              <MessageSquare className="w-3 h-3" /> {art.feedbacks.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quick Add Artwork Card */}
                {addingStage === st ? (
                  <div className="p-2.5 rounded-[11px] bg-white border border-[#7957D5] space-y-2">
                    <textarea
                      autoFocus
                      rows={2}
                      value={quickArtTitle}
                      onChange={(e) => setQuickArtTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && quickArtTitle.trim()) {
                          e.preventDefault();
                          const targetClient =
                            clientFilter !== 'All'
                              ? db.clients.find((c) => c.id === clientFilter)
                              : db.clients[0];
                          addArtwork({
                            name: quickArtTitle.trim(),
                            clientId: targetClient?.id ?? '',
                            artworkType: 'Social Media Banner',
                            description: '',
                            dimensions: '1080 × 1350 px',
                            designerId: db.employees.find((emp) => emp.department === 'Graphic Design')?.id ?? db.employees[0]?.id ?? '',
                            startDate: new Date().toISOString().slice(0, 10),
                            deadline: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
                            status: st,
                            revisionQuota: 3,
                            usedRevisions: 0,
                            previewGradient: `linear-gradient(135deg, ${targetClient?.logoColor ?? '#7957D5'} 0%, #C7B7F5 100%)`,
                            referenceFiles: [],
                            sourceFiles: [],
                            finalFiles: [],
                            revisions: [],
                            feedbacks: [],
                          });
                          setQuickArtTitle('');
                          setAddingStage(null);
                        }
                        if (e.key === 'Escape') {
                          setAddingStage(null);
                          setQuickArtTitle('');
                        }
                      }}
                      placeholder="พิมพ์ชื่องานกราฟิก แล้วกด Enter..."
                      className="w-full text-[12.5px] text-[#28243A] placeholder:text-[#A5A1B2] focus:outline-none resize-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => {
                          if (!quickArtTitle.trim()) return;
                          const targetClient =
                            clientFilter !== 'All'
                              ? db.clients.find((c) => c.id === clientFilter)
                              : db.clients[0];
                          addArtwork({
                            name: quickArtTitle.trim(),
                            clientId: targetClient?.id ?? '',
                            artworkType: 'Social Media Banner',
                            description: '',
                            dimensions: '1080 × 1350 px',
                            designerId: db.employees.find((emp) => emp.department === 'Graphic Design')?.id ?? db.employees[0]?.id ?? '',
                            startDate: new Date().toISOString().slice(0, 10),
                            deadline: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
                            status: st,
                            revisionQuota: 3,
                            usedRevisions: 0,
                            previewGradient: `linear-gradient(135deg, ${targetClient?.logoColor ?? '#7957D5'} 0%, #C7B7F5 100%)`,
                            referenceFiles: [],
                            sourceFiles: [],
                            finalFiles: [],
                            revisions: [],
                            feedbacks: [],
                          });
                          setQuickArtTitle('');
                          setAddingStage(null);
                        }}
                      >
                        เพิ่มการ์ด
                      </Button>
                      <button
                        type="button"
                        onClick={() => { setAddingStage(null); setQuickArtTitle(''); }}
                        className="p-1.5 rounded-lg text-[#77738A] hover:bg-[#F3F0FA] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setAddingStage(st); setQuickArtTitle(''); }}
                    className="w-full py-2 px-2.5 rounded-[10px] text-left text-[12.5px] font-medium text-[#77738A] hover:bg-white hover:text-[#6242BD] transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> เพิ่มการ์ด
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {view === 'revisions' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#77738A]">
                  <th className="py-3 px-4">ชื่องานกราฟิก</th>
                  <th className="py-3 px-4">ลูกค้า</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4">ใช้โควตาแล้ว</th>
                  <th className="py-3 px-4">คงเหลือ</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                {filteredArtworks.map((art) => {
                  const client = db.clients.find((c) => c.id === art.clientId);
                  const remaining = Math.max(0, art.revisionQuota - art.usedRevisions);
                  return (
                    <tr key={art.id} className="hover:bg-[#F8F6FD]/60">
                      <td className="py-3.5 px-4 font-semibold text-[#28243A]">{art.name}</td>
                      <td className="py-3.5 px-4 text-[#77738A]">{client?.brandName}</td>
                      <td className="py-3.5 px-4"><Badge tone={statusTone(art.status)}>{thLabel(art.status)}</Badge></td>
                      <td className="py-3.5 px-4">{art.usedRevisions} / {art.revisionQuota} ครั้ง</td>
                      <td className="py-3.5 px-4">
                        <Badge tone={remaining === 0 ? 'danger' : 'success'}>เหลือ {remaining} ครั้ง</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Button size="sm" variant="secondary" onClick={() => setSelectedArtworkId(art.id)}>
                          ตรวจงานและเปรียบเทียบ
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(selectedArtwork)}
        onClose={() => setSelectedArtworkId(null)}
        title={selectedArtwork?.name ?? ''}
        subtitle={selectedArtwork ? `${selectedArtwork.artworkType} · ${selectedArtwork.dimensions}` : ''}
        size="xl"
      >
        {selectedArtwork && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3]">
              <div className="flex items-center gap-3">
                <span className="text-[12.5px] font-medium text-[#77738A]">สถานะงาน:</span>
                <Select
                  value={selectedArtwork.status}
                  onChange={(e) => {
                    updateArtwork(selectedArtwork.id, { status: e.target.value as ArtworkStatus });
                    pushToast('อัปเดตสถานะงานแล้ว', thLabel(e.target.value));
                  }}
                  className="w-44 bg-white"
                >
                  {ARTWORK_STATUSES.map((st) => <option key={st} value={st}>{thLabel(st)}</option>)}
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="purple">
                  โควตาแก้ไข: {selectedArtwork.usedRevisions} / {selectedArtwork.revisionQuota}
                </Badge>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => pushToast('เตรียมไฟล์ดาวน์โหลดแล้ว', selectedArtwork.finalFiles[0] ?? `${selectedArtwork.name}.png`, 'info')}
                >
                  <Download className="w-3.5 h-3.5" /> ดาวน์โหลด
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#77738A] flex items-center gap-1.5">
                  <GitCompare className="w-3.5 h-3.5 text-[#7957D5]" /> เวอร์ชันก่อนหน้า (v1.0)
                </p>
                <div
                  style={{ background: selectedArtwork.previewGradient, opacity: 0.72 }}
                  className="h-44 rounded-[12px] p-4 text-white flex flex-col justify-end"
                >
                  <span className="text-[11px] bg-black/25 px-2 py-0.5 rounded w-fit">แบบร่างแรก</span>
                  <p className="text-[14px] font-bold mt-1">{selectedArtwork.name}</p>
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#6242BD] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#7957D5]" /> เวอร์ชันล่าสุด (v{selectedArtwork.revisions.length + 1}.0)
                </p>
                <div
                  style={{ background: selectedArtwork.previewGradient }}
                  className="h-44 rounded-[12px] p-4 text-white flex flex-col justify-end ring-2 ring-[#7957D5]"
                >
                  <span className="text-[11px] bg-white/25 px-2 py-0.5 rounded w-fit">อัปเดตล่าสุด · {selectedArtwork.dimensions}</span>
                  <p className="text-[14px] font-bold mt-1">{selectedArtwork.name}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-3">
                <h4 className="text-[14px] font-semibold text-[#28243A]">ประวัติการแก้ไข (Revision History)</h4>
                <div className="space-y-2">
                  {selectedArtwork.revisions.map((r) => (
                    <div key={r.id} className="p-3 rounded-[10px] bg-[#F8F6FD] border border-[#F1EEF7] text-[12.5px]">
                      <div className="flex items-center justify-between">
                        <Badge tone="purple">{r.version}</Badge>
                        <span className="text-[11px] text-[#A5A1B2]">{formatDate(r.date)} · {r.designerName}</span>
                      </div>
                      <p className="text-[#28243A] mt-1.5">{r.notes}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input value={revNote} onChange={(e) => setRevNote(e.target.value)} placeholder="บันทึกรายละเอียดที่แก้ไข..." />
                  <Button size="sm" onClick={() => handleLogRevision(selectedArtwork)}>บันทึก</Button>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-[14px] font-semibold text-[#28243A]">ความคิดเห็นและจุดแก้ไข</h4>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {selectedArtwork.feedbacks.map((f) => (
                    <div key={f.id} className="p-3 rounded-[10px] border border-[#ECE9F3] text-[12.5px] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#28243A]">{f.author}</span>
                        <button
                          onClick={() =>
                            updateArtwork(selectedArtwork.id, {
                              feedbacks: selectedArtwork.feedbacks.map((item) =>
                                item.id === f.id
                                  ? { ...item, status: item.status === 'Open' ? 'Resolved' : 'Open' }
                                  : item
                              ),
                            })
                          }
                          className="cursor-pointer"
                        >
                          <Badge tone={statusTone(f.status)}>
                            <CheckCircle2 className="w-3 h-3" /> {thLabel(f.status)}
                          </Badge>
                        </button>
                      </div>
                      <p className="text-[#77738A]">{f.comment}</p>
                      {f.revisionPoints.length > 0 && (
                        <ul className="list-disc pl-4 text-[11.5px] text-[#6242BD]">
                          {f.revisionPoints.map((pt, i) => <li key={i}>{pt}</li>)}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
                <div className="space-y-2 pt-2 border-t border-[#F1EEF7]">
                  <Input value={fbComment} onChange={(e) => setFbComment(e.target.value)} placeholder="เพิ่มความคิดเห็นจากลูกค้าหรือทีม..." />
                  <div className="flex gap-2">
                    <Input value={fbPoint} onChange={(e) => setFbPoint(e.target.value)} placeholder="จุดที่ต้องแก้ (คั่นด้วยเครื่องหมายจุลภาค)..." />
                    <Button size="sm" variant="secondary" onClick={() => handleAddFeedback(selectedArtwork)}>เพิ่ม</Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="สร้างบรีฟงานกราฟิก" subtitle="ผูกกับข้อมูลลูกค้าและมอบหมายดีไซเนอร์โดยตรง">
        <form onSubmit={handleCreateArtwork} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ชื่องานกราฟิก" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="เช่น แบนเนอร์โปรโมชันเดือนธันวาคม" />
            </FieldLabel>
            <FieldLabel label="ลูกค้า" required>
              <Select value={clientId} onChange={(e) => setClientId(e.target.value)}>
                {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ประเภทงาน">
              <Input value={artworkType} onChange={(e) => setArtworkType(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ขนาดภาพ">
              <Input value={dimensions} onChange={(e) => setDimensions(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="ดีไซเนอร์ผู้รับผิดชอบ">
              <Select value={designerId} onChange={(e) => setDesignerId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="กำหนดส่งงาน">
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="โควตาการแก้ไข (ครั้ง)">
              <Input type="number" min={1} max={10} value={revisionQuota} onChange={(e) => setRevisionQuota(Number(e.target.value))} />
            </FieldLabel>
          </div>
          <FieldLabel label="รายละเอียดบรีฟ">
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="ข้อความหลัก โทนภาพ และองค์ประกอบที่ต้องมี..." />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>ยกเลิก</Button>
            <Button type="submit">สร้างบรีฟงาน</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
