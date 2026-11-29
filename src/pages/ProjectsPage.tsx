import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  FolderKanban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Link2,
  MessageSquare,
  Send,
  ThumbsUp,
  RotateCcw,
  XCircle,
  ListChecks,
  GripVertical,
  Tag,
  Sparkles,
  User,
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
  StatCard,
  Tabs,
  Textarea,
  statusTone,
} from '@/components/ui';
import type { DepartmentName, ServiceType, Task, TaskPriority, TaskStatus } from '@/types/agency';
import { daysUntil, formatCurrency, formatDate, generateId, thLabel } from '@/lib/utils';
import { useTouchBoardDrag } from '@/lib/useTouchBoardDrag';
import { TouchDragGhostCard } from '@/components/TouchDragGhostCard';

const TASK_STATUSES: TaskStatus[] = [
  'Pending',
  'In Progress',
  'Pending Approval',
  'In Revision',
  'Completed',
  'Overdue',
];

const DEPARTMENTS: DepartmentName[] = [
  'Graphic Design',
  'Video Production',
  'Website Development',
  'SEO & Content',
  'Account Executive',
  'Marketing',
];

const TRELLO_LABELS: { name: string; bg: string; text: string }[] = [
  { name: 'กราฟิก', bg: '#F2EDFC', text: '#312166' },
  { name: 'SEO/AEO', bg: '#E6F7EF', text: '#238E60' },
  { name: 'วิดีโอ', bg: '#FFF4E2', text: '#B57B1F' },
  { name: 'เว็บไซต์', bg: '#EBF3FE', text: '#3A6EC4' },
  { name: 'Ads', bg: '#FDECEF', text: '#C94B5F' },
  { name: 'รอลูกค้า', bg: '#F3F0FA', text: '#77738A' },
  { name: 'ด่วนมาก', bg: '#FFE4E8', text: '#C94B5F' },
];

const COVER_COLORS = [
  { label: 'ไม่มีสีปก', value: '' },
  { label: 'ม่วงหลัก', value: '#402D7F' },
  { label: 'ลาเวนเดอร์', value: '#A38AEF' },
  { label: 'เขียวมิ้นต์', value: '#39B982' },
  { label: 'ฟ้า', value: '#6D9CEB' },
  { label: 'เหลืองอำพัน', value: '#E9AC50' },
  { label: 'ชมพูโรส', value: '#E87586' },
];

