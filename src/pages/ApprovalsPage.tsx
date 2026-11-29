import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  ThumbsUp,
  RotateCcw,
  XCircle,
  ExternalLink,
  ShieldAlert,
  History,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  StatCard,
  Tabs,
  statusTone,
} from '@/components/ui';
import type { ApprovalDecision, ApprovalEntityType } from '@/types/agency';
import { formatDate, thLabel } from '@/lib/utils';
import { triggerCelebration } from '@/lib/celebrate';

interface UnifiedPendingApproval {
  entityType: ApprovalEntityType;
  entityId: string;
  title: string;
  subtitle: string;
  clientId?: string;
  requesterId?: string;
  dueOrDate: string;
  currentStatus: string;
  link: string;
}

const ENTITY_LABEL_TH: Record<ApprovalEntityType, string> = {
  Task: 'งาน (Task)',
  Artwork: 'งานกราฟิก',
  Content: 'บทความ',
  Leave: 'คำขอลางาน',
};

const DECISION_LABEL_TH: Record<ApprovalDecision, string> = {
  Approved: 'อนุมัติแล้ว',
  Rejected: 'ไม่อนุมัติ',
  'Revision Requested': 'ส่งกลับแก้ไข',
};

export const ApprovalsPage: React.FC = () => {
  const { db, currentUser, canAccessClient, canApprove, decideApproval } = useAgency();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'pending' | 'history'>('pending');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [comments, setComments] = useState<Record<string, string>>({});

  // Aggregate live pending records directly from original modules (zero duplicate copies!)
  const pendingItems = useMemo<UnifiedPendingApproval[]>(() => {
    const list: UnifiedPendingApproval[] = [];

    db.tasks
      .filter((t) => canAccessClient(t.clientId) && t.status === 'Pending Approval')
      .forEach((t) => {
        const client = db.clients.find((c) => c.id === t.clientId);
        list.push({
          entityType: 'Task',
          entityId: t.id,
          title: t.title,
          subtitle: `${client?.brandName ?? 'ภายใน'} · ${thLabel(t.department)}`,
          clientId: t.clientId,
          requesterId: t.assigneeId,
          dueOrDate: t.deadline,
          currentStatus: t.status,
          link: '/projects',
        });
      });

    db.artworks
      .filter(
        (a) =>
          canAccessClient(a.clientId) &&
          (a.status === 'Internal Review' || a.status === 'Client Review')
      )
      .forEach((a) => {
        const client = db.clients.find((c) => c.id === a.clientId);
        list.push({
          entityType: 'Artwork',
          entityId: a.id,
          title: a.name,
          subtitle: `${client?.brandName ?? ''} · ${a.artworkType} (${a.dimensions})`,
          clientId: a.clientId,
          requesterId: a.designerId,
          dueOrDate: a.deadline,
          currentStatus: a.status,
          link: '/creative',
        });
      });

    db.contentItems
      .filter((c) => canAccessClient(c.clientId) && c.status === 'Reviewing')
      .forEach((c) => {
        const site = db.websites.find((w) => w.id === c.websiteId);
        list.push({
          entityType: 'Content',
          entityId: c.id,
          title: c.topic,
          subtitle: `${site?.domain.domainName ?? 'บทความ'} · ${c.category}`,
          clientId: c.clientId,
          requesterId: c.writerId,
          dueOrDate: c.publishDate,
          currentStatus: c.status,
          link: c.websiteId ? `/content/${c.websiteId}` : '/content/all',
        });
      });

    db.leaveRequests
      .filter((l) => l.status === 'Pending')
      .forEach((l) => {
        const emp = db.employees.find((e) => e.id === l.employeeId);
        list.push({
          entityType: 'Leave',
          entityId: l.id,
          title: `${thLabel(l.leaveType)} — ${emp?.fullName ?? 'พนักงาน'} (${l.days} วัน)`,
          subtitle: `${formatDate(l.startDate)} → ${formatDate(l.endDate)} · ${l.reason}`,
          requesterId: l.employeeId,
          dueOrDate: l.startDate,
          currentStatus: l.status,
          link: '/employees',
        });
      });

    return list;
  }, [db.tasks, db.artworks, db.contentItems, db.leaveRequests, db.clients, db.websites, db.employees, canAccessClient]);

  const filteredPending = useMemo(
    () => pendingItems.filter((item) => (typeFilter === 'All' ? true : item.entityType === typeFilter)),
    [pendingItems, typeFilter]
  );

  const visibleHistory = useMemo(
    () =>
      (db.approvalAuditLogs ?? []).filter(
        (log) =>
          canAccessClient(log.clientId) &&
          (typeFilter === 'All' ? true : log.entityType === typeFilter)
      ),
    [db.approvalAuditLogs, canAccessClient, typeFilter]
  );

  const handleDecision = (item: UnifiedPendingApproval, decision: ApprovalDecision) => {
    const key = `${item.entityType}-${item.entityId}`;
    const res = decideApproval(item.entityType, item.entityId, decision, comments[key] ?? '');
    if (res.ok) {
      if (decision === 'Approved') triggerCelebration();
      setComments((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ศูนย์อนุมัติงาน (Approval Center)"
        description="รวมรายการรออนุมัติจากทุกโมดูล (งาน, กราฟิก, บทความ, การลา) ผลการตัดสินอัปเดตไปยังรายการต้นทางทันทีพร้อมบันทึกประวัติ"
      />

      {!canApprove && (
        <div className="p-3.5 rounded-[12px] bg-[#E9AC50]/15 border border-[#E9AC50]/35 flex items-center gap-2.5 text-[12.5px] text-[#9A6513]">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            บัญชีของคุณ ({thLabel(currentUser.role)}) อยู่ในโหมดดูรายการเท่านั้น — เฉพาะผู้ดูแลระบบ ผู้บริหาร หรือหัวหน้าแผนกจึงจะกดอนุมัติได้
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="รออนุมัติทั้งหมด" value={pendingItems.length} icon={<Clock className="w-5 h-5" />} highlight />
        <StatCard label="อนุมัติแล้วทั้งหมด" value={visibleHistory.filter((h) => h.decision === 'Approved').length} icon={<CheckCircle2 className="w-5 h-5" />} accent="success" />
        <StatCard label="ส่งกลับแก้ไข" value={visibleHistory.filter((h) => h.decision === 'Revision Requested').length} icon={<RotateCcw className="w-5 h-5" />} accent="warning" />
        <StatCard label="ไม่อนุมัติ" value={visibleHistory.filter((h) => h.decision === 'Rejected').length} icon={<XCircle className="w-5 h-5" />} accent="danger" />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Tabs
          active={tab}
          onChange={(id) => setTab(id as 'pending' | 'history')}
          tabs={[
            { id: 'pending', label: 'รายการรออนุมัติ', count: filteredPending.length },
            { id: 'history', label: 'ประวัติการอนุมัติ (Audit Trail)', count: visibleHistory.length },
          ]}
        />
        <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-full sm:w-48">
          <option value="All">ทุกประเภทคำขอ</option>
          <option value="Task">งาน (Task)</option>
          <option value="Artwork">งานกราฟิก</option>
          <option value="Content">บทความ</option>
          <option value="Leave">คำขอลางาน</option>
        </Select>
      </div>

      {tab === 'pending' && (
        <div className="space-y-3.5">
          {filteredPending.length === 0 ? (
            <Card className="p-12 text-center space-y-2">
              <ClipboardCheck className="w-10 h-10 text-[#39B982] mx-auto" />
              <p className="text-[15px] font-semibold text-[#28243A]">ไม่มีรายการค้างรออนุมัติ</p>
              <p className="text-[12.5px] text-[#5E5A72]">รายการทั้งหมดได้รับการพิจารณาเรียบร้อยแล้ว</p>
            </Card>
          ) : (
            filteredPending.map((item) => {
              const key = `${item.entityType}-${item.entityId}`;
              const requester = db.employees.find((e) => e.id === item.requesterId);
              return (
                <Card key={key} className="p-5 space-y-4 hover:border-[#C7B7F5]">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge tone="purple">{ENTITY_LABEL_TH[item.entityType]}</Badge>
                        <Badge tone={statusTone(item.currentStatus)}>{thLabel(item.currentStatus)}</Badge>
                        <span className="text-[11.5px] text-[#706C84]">กำหนด: {formatDate(item.dueOrDate)}</span>
                      </div>
                      <h2 className="text-[15.5px] font-bold text-[#28243A]">{item.title}</h2>
                      <p className="text-[12.5px] text-[#5E5A72]">{item.subtitle}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {requester && (
                        <div className="flex items-center gap-2 pr-2">
                          <Avatar name={requester.fullName} color={requester.avatarColor} size="xs" />
                          <span className="text-[12px] text-[#5E5A72]">{requester.nickname}</span>
                        </div>
                      )}
                      <Button size="sm" variant="outline" onClick={() => navigate(item.link)}>
                        เปิดต้นทาง <ExternalLink className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-3 border-t border-[#F1EEF7]">
                    <Input
                      value={comments[key] ?? ''}
                      onChange={(e) => setComments((prev) => ({ ...prev, [key]: e.target.value }))}
                      placeholder="ความเห็นหรือเหตุผลประกอบการพิจารณา (ไม่บังคับ)..."
                      disabled={!canApprove}
                      className="flex-1"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button size="sm" disabled={!canApprove} onClick={() => handleDecision(item, 'Approved')}>
                        <ThumbsUp className="w-3.5 h-3.5" /> อนุมัติ
                      </Button>
                      {item.entityType !== 'Leave' && (
                        <Button size="sm" variant="secondary" disabled={!canApprove} onClick={() => handleDecision(item, 'Revision Requested')}>
                          <RotateCcw className="w-3.5 h-3.5" /> ขอแก้ไข
                        </Button>
                      )}
                      <Button size="sm" variant="danger" disabled={!canApprove} onClick={() => handleDecision(item, 'Rejected')}>
                        <XCircle className="w-3.5 h-3.5" /> ไม่อนุมัติ
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === 'history' && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F8F6FD] border-b border-[#ECE9F3] flex items-center gap-2">
            <History className="w-4 h-4 text-[#402D7F]" />
            <span className="text-[14px] font-semibold">บันทึกประวัติการอนุมัติทั้งหมด</span>
          </div>
          <div className="divide-y divide-[#F1EEF7]">
            {visibleHistory.length === 0 ? (
              <p className="py-10 text-center text-[13px] text-[#706C84]">ยังไม่มีประวัติการอนุมัติ</p>
            ) : (
              visibleHistory.map((log) => (
                <div key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge tone="purple">{ENTITY_LABEL_TH[log.entityType]}</Badge>
                      <Badge tone={log.decision === 'Approved' ? 'success' : log.decision === 'Rejected' ? 'danger' : 'warning'}>
                        {DECISION_LABEL_TH[log.decision]}
                      </Badge>
                      <span className="text-[11px] text-[#706C84]">{log.createdAt}</span>
                    </div>
                    <p className="text-[13.5px] font-semibold text-[#28243A]">{log.entityTitle}</p>
                    <p className="text-[12px] text-[#5E5A72]">
                      ผู้พิจารณา: <strong>{log.reviewerName}</strong> · ความเห็น: "{log.comment}"
                    </p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => navigate(log.link)}>
                    เปิดรายการ <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </Card>
      )}
    </div>
  );
};