export const ProjectsPage: React.FC = () => {
  const { db, currentUser, canAccessClient, addProject, addTask, updateTask, startTimer, pushToast } = useAgency();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('kanban');
  const [projectFilter, setProjectFilter] = useState('All');
  const [quickFilter, setQuickFilter] = useState<'all' | 'mine' | 'overdue' | 'soon'>('all');
  const [labelFilter, setLabelFilter] = useState<string>('All');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const kanbanBoardRef = useRef<HTMLDivElement>(null);

  const {
    touchGhost,
    touchOverCol,
    touchDraggingId,
    handleCardTouchStart,
    shouldSuppressClick,
  } = useTouchBoardDrag({
    boardRef: kanbanBoardRef,
    onDrop: (taskId, targetCol) => {
      const task = db.tasks.find((t) => t.id === taskId);
      const nextStatus = targetCol as TaskStatus;
      if (task && task.status !== nextStatus) {
        updateTask(task.id, { status: nextStatus });
        pushToast(`ย้ายงานไป "${thLabel(nextStatus)}" แล้ว`, task.title);
      }
    },
  });
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  // Trello Drag & Drop state
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);

  // Trello Quick Add Card per column
  const [addingInCol, setAddingInCol] = useState<TaskStatus | null>(null);
  const [quickCardTitle, setQuickCardTitle] = useState('');

  // Project form
  const [pName, setPName] = useState('');
  const [pClientId, setPClientId] = useState(db.clients[0]?.id ?? '');
  const [pType, setPType] = useState<ServiceType>('Website Development');
  const [pManagerId, setPManagerId] = useState(db.employees[0]?.id ?? '');
  const [pStart, setPStart] = useState('2026-11-27');
  const [pEnd, setPEnd] = useState('2026-12-30');
  const [pBudget, setPBudget] = useState(250000);
  const [pDesc, setPDesc] = useState('');

  // Task form
  const [tTitle, setTTitle] = useState('');
  const [tProjectId, setTProjectId] = useState(db.projects[0]?.id ?? '');
  const [tAssigneeId, setTAssigneeId] = useState(db.employees[0]?.id ?? '');
  const [tDept, setTDept] = useState<DepartmentName>('Graphic Design');
  const [tPriority, setTPriority] = useState<TaskPriority>('High');
  const [tDeadline, setTDeadline] = useState('2026-12-05');
  const [tDependsOn, setTDependsOn] = useState('');
  const [tDesc, setTDesc] = useState('');

  // Task detail modal
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [approvalNote, setApprovalNote] = useState('');

  useEffect(() => {
    const mode = searchParams.get('new');
    if (mode === 'project') {
      setProjectModalOpen(true);
      setSearchParams({}, { replace: true });
    } else if (mode === 'task') {
      setTaskModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filteredTasks = useMemo(() => {
    return db.tasks.filter((t) => {
      if (!canAccessClient(t.clientId)) return false;
      if (projectFilter !== 'All' && t.projectId !== projectFilter) return false;
      if (quickFilter === 'mine' && t.assigneeId !== currentUser.id) return false;
      if (quickFilter === 'overdue' && t.status !== 'Overdue' && !(t.status !== 'Completed' && daysUntil(t.deadline) < 0)) return false;
      if (quickFilter === 'soon' && (t.status === 'Completed' || daysUntil(t.deadline) < 0 || daysUntil(t.deadline) > 3)) return false;
      if (labelFilter !== 'All' && !(t.labels ?? []).includes(labelFilter)) return false;
      return true;
    });
  }, [db.tasks, projectFilter, quickFilter, labelFilter, currentUser.id]);

  const activeTask = db.tasks.find((t) => t.id === activeTaskId) ?? null;

  const handleDropOnColumn = (targetStatus: TaskStatus) => {
    if (!draggingTaskId) return;
    const task = db.tasks.find((t) => t.id === draggingTaskId);
    if (task && task.status !== targetStatus) {
      updateTask(task.id, { status: targetStatus });
      pushToast(`ย้ายการ์ดไป "${thLabel(targetStatus)}" แล้ว`, task.title);
    }
    setDraggingTaskId(null);
    setDragOverStatus(null);
  };

  const handleQuickAddCard = (status: TaskStatus) => {
    if (!quickCardTitle.trim()) return;
    const targetProject =
      projectFilter !== 'All'
        ? db.projects.find((p) => p.id === projectFilter)
        : db.projects[0];
    addTask({
      title: quickCardTitle.trim(),
      description: '',
      projectId: targetProject?.id ?? '',
      clientId: targetProject?.clientId ?? db.clients[0]?.id ?? '',
      assigneeId: currentUser.id,
      department: currentUser.department === 'Administration' ? 'Account Executive' : currentUser.department,
      priority: 'Medium',
      status,
      startDate: new Date().toISOString().slice(0, 10),
      deadline: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      labels: [],
      subtasks: [],
      comments: [],
      attachments: [],
      approvalHistory: [],
    });
    setQuickCardTitle('');
    setAddingInCol(null);
  };

  const toggleTaskLabel = (task: Task, labelName: string) => {
    const current = task.labels ?? [];
    const next = current.includes(labelName)
      ? current.filter((l) => l !== labelName)
      : [...current, labelName];
    updateTask(task.id, { labels: next });
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pClientId) return;
    addProject({
      name: pName,
      clientId: pClientId,
      projectType: pType,
      managerId: pManagerId,
      teamMemberIds: [pManagerId],
      startDate: pStart,
      endDate: pEnd,
      status: 'Active',
      progress: 0,
      budget: Number(pBudget) || 0,
      description: pDesc,
    });
    setProjectModalOpen(false);
    setPName('');
    setPDesc('');
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim() || !tProjectId) return;
    const proj = db.projects.find((p) => p.id === tProjectId);
    addTask({
      title: tTitle,
      description: tDesc,
      projectId: tProjectId,
      clientId: proj?.clientId ?? '',
      assigneeId: tAssigneeId,
      department: tDept,
      priority: tPriority,
      status: 'Pending',
      startDate: new Date().toISOString().slice(0, 10),
      deadline: tDeadline,
      dependsOnTaskId: tDependsOn || undefined,
      labels: [],
      subtasks: [],
      comments: [],
      attachments: [],
      approvalHistory: [],
    });
    setTaskModalOpen(false);
    setTTitle('');
    setTDesc('');
    setTDependsOn('');
  };

  const handleApprovalAction = (task: Task, action: 'Submitted' | 'Approved' | 'Revision Requested' | 'Rejected') => {
    const nextStatus: TaskStatus =
      action === 'Submitted'
        ? 'Pending Approval'
        : action === 'Approved'
        ? 'Completed'
        : action === 'Revision Requested'
        ? 'In Revision'
        : 'Pending';
    updateTask(task.id, {
      status: nextStatus,
      approvalHistory: [
        ...task.approvalHistory,
        {
          id: generateId('ap'),
          action,
          actor: currentUser.fullName,
          note: approvalNote || `ดำเนินการโดย ${currentUser.nickname}`,
          createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        },
      ],
    });
    setApprovalNote('');
    pushToast('อัปเดตสถานะการอนุมัติแล้ว', `เปลี่ยนสถานะเป็น "${thLabel(nextStatus)}"`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="จัดการโปรเจกต์และงาน"
        description="บอร์ดงานสไตล์ Trello ลากวางการ์ดข้ามคอลัมน์ เพิ่มการ์ดด่วน ติดป้ายสี และคำนวณ % โปรเจกต์อัตโนมัติ"
        actions={
          <>
            <Button variant="secondary" onClick={() => setProjectModalOpen(true)}>
              <FolderKanban className="w-4 h-4" /> สร้างโปรเจกต์
            </Button>
            <Button onClick={() => setTaskModalOpen(true)}>
              <Plus className="w-4 h-4" /> สร้างงานใหม่
            </Button>
          </>
        }
      />

      {/* Project Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="โปรเจกต์ทั้งหมด" value={db.projects.length} icon={<FolderKanban className="w-5 h-5" />} accent="purple" />
        <StatCard label="กำลังดำเนินการ" value={db.projects.filter((p) => p.status === 'Active').length} icon={<Clock className="w-5 h-5" />} accent="info" />
        <StatCard label="เสร็จสิ้นแล้ว" value={db.projects.filter((p) => p.status === 'Completed').length} icon={<CheckCircle2 className="w-5 h-5" />} accent="success" />
        <StatCard label="ล่าช้ากว่ากำหนด" value={db.projects.filter((p) => p.status === 'Delayed').length} icon={<AlertTriangle className="w-5 h-5" />} accent="danger" />
      </div>

      {/* Tabs + Project Select + Trello Quick Filters */}
      <Card className="p-3.5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Tabs
            active={tab}
            onChange={setTab}
            tabs={[
              { id: 'kanban', label: 'บอร์ด Trello (ลากวาง)', count: filteredTasks.length },
              { id: 'projects', label: 'รายการโปรเจกต์', count: db.projects.length },
              { id: 'timeline', label: 'ไทม์ไลน์ (Gantt)' },
            ]}
          />
          <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="w-full sm:w-64">
            <option value="All">ทุกโปรเจกต์ ({db.tasks.length} งาน)</option>
            {db.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
        </div>

        {/* Trello Quick Filters + Label Filter */}
        {tab === 'kanban' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1EEF7]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: 'งานทั้งหมด', icon: null },
                { id: 'mine', label: 'งานของฉัน', icon: <User className="w-3 h-3" /> },
                { id: 'soon', label: 'ใกล้ครบกำหนด (3 วัน)', icon: <Clock className="w-3 h-3" /> },
                { id: 'overdue', label: 'เลยกำหนด', icon: <AlertTriangle className="w-3 h-3" /> },
              ].map((qf) => (
                <button
                  key={qf.id}
                  onClick={() => setQuickFilter(qf.id as typeof quickFilter)}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-medium border inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    quickFilter === qf.id
                      ? 'bg-[#402D7F] text-white border-[#402D7F]'
                      : 'bg-[#F8F6FD] text-[#5E5A72] border-[#ECE9F3] hover:border-[#C7B7F5]'
                  }`}
                >
                  {qf.icon}
                  {qf.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Tag className="w-3.5 h-3.5 text-[#706C84]" />
              <select
                value={labelFilter}
                onChange={(e) => setLabelFilter(e.target.value)}
                className="h-8 sm:h-7 px-2.5 rounded-full text-[11.5px] bg-[#F8F6FD] border border-[#ECE9F3] text-[#28243A] focus:outline-none focus:ring-2 focus:ring-[#402D7F]/30 cursor-pointer"
              >
                <option value="All">ทุกป้ายสี (Labels)</option>
                {TRELLO_LABELS.map((lb) => (
                  <option key={lb.name} value={lb.name}>{lb.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </Card>

      {/* TRELLO DRAG & DROP KANBAN BOARD */}
      {tab === 'kanban' && (
        <div className="space-y-2 min-w-0 max-w-full">
          <p className="sm:hidden text-[11.5px] text-[#5E5A72] text-center">
            ← แตะค้างที่การ์ดเพื่อลากข้ามคอลัมน์แบบ Trello · ปัดซ้าย–ขวาเพื่อเลื่อนบอร์ด →
          </p>
          <div
            ref={kanbanBoardRef}
            style={{ WebkitOverflowScrolling: 'touch' }}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-4 w-full max-w-full overscroll-x-contain"
          >
          {TASK_STATUSES.map((st) => {
            const colTasks = filteredTasks.filter((t) => t.status === st);
            const isOver = dragOverStatus === st || touchOverCol === st;
            return (
              <div
                key={st}
                data-drop-col={st}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStatus !== st) setDragOverStatus(st);
                }}
                onDragLeave={() => {
                  if (dragOverStatus === st) setDragOverStatus(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnColumn(st);
                }}
                className={`w-[84vw] sm:w-[286px] shrink-0 snap-start rounded-[14px] p-3 border transition-all flex flex-col gap-2.5 ${
                  isOver
                    ? 'bg-[#F2EDFC] border-[#402D7F] ring-2 ring-[#402D7F]/25'
                    : 'bg-[#F3F0FA]/80 border-[#ECE9F3]'
                }`}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1">
                  <span className="text-[13px] font-bold text-[#28243A]">{thLabel(st)}</span>
                  <Badge tone={statusTone(st)}>{colTasks.length}</Badge>
                </div>

                {/* Cards */}
                <div className="space-y-2.5 flex-1">
                  {colTasks.map((task) => {
                    const assignee = db.employees.find((e) => e.id === task.assigneeId);
                    const client = db.clients.find((c) => c.id === task.clientId);
                    const depTask = task.dependsOnTaskId ? db.tasks.find((d) => d.id === task.dependsOnTaskId) : null;
                    const doneSubs = task.subtasks.filter((s) => s.done).length;
                    const subPct = task.subtasks.length ? Math.round((doneSubs / task.subtasks.length) * 100) : 0;
                    const isDragging = draggingTaskId === task.id || touchDraggingId === task.id;
                    return (
                      <div
                        key={task.id}
                        draggable={typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches}
                        onDragStart={() => setDraggingTaskId(task.id)}
                        onDragEnd={() => {
                          setDraggingTaskId(null);
                          setDragOverStatus(null);
                        }}
                        onTouchStart={(e) =>
                          handleCardTouchStart(e, {
                            id: task.id,
                            title: task.title,
                            subtitle: client?.brandName,
                            accentColor: task.coverColor || client?.logoColor || '#402D7F',
                          })
                        }
                        onClick={() => {
                          if (shouldSuppressClick()) return;
                          setActiveTaskId(task.id);
                        }}
                        className={`bg-white rounded-[12px] border border-[#ECE9F3] shadow-soft hover:border-[#402D7F] hover:shadow-soft-md transition-all cursor-pointer sm:cursor-grab sm:active:cursor-grabbing select-none sm:select-auto overflow-hidden ${
                          isDragging ? 'opacity-35 scale-[0.97] border-dashed border-[#402D7F]' : ''
                        }`}
                      >
                        {/* Optional Trello Card Cover Strip */}
                        {task.coverColor && <div className="h-2 w-full" style={{ backgroundColor: task.coverColor }} />}

                        <div className="p-3.5 space-y-2.5">
                          {/* Trello Color Labels */}
                          {task.labels && task.labels.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {task.labels.map((lbName) => {
                                const meta = TRELLO_LABELS.find((l) => l.name === lbName);
                                return (
                                  <span
                                    key={lbName}
                                    style={{ backgroundColor: meta?.bg ?? '#F2EDFC', color: meta?.text ?? '#312166' }}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-semibold"
                                  >
                                    {lbName}
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#402D7F] truncate flex items-center gap-1">
                              <GripVertical className="w-3 h-3 text-[#C7B7F5]" /> {client?.brandName}
                            </span>
                            <Badge tone={statusTone(task.priority)}>{thLabel(task.priority)}</Badge>
                          </div>

                          <p className="text-[13px] font-semibold text-[#28243A] leading-snug">{task.title}</p>

                          {depTask && (
                            <div className="flex items-center gap-1 text-[10.5px] px-2 py-1 rounded-md bg-[#F2EDFC] text-[#312166]">
                              <Link2 className="w-3 h-3 shrink-0" />
                              <span className="truncate">ต่องาน: {depTask.title}</span>
                            </div>
                          )}

                          {/* Checklist Progress Bar on Card Face */}
                          {task.subtasks.length > 0 && (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10.5px] text-[#5E5A72]">
                                <span className="flex items-center gap-1">
                                  <ListChecks className="w-3 h-3 text-[#402D7F]" /> เช็กลิสต์ {doneSubs}/{task.subtasks.length}
                                </span>
                                <span className="font-semibold text-[#312166]">{subPct}%</span>
                              </div>
                              <ProgressBar value={subPct} color={subPct === 100 ? '#39B982' : '#402D7F'} className="h-1.5" />
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7]">
                            <div className="flex items-center gap-1.5">
                              {assignee && <Avatar name={assignee.fullName} color={assignee.avatarColor} size="xs" />}
                              <span className="text-[11px] text-[#5E5A72]">{formatDate(task.deadline)}</span>
                            </div>
                            {task.comments.length > 0 && (
                              <span className="flex items-center gap-1 text-[11px] text-[#706C84]">
                                <MessageSquare className="w-3 h-3" /> {task.comments.length}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Trello Quick Add Card at bottom of column */}
                {addingInCol === st ? (
                  <div className="p-2.5 rounded-[11px] bg-white border border-[#402D7F] shadow-soft space-y-2">
                    <textarea
                      autoFocus
                      rows={2}
                      value={quickCardTitle}
                      onChange={(e) => setQuickCardTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleQuickAddCard(st);
                        }
                        if (e.key === 'Escape') {
                          setAddingInCol(null);
                          setQuickCardTitle('');
                        }
                      }}
                      placeholder="พิมพ์ชื่องาน แล้วกด Enter..."
                      className="w-full text-[12.5px] text-[#28243A] placeholder:text-[#706C84] rounded-md px-1 -mx-1 focus:outline-none focus:ring-2 focus:ring-[#402D7F]/25 resize-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" onClick={() => handleQuickAddCard(st)}>เพิ่มการ์ด</Button>
                      <button
                        type="button"
                        onClick={() => { setAddingInCol(null); setQuickCardTitle(''); }}
                        className="p-1.5 rounded-lg text-[#5E5A72] hover:bg-[#F3F0FA] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setAddingInCol(st); setQuickCardTitle(''); }}
                    className="w-full py-2 px-2.5 rounded-[10px] text-left text-[12.5px] font-medium text-[#5E5A72] hover:bg-white hover:text-[#312166] transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> เพิ่มการ์ด
                  </button>
                )}
              </div>
            );
          })}
          </div>
        </div>
      )}

      {/* PROJECTS DIRECTORY */}
      {tab === 'projects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {db.projects.map((p) => {
            const client = db.clients.find((c) => c.id === p.clientId);
            const mgr = db.employees.find((e) => e.id === p.managerId);
            const pTasks = db.tasks.filter((t) => t.projectId === p.id);
            return (
              <Card key={p.id} className="p-5 space-y-4 hover:border-[#C7B7F5]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11.5px] font-semibold text-[#402D7F]">{client?.brandName} · {p.projectType}</span>
                    <h3 className="text-[16px] font-bold text-[#28243A] mt-0.5">{p.name}</h3>
                  </div>
                  <Badge tone={statusTone(p.status)}>{thLabel(p.status)}</Badge>
                </div>
                <p className="text-[12.5px] text-[#5E5A72]">{p.description}</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#5E5A72]">ความคืบหน้า ({pTasks.filter((t) => t.status === 'Completed').length}/{pTasks.length} งาน)</span>
                    <span className="font-semibold text-[#312166]">{p.progress}%</span>
                  </div>
                  <ProgressBar value={p.progress} />
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#F1EEF7] text-[12px]">
                  <div className="flex items-center gap-2">
                    {mgr && <Avatar name={mgr.fullName} color={mgr.avatarColor} size="xs" />}
                    <span className="text-[#5E5A72]">ผู้ดูแล: <strong className="text-[#28243A]">{mgr?.nickname}</strong></span>
                  </div>
                  <span className="font-semibold text-[#28243A]">{formatCurrency(p.budget)}</span>
                  <span className="text-[#706C84]">{formatDate(p.startDate)} → {formatDate(p.endDate)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* GANTT TIMELINE */}
      {tab === 'timeline' && (
        <Card className="p-5 space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold">ไทม์ไลน์โปรเจกต์และงาน (Gantt Timeline)</h2>
            <p className="text-[12px] text-[#5E5A72]">แสดงกำหนดส่งงานและความเชื่อมโยงของงานแต่ละขั้นตอน</p>
          </div>
          <div className="space-y-3">
            {filteredTasks.map((task, idx) => {
              const assignee = db.employees.find((e) => e.id === task.assigneeId);
              const dep = task.dependsOnTaskId ? db.tasks.find((d) => d.id === task.dependsOnTaskId) : null;
              const leftPct = Math.min(60, idx * 11 + 4);
              const widthPct = Math.max(22, 36 - idx * 2);
              return (
                <div
                  key={task.id}
                  onClick={() => setActiveTaskId(task.id)}
                  className="grid grid-cols-1 lg:grid-cols-12 items-center gap-3 p-3 rounded-[12px] bg-[#F8F6FD] hover:bg-[#F2EDFC]/70 cursor-pointer border border-[#F1EEF7]"
                >
                  <div className="lg:col-span-4 min-w-0">
                    <p className="text-[13px] font-semibold text-[#28243A] truncate">{task.title}</p>
                    <p className="text-[11px] text-[#5E5A72]">
                      {assignee?.nickname} · {thLabel(task.department)} {dep ? `· ต่อจาก "${dep.title.slice(0, 18)}…"` : ''}
                    </p>
                  </div>
                  <div className="lg:col-span-6 h-7 bg-white rounded-lg border border-[#ECE9F3] relative overflow-hidden">
                    <div
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className="absolute top-1 bottom-1 rounded-md bg-gradient-primary flex items-center px-2 text-[10.5px] font-medium text-white truncate shadow-2xs"
                    >
                      {formatDate(task.startDate)} – {formatDate(task.deadline)}
                    </div>
                  </div>
                  <div className="lg:col-span-2 flex justify-end">
                    <Badge tone={statusTone(task.status)}>{thLabel(task.status)}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Task Detail Modal with Trello Labels, Cover Color & Butler Checklist */}
      <Modal
        open={Boolean(activeTask)}
        onClose={() => setActiveTaskId(null)}
        title={activeTask?.title ?? ''}
        subtitle={activeTask ? `${thLabel(activeTask.department)} · กำหนดส่ง ${formatDate(activeTask.deadline)}` : ''}
        size="xl"
      >
        {activeTask && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3]">
              <div className="flex items-center gap-2">
                <Select
                  value={activeTask.status}
                  onChange={(e) => updateTask(activeTask.id, { status: e.target.value as TaskStatus })}
                  className="w-44 bg-white"
                >
                  {TASK_STATUSES.map((s) => <option key={s} value={s}>{thLabel(s)}</option>)}
                </Select>
                <Badge tone={statusTone(activeTask.priority)}>ความสำคัญ: {thLabel(activeTask.priority)}</Badge>
              </div>
              {activeTask.dependsOnTaskId && (
                <Badge tone="purple">
                  <Link2 className="w-3 h-3" /> งานก่อนหน้า: {db.tasks.find((t) => t.id === activeTask.dependsOnTaskId)?.title}
                </Badge>
              )}
            </div>

            {/* Trello Labels & Card Cover Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-[12px] border border-[#ECE9F3] bg-white">
              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#28243A] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#402D7F]" /> ป้ายสี (Trello Labels)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {TRELLO_LABELS.map((lb) => {
                    const selected = (activeTask.labels ?? []).includes(lb.name);
                    return (
                      <button
                        key={lb.name}
                        type="button"
                        onClick={() => toggleTaskLabel(activeTask, lb.name)}
                        style={{ backgroundColor: lb.bg, color: lb.text }}
                        className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold cursor-pointer transition-all ${
                          selected ? 'ring-2 ring-[#402D7F] scale-[1.03]' : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        {selected ? '✓ ' : '+ '}
                        {lb.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[12px] font-semibold text-[#28243A] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#402D7F]" /> สีแถบปกการ์ด (Card Cover)
                </p>
                <div className="flex items-center gap-2 flex-wrap">
                  {COVER_COLORS.map((cc) => {
                    const isSel = (activeTask.coverColor ?? '') === cc.value;
                    return (
                      <button
                        key={cc.label}
                        type="button"
                        onClick={() => updateTask(activeTask.id, { coverColor: cc.value || undefined })}
                        title={cc.label}
                        style={{ backgroundColor: cc.value || '#F8F6FD' }}
                        className={`h-7 w-7 rounded-full border cursor-pointer transition-transform ${
                          isSel ? 'ring-2 ring-offset-2 ring-[#402D7F] scale-110' : 'border-[#DCD6EB]'
                        }`}
                      >
                        {!cc.value && <X className="w-3.5 h-3.5 text-[#706C84] mx-auto" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {activeTask.description && (
              <p className="text-[13px] text-[#5E5A72] leading-relaxed">{activeTask.description}</p>
            )}

            {/* Approval Workflow */}
            <div className="p-4 rounded-[12px] border border-[#E7DFFC] bg-[#F8F6FD]/70 space-y-3">
              <h4 className="text-[13.5px] font-semibold text-[#312166]">ขั้นตอนการอนุมัติงาน</h4>
              <Input
                value={approvalNote}
                onChange={(e) => setApprovalNote(e.target.value)}
                placeholder="หมายเหตุการส่งตรวจ หรือแจ้งจุดแก้ไข..."
                className="bg-white"
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleApprovalAction(activeTask, 'Submitted')}>
                  <Send className="w-3.5 h-3.5" /> ส่งตรวจงาน
                </Button>
                <Button size="sm" onClick={() => handleApprovalAction(activeTask, 'Approved')}>
                  <ThumbsUp className="w-3.5 h-3.5" /> อนุมัติผ่าน
                </Button>
                <Button size="sm" variant="outline" onClick={() => handleApprovalAction(activeTask, 'Revision Requested')}>
                  <RotateCcw className="w-3.5 h-3.5" /> ขอให้แก้ไข
                </Button>
                <Button size="sm" variant="danger" onClick={() => handleApprovalAction(activeTask, 'Rejected')}>
                  <XCircle className="w-3.5 h-3.5" /> ไม่อนุมัติ
                </Button>
              </div>
              {activeTask.approvalHistory.length > 0 && (
                <div className="pt-2 space-y-1.5 border-t border-[#E7DFFC]">
                  {activeTask.approvalHistory.map((ap) => (
                    <div key={ap.id} className="text-[11.5px] flex items-center justify-between text-[#5E5A72]">
                      <span>
                        <strong className="text-[#28243A]">{ap.actor}</strong> — {ap.action}: "{ap.note}"
                      </span>
                      <span className="text-[#706C84]">{ap.createdAt}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Subtasks (Butler Auto-suggest when 100%) & Comments */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <h4 className="text-[13.5px] font-semibold">งานย่อยและเช็กลิสต์</h4>
                <div className="space-y-1.5">
                  {activeTask.subtasks.map((st) => (
                    <label key={st.id} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#F8F6FD] text-[12.5px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.done}
                        onChange={() => {
                          const nextSubs = activeTask.subtasks.map((s) =>
                            s.id === st.id ? { ...s, done: !s.done } : s
                          );
                          const allDone = nextSubs.length > 0 && nextSubs.every((s) => s.done);
                          updateTask(activeTask.id, {
                            subtasks: nextSubs,
                            ...(allDone && activeTask.status === 'In Progress'
                              ? { status: 'Pending Approval' }
                              : {}),
                          });
                          if (allDone && activeTask.status === 'In Progress') {
                            pushToast('Butler อัตโนมัติ', 'เช็กลิสต์ครบ 100% — ย้ายการ์ดไป "รออนุมัติ" ให้แล้ว', 'info');
                          }
                        }}
                        className="accent-[#402D7F]"
                      />
                      <span className={st.done ? 'line-through text-[#706C84]' : 'text-[#28243A]'}>{st.title}</span>
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} placeholder="เพิ่มรายการงานย่อย..." />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      if (!newSubtask.trim()) return;
                      updateTask(activeTask.id, {
                        subtasks: [...activeTask.subtasks, { id: generateId('st'), title: newSubtask, done: false }],
                      });
                      setNewSubtask('');
                    }}
                  >
                    เพิ่ม
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5">
                <h4 className="text-[13.5px] font-semibold">ความคิดเห็น</h4>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {activeTask.comments.map((cm) => (
                    <div key={cm.id} className="p-2.5 rounded-lg border border-[#ECE9F3] text-[12.5px]">
                      <div className="flex justify-between text-[11px] text-[#706C84]">
                        <span className="font-semibold text-[#28243A]">{cm.author}</span>
                        <span>{cm.createdAt}</span>
                      </div>
                      <p className="text-[#5E5A72] mt-1">{cm.text}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="เขียนความคิดเห็น..." />
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!newComment.trim()) return;
                      updateTask(activeTask.id, {
                        comments: [
                          ...activeTask.comments,
                          {
                            id: generateId('cm'),
                            author: currentUser.fullName,
                            text: newComment,
                            createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                          },
                        ],
                      });
                      setNewComment('');
                    }}
                  >
                    ส่ง
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create Project Modal */}
      <Modal open={projectModalOpen} onClose={() => setProjectModalOpen(false)} title="สร้างโปรเจกต์ใหม่">
        <form onSubmit={handleCreateProject} className="space-y-4">
          <FieldLabel label="ชื่อโปรเจกต์" required>
            <Input value={pName} onChange={(e) => setPName(e.target.value)} required placeholder="เช่น แคมเปญเปิดตัวสินค้า Q1" />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ลูกค้า" required>
              <Select value={pClientId} onChange={(e) => setPClientId(e.target.value)}>
                {db.clients.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ประเภทโปรเจกต์">
              <Select value={pType} onChange={(e) => setPType(e.target.value as ServiceType)}>
                <option>Website Development</option>
                <option>Graphic Design</option>
                <option>Video Production</option>
                <option>SEO</option>
                <option>AEO</option>
                <option>Digital Marketing</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="ผู้ดูแลโปรเจกต์ (PM)">
              <Select value={pManagerId} onChange={(e) => setPManagerId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="งบประมาณ (บาท)">
              <Input type="number" value={pBudget} onChange={(e) => setPBudget(Number(e.target.value))} />
            </FieldLabel>
            <FieldLabel label="วันที่เริ่ม">
              <Input type="date" value={pStart} onChange={(e) => setPStart(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="วันที่สิ้นสุด">
              <Input type="date" value={pEnd} onChange={(e) => setPEnd(e.target.value)} />
            </FieldLabel>
          </div>
          <FieldLabel label="รายละเอียด">
            <Textarea rows={2} value={pDesc} onChange={(e) => setPDesc(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setProjectModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">สร้างโปรเจกต์</Button>
          </div>
        </form>
      </Modal>

      {/* Create Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="สร้างงานใหม่ (Task)">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <FieldLabel label="ชื่องาน" required>
            <Input value={tTitle} onChange={(e) => setTTitle(e.target.value)} required placeholder="เช่น ออกแบบแบนเนอร์หน้าแรก" />
          </FieldLabel>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="โปรเจกต์" required>
              <Select value={tProjectId} onChange={(e) => setTProjectId(e.target.value)}>
                {db.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ผู้รับผิดชอบ">
              <Select value={tAssigneeId} onChange={(e) => setTAssigneeId(e.target.value)}>
                {db.employees.filter((e) => e.isActive).map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="แผนก">
              <Select value={tDept} onChange={(e) => setTDept(e.target.value as DepartmentName)}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{thLabel(d)}</option>)}
              </Select>
            </FieldLabel>
            <FieldLabel label="ความสำคัญ">
              <Select value={tPriority} onChange={(e) => setTPriority(e.target.value as TaskPriority)}>
                <option value="Low">ต่ำ</option>
                <option value="Medium">ปานกลาง</option>
                <option value="High">สูง</option>
                <option value="Urgent">เร่งด่วน</option>
              </Select>
            </FieldLabel>
            <FieldLabel label="กำหนดส่ง">
              <Input type="date" value={tDeadline} onChange={(e) => setTDeadline(e.target.value)} />
            </FieldLabel>
            <FieldLabel label="งานก่อนหน้า (Dependency)">
              <Select value={tDependsOn} onChange={(e) => setTDependsOn(e.target.value)}>
                <option value="">ไม่มีงานก่อนหน้า</option>
                {db.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
              </Select>
            </FieldLabel>
          </div>
          <FieldLabel label="รายละเอียดงาน">
            <Textarea rows={2} value={tDesc} onChange={(e) => setTDesc(e.target.value)} />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setTaskModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">สร้างงาน</Button>
          </div>
        </form>
      </Modal>
      <TouchDragGhostCard ghost={touchGhost} />
    </div>
  );
};
