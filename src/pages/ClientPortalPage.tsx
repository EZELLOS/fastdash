import React, { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ThumbsUp,
  RotateCcw,
  FileText,
  FolderKanban,
  Globe,
  ShieldCheck,
  Sparkles,
  Copy,
  Check,
  ArrowLeft,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { useAgency } from '@/store/AgencyContext';
import {
  Badge,
  Button,
  Card,
  Input,
  ProgressBar,
  Select,
  Tabs,
  ToastContainer,
  statusTone,
} from '@/components/ui';
import { formatDate, thLabel } from '@/lib/utils';
import { ArtworkPinCanvas } from '@/components/ArtworkPinCanvas';
import { triggerCelebration } from '@/lib/celebrate';
import type { ContentWorkflowStatus } from '@/types/agency';

const CONTENT_STAGES: { value: ContentWorkflowStatus; label: string; color: string }[] = [
  { value: 'Idea', label: 'ไอเดีย', color: '#A5A1B2' },
  { value: 'Planning', label: 'วางแผน', color: '#B39DF2' },
  { value: 'Writing', label: 'กำลังเขียน', color: '#402D7F' },
  { value: 'Reviewing', label: 'รอตรวจทาน', color: '#E9AC50' },
  { value: 'Designing', label: 'ออกแบบภาพ', color: '#E87586' },
  { value: 'Scheduled', label: 'ตั้งเวลาลง', color: '#6D9CEB' },
  { value: 'Published', label: 'เผยแพร่แล้ว', color: '#39B982' },
];

export const ClientPortalPage: React.FC = () => {
  const { clientId } = useParams<{ clientId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { db, submitClientPortalDecision, updateArtwork, updateContentItem, toasts, dismissToast, pushToast } = useAgency();

  const focusedArtId = searchParams.get('art');
  const focusedArtIdsParam = searchParams.get('arts');
  const focusedView = searchParams.get('view');
  const focusedSiteId = searchParams.get('site');
  const [tab, setTab] = useState<'review' | 'content' | 'projects' | 'websites'>('review');
  const [portalArticleTypeTab, setPortalArticleTypeTab] = useState<'All' | 'New' | 'Rewrite'>('All');
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  const [fullscreenArtId, setFullscreenArtId] = useState<string | null>(null);

  const client = db.clients.find((c) => c.id === clientId);

  const clientArtworks = useMemo(
    () => db.artworks.filter((a) => a.clientId === clientId),
    [db.artworks, clientId]
  );
  const clientTasks = useMemo(
    () => db.tasks.filter((t) => t.clientId === clientId),
    [db.tasks, clientId]
  );
  const clientProjects = useMemo(
    () => db.projects.filter((p) => p.clientId === clientId),
    [db.projects, clientId]
  );
  const clientWebsites = useMemo(
    () => db.websites.filter((w) => w.clientId === clientId),
    [db.websites, clientId]
  );
  const clientContent = useMemo(
    () => db.contentItems.filter((c) => c.clientId === clientId),
    [db.contentItems, clientId]
  );

  // Items awaiting client review/approval
  const pendingArtworks = useMemo(
    () => clientArtworks.filter((a) => a.status === 'Client Review' || a.status === 'Internal Review'),
    [clientArtworks]
  );
  const pendingTasks = useMemo(
    () => clientTasks.filter((t) => t.status === 'Pending Approval'),
    [clientTasks]
  );
  const totalPending = pendingArtworks.length + pendingTasks.length;

  // Annual article progress Pie Chart for this client
  const pieSummary = useMemo(() => {
    const annualTarget = clientWebsites.reduce((s, w) => s + (w.annualArticleTarget ?? 48), 0) || 48;
    const statusCounts = CONTENT_STAGES.map((st) => ({
      ...st,
      count: clientContent.filter((c) => c.status === st.value).length,
    }));
    const plannedCount = clientContent.length;
    const publishedCount = statusCounts.find((s) => s.value === 'Published')?.count ?? 0;
    const remaining = Math.max(0, annualTarget - plannedCount);
    const pct = annualTarget > 0 ? Math.min(100, Math.round((plannedCount / annualTarget) * 100)) : 0;
    const chartData = [
      ...statusCounts.filter((s) => s.count > 0).map((s) => ({ name: s.label, value: s.count, color: s.color })),
      ...(remaining > 0 ? [{ name: 'คงเหลือตามเป้ารายปี', value: remaining, color: '#ECE9F3' }] : []),
    ];
    return { annualTarget, statusCounts, plannedCount, publishedCount, remaining, pct, chartData };
  }, [clientWebsites, clientContent]);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    pushToast('คัดลอกลิงก์ Client Portal แล้ว', 'ส่งลิงก์นี้ให้ลูกค้าเปิดดูและอนุมัติงานได้ทันที', 'info');
    setTimeout(() => setCopied(false), 1800);
  };

  if (!client) {
    return (
      <div className="min-h-screen bg-ambient-mesh flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center space-y-4">
          <h1 className="text-[18px] font-bold text-[#28243A]">ไม่พบพอร์ทัลลูกค้านี้</h1>
          <p className="text-[13px] text-[#5E5A72]">ลิงก์อาจไม่ถูกต้องหรือลูกค้ารายนี้ถูกเก็บถาวรแล้ว</p>
          <Button variant="outline" onClick={() => navigate('/clients')}>
            <ArrowLeft className="w-4 h-4" /> กลับหน้าหลัก Fastflow
          </Button>
        </Card>
      </div>
    );
  }

  // =========================================================================
  // 1. INTERACTIVE CLIENT ARTICLE TABLE MODE (/portal/:clientId?view=content&site=:siteId)
  // =========================================================================
  if (focusedView === 'content') {
    const siteObj = focusedSiteId ? clientWebsites.find((w) => w.id === focusedSiteId) : null;
    const allSheetRows = focusedSiteId
      ? clientContent.filter((c) => c.websiteId === focusedSiteId)
      : clientContent;
    const sheetNewCount = allSheetRows.filter((c) => (c.articleType ?? 'New') === 'New').length;
    const sheetRewriteCount = allSheetRows.filter((c) => c.articleType === 'Rewrite').length;
    const sheetRows = allSheetRows.filter((c) => {
      const aType = c.articleType ?? 'New';
      return portalArticleTypeTab === 'All' || aType === portalArticleTypeTab;
    });

    const CLIENT_CONTENT_STATUSES: { value: ContentWorkflowStatus; label: string }[] = [
      { value: 'Planning', label: 'วางแผน' },
      { value: 'Writing', label: 'กำลังเขียน' },
      { value: 'Reviewing', label: 'รอลูกค้าตรวจ' },
      { value: 'Scheduled', label: 'อนุมัติแล้ว (พร้อมลง)' },
      { value: 'Published', label: 'เผยแพร่แล้ว' },
    ];

    return (
      <div className="min-h-screen bg-ambient-mesh">
        <header className="sticky top-0 z-30 liquid-glass border-b border-white/75">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {client.logoUrl ? (
                <img
                  src={client.logoUrl}
                  alt={client.brandName}
                  className="h-8 w-8 rounded-[9px] object-cover border border-[#ECE9F3] bg-white shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: client.logoColor }}
                  className="h-8 w-8 rounded-[9px] text-white font-bold text-[12px] flex items-center justify-center shrink-0"
                >
                  {client.brandName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#28243A] truncate">
                  {client.brandName} {siteObj ? `· ${siteObj.domain.domainName}` : ''}
                </p>
                <p className="text-[10.5px] text-[#5E5A72]">ตารางตรวจและอนุมัติบทความสำหรับลูกค้า</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                {copied ? <Check className="w-3.5 h-3.5 text-[#39B982]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSearchParams({}, { replace: true })}>
                ดูพอร์ทัลรวม
              </Button>
            </div>
          </div>
          {/* New vs Rewrite Sub-tabs in Focused Client Content View */}
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-2.5 flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'All', label: 'ทั้งหมด', count: allSheetRows.length },
                { id: 'New', label: 'บทความใหม่', count: sheetNewCount },
                { id: 'Rewrite', label: 'รีไรท์ (Rewrite)', count: sheetRewriteCount },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setPortalArticleTypeTab(st.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                  portalArticleTypeTab === st.id
                    ? 'bg-[#402D7F] text-white border-[#402D7F]'
                    : 'bg-white text-[#5E5A72] border-[#E4DFF2] hover:border-[#402D7F]/40'
                }`}
              >
                <span>{st.label}</span>
                <span className={`text-[10.5px] px-1.5 rounded-full ${portalArticleTypeTab === st.id ? 'bg-white/20 text-white' : 'bg-[#F3F0FA] text-[#5E5A72]'}`}>
                  {st.count}
                </span>
              </button>
            ))}
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <Card className="p-4 sm:p-5 bg-gradient-banner border-[#E7DFFC] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-[18px] sm:text-[20px] font-bold text-[#28243A]">
                ตารางบทความ · {client.brandName}
              </h1>
              <p className="text-[12.5px] text-[#5E5A72] mt-0.5">
                คลิกที่ชื่อบทความเพื่อเปิดอ่านลิงก์เอกสาร (Google Docs) และสามารถเปลี่ยนสถานะหรือกดอนุมัติในตารางได้ทันที
              </p>
            </div>
            <Badge tone="purple">ทั้งหมด {sheetRows.length} บทความ</Badge>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[720px]">
                <thead>
                  <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                    <th className="py-3 px-4 w-10">#</th>
                    <th className="py-3 px-4">หัวข้อบทความ &amp; ลิงก์เอกสาร</th>
                    <th className="py-3 px-4 w-36">คีย์เวิร์ด</th>
                    <th className="py-3 px-4 w-28">วันที่ลง</th>
                    <th className="py-3 px-4 w-48">สถานะ (ลูกค้าแก้ได้)</th>
                    <th className="py-3 px-4 w-36 text-right">อนุมัติไว</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                  {sheetRows.map((item, idx) => {
                    const isApprovedOrLive =
                      item.status === 'Scheduled' || item.status === 'Published';
                    return (
                      <tr key={item.id} className="hover:bg-[#F8F6FD]/60">
                        <td className="py-3 px-4 text-[#706C84] font-medium">{idx + 1}</td>
                        <td className="py-3 px-4 space-y-1">
                          <p className="font-semibold text-[#28243A] leading-snug">{item.topic}</p>
                          {item.articleUrl ? (
                            <a
                              href={item.articleUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EBF3FF] text-[#1A56DB] hover:bg-[#DBEAFE] text-[11.5px] font-medium transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[260px]">
                                {item.docTitle || 'เปิดอ่านเอกสารบทความ'}
                              </span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ) : (
                            <span className="text-[11px] text-[#706C84]">ยังไม่มีลิงก์เอกสารแนบ</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[12px] text-[#5E5A72]">
                          {item.targetKeyword || '—'}
                        </td>
                        <td className="py-3 px-4 text-[12px] text-[#5E5A72] whitespace-nowrap">
                          {item.publishDate ? formatDate(item.publishDate) : '—'}
                        </td>
                        <td className="py-3 px-4">
                          <Select
                            value={item.status}
                            onChange={(e) => {
                              const nextSt = e.target.value as ContentWorkflowStatus;
                              updateContentItem(item.id, { status: nextSt });
                              if (nextSt === 'Scheduled' || nextSt === 'Published') {
                                triggerCelebration();
                              }
                              pushToast('อัปเดตสถานะบทความแล้ว', item.topic);
                            }}
                            className="h-8 text-[12px] bg-white"
                          >
                            {CLIENT_CONTENT_STATUSES.map((st) => (
                              <option key={st.value} value={st.value}>
                                {st.label}
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isApprovedOrLive ? (
                            <Badge tone="success">
                              <CheckCircle2 className="w-3 h-3" /> อนุมัติแล้ว
                            </Badge>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => {
                                updateContentItem(item.id, { status: 'Scheduled' });
                                triggerCelebration();
                                pushToast('อนุมัติบทความแล้ว', item.topic);
                              }}
                            >
                              <ThumbsUp className="w-3 h-3" /> อนุมัติ
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {sheetRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#706C84]">
                        ยังไม่มีบทความในตารางนี้
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <footer className="text-center text-[11.5px] text-[#706C84] py-2">
            Fastflow Client Content Sheet · {client.brandName}
          </footer>
        </main>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  // =========================================================================
  // 2. FOCUSED SINGLE OR MULTI-SELECTED ARTWORKS MODE (?art=id or ?arts=id1,id2)
  // =========================================================================
  const selectedIdsList = focusedArtIdsParam
    ? focusedArtIdsParam.split(',').map((s) => s.trim()).filter(Boolean)
    : focusedArtId
    ? [focusedArtId]
    : [];
  const selectedArtworks =
    selectedIdsList.length > 0
      ? clientArtworks.filter((a) => selectedIdsList.includes(a.id))
      : [];

  if (selectedArtworks.length > 0) {
    return (
      <div className="min-h-screen bg-ambient-mesh">
        <header className="sticky top-0 z-30 liquid-glass border-b border-white/75">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {client.logoUrl ? (
                <img
                  src={client.logoUrl}
                  alt={client.brandName}
                  className="h-8 w-8 rounded-[9px] object-cover border border-[#ECE9F3] bg-white shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: client.logoColor }}
                  className="h-8 w-8 rounded-[9px] text-white font-bold text-[12px] flex items-center justify-center shrink-0"
                >
                  {client.brandName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#28243A] truncate">{client.brandName}</p>
                <p className="text-[10.5px] text-[#5E5A72]">
                  ตรวจและอนุมัติงานกราฟิก ({selectedArtworks.length} ชิ้นงาน)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                {copied ? <Check className="w-3.5 h-3.5 text-[#39B982]" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSearchParams({}, { replace: true })}>
                ดูงานทั้งหมด
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {selectedArtworks.map((focusedArtwork) => {
            const key = `art-${focusedArtwork.id}`;
            const isAlreadyApproved =
              focusedArtwork.status === 'Approved' || focusedArtwork.status === 'Completed';
            return (
              <Card key={focusedArtwork.id} className="overflow-hidden">
                <div className="p-4 sm:p-5 border-b border-[#F1EEF7] flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h1 className="text-[17px] sm:text-[19px] font-bold text-[#28243A] leading-snug">
                      {focusedArtwork.name}
                    </h1>
                    <p className="text-[12px] text-[#5E5A72] mt-0.5">
                      {focusedArtwork.artworkType} · {focusedArtwork.dimensions} · กำหนดส่ง{' '}
                      {formatDate(focusedArtwork.deadline)}
                    </p>
                  </div>
                  <Badge tone={isAlreadyApproved ? 'success' : 'purple'}>
                    {thLabel(focusedArtwork.status)}
                  </Badge>
                </div>

                <div className="p-4 sm:p-5 bg-[#F8F6FD] border-b border-[#ECE9F3]">
                  {focusedArtwork.imageUrl ? (
                    <ArtworkPinCanvas
                      imageUrl={focusedArtwork.imageUrl}
                      alt={focusedArtwork.name}
                      pins={focusedArtwork.pinComments ?? []}
                      authorName={`${client.brandName} (ลูกค้า)`}
                      onChangePins={(nextPins) => {
                        updateArtwork(focusedArtwork.id, { pinComments: nextPins });
                        pushToast('บันทึกหมุดจุดแก้แล้ว', 'ทีมดีไซเนอร์จะเห็นจุดที่คุณปักไว้ทันที');
                      }}
                      onOpenFullscreen={() => setFullscreenArtId(focusedArtwork.id)}
                      boxHeightClass="h-72 sm:h-96"
                    />
                  ) : (
                    <div
                      style={{ background: focusedArtwork.previewGradient }}
                      className="h-56 rounded-[12px] p-6 text-white flex flex-col justify-between"
                    >
                      <span className="text-[11px] bg-white/20 px-2.5 py-0.5 rounded-full w-fit">
                        ยังไม่ได้อัปโหลดภาพตัวอย่าง
                      </span>
                      <h2 className="text-[20px] font-bold">{focusedArtwork.name}</h2>
                    </div>
                  )}
                </div>

                <div className="p-4 sm:p-5 space-y-4">
                  {focusedArtwork.textDesign?.trim() && (
                    <div className="p-3.5 rounded-[11px] bg-[#F8F6FD] border border-[#ECE9F3] space-y-1">
                      <p className="text-[11.5px] font-semibold text-[#402D7F]">
                        ข้อความบนภาพ (Text Design)
                      </p>
                      <p className="text-[13px] text-[#28243A] whitespace-pre-wrap leading-relaxed">
                        {focusedArtwork.textDesign}
                      </p>
                    </div>
                  )}

                  {focusedArtwork.description?.trim() && (
                    <p className="text-[13px] text-[#5E5A72] leading-relaxed">
                      {focusedArtwork.description}
                    </p>
                  )}

                  {isAlreadyApproved ? (
                    <div className="p-3.5 rounded-[12px] bg-[#E6F7EF] border border-[#C6EBD7] flex items-center gap-2.5 text-[#177A4D]">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <div>
                        <p className="text-[13.5px] font-bold">อนุมัติงานชิ้นนี้เรียบร้อยแล้ว</p>
                        <p className="text-[12px]">ขอบคุณครับ ทีมงานจะดำเนินการขั้นตอนถัดไปทันที</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-2 border-t border-[#F1EEF7]">
                      <p className="text-[12px] text-[#5E5A72]">
                        แตะบนรูปด้านบนเพื่อปักหมุดจุดแก้ หรือพิมพ์ความคิดเห็นเพิ่มเติมด้านล่างได้เลยครับ
                      </p>
                      <Input
                        value={feedbackMap[key] ?? ''}
                        onChange={(e) =>
                          setFeedbackMap((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder="พิมพ์ความคิดเห็น หรือจุดที่ต้องการให้แก้ไขเพิ่มเติม..."
                      />
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            const openPins = (focusedArtwork.pinComments ?? []).filter(
                              (p) => !p.resolved
                            );
                            const note =
                              feedbackMap[key]?.trim() ||
                              (openPins.length > 0
                                ? `ปักหมุดจุดแก้บนภาพ ${openPins.length} จุด: ${openPins
                                    .map((p, i) => `#${i + 1} ${p.comment}`)
                                    .join(' | ')}`
                                : '');
                            if (!note) {
                              pushToast(
                                'กรุณาปักหมุดบนภาพหรือพิมพ์จุดที่ต้องการแก้ไข',
                                undefined,
                                'warning'
                              );
                              return;
                            }
                            submitClientPortalDecision(
                              client.id,
                              'Artwork',
                              focusedArtwork.id,
                              'Revision Requested',
                              note
                            );
                            setFeedbackMap((prev) => ({ ...prev, [key]: '' }));
                          }}
                        >
                          <RotateCcw className="w-4 h-4" /> ส่งจุดแก้ไข
                        </Button>
                        <Button
                          onClick={() => {
                            submitClientPortalDecision(
                              client.id,
                              'Artwork',
                              focusedArtwork.id,
                              'Approved',
                              feedbackMap[key] ?? ''
                            );
                            triggerCelebration();
                            setFeedbackMap((prev) => ({ ...prev, [key]: '' }));
                          }}
                        >
                          <ThumbsUp className="w-4 h-4" /> อนุมัติงานนี้
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}

          <footer className="text-center text-[11.5px] text-[#706C84] py-2">
            Fastflow Client Review · {client.brandName}
          </footer>
        </main>

        {fullscreenArtId && (() => {
          const fsArt = selectedArtworks.find((a) => a.id === fullscreenArtId);
          if (!fsArt?.imageUrl) return null;
          return (
            <div
              onClick={() => setFullscreenArtId(null)}
              className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-6 overflow-y-auto"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-6xl bg-white rounded-[18px] p-3.5 sm:p-5 shadow-2xl space-y-3 max-h-[94dvh] overflow-y-auto"
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1EEF7]">
                  <div className="min-w-0">
                    <h3 className="text-[14.5px] font-bold text-[#28243A] truncate">{fsArt.name}</h3>
                    <p className="text-[11px] text-[#5E5A72]">
                      แตะบนรูปเพื่อปักหมุดจุดแก้ · ถ่าง 2 นิ้วหรือหมุนลูกกลิ้งเพื่อซูม
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setFullscreenArtId(null)}>
                    ปิด
                  </Button>
                </div>
                <ArtworkPinCanvas
                  imageUrl={fsArt.imageUrl}
                  alt={fsArt.name}
                  pins={fsArt.pinComments ?? []}
                  authorName={`${client.brandName} (ลูกค้า)`}
                  onChangePins={(nextPins) => updateArtwork(fsArt.id, { pinComments: nextPins })}
                  studioLayout={true}
                />
              </div>
            </div>
          );
        })()}

        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ambient-mesh text-[#28243A] flex flex-col">
      {/* Clean Client-Facing Liquid Glass Header (No internal sidebar!) */}
      <header className="sticky top-0 z-20 liquid-glass border-b border-white/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {client.logoUrl ? (
              <img
                src={client.logoUrl}
                alt={client.brandName}
                className="h-10 w-10 rounded-[11px] object-cover border border-white bg-white shadow-xs shrink-0"
              />
            ) : (
              <div
                style={{ backgroundColor: client.logoColor }}
                className="h-10 w-10 rounded-[11px] text-white font-bold text-[14px] flex items-center justify-center shrink-0 shadow-xs"
              >
                {client.brandName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[16px] font-bold text-[#28243A] truncate">{client.brandName}</h1>
                <Badge tone="purple" className="hidden sm:inline-flex">
                  <Sparkles className="w-3 h-3" /> Client Portal
                </Badge>
              </div>
              <p className="text-[11.5px] text-[#5E5A72] truncate">{client.companyName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="outline"
              aria-label={copied ? 'คัดลอกลิงก์พอร์ทัลแล้ว' : 'คัดลอกลิงก์แชร์พอร์ทัล'}
              onClick={handleCopyLink}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#39B982]" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์แชร์'}</span>
            </Button>
            <Button
              size="sm"
              variant="ghost"
              aria-label="กลับหน้าข้อมูลลูกค้า Fastflow"
              onClick={() => navigate(`/clients/${client.id}`)}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden md:inline">กลับหลังบ้าน</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Client Workspace */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Welcome Hero */}
        <div className="rounded-[18px] bg-gradient-banner border border-white/85 p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[12px] font-semibold text-[#402D7F]">ยินดีต้อนรับ, {client.contactPerson}</p>
            <h2 className="text-[22px] font-bold text-[#28243A]">
              พื้นที่ติดตามงานและอนุมัติผลงาน — {client.brandName}
            </h2>
            <p className="text-[13px] text-[#5E5A72]">
              ตรวจสอบและกดอนุมัติงานกราฟิก อ่านบทความ Google Docs และติดตามความคืบหน้าโปรเจกต์ได้แบบเรียลไทม์
            </p>
          </div>
          <div className="flex items-center gap-3 bg-white/85 px-4 py-3 rounded-[14px] border border-white shrink-0">
            <div className="text-center px-2">
              <p className="text-[20px] font-bold text-[#402D7F] leading-none">{totalPending}</p>
              <p className="text-[11px] text-[#5E5A72] mt-1">รอตรวจอนุมัติ</p>
            </div>
            <div className="h-8 w-px bg-[#ECE9F3]" />
            <div className="text-center px-2">
              <p className="text-[20px] font-bold text-[#39B982] leading-none">{pieSummary.publishedCount}</p>
              <p className="text-[11px] text-[#5E5A72] mt-1">บทความลงแล้ว</p>
            </div>
            <div className="h-8 w-px bg-[#ECE9F3]" />
            <div className="text-center px-2">
              <p className="text-[20px] font-bold text-[#28243A] leading-none">{clientProjects.length}</p>
              <p className="text-[11px] text-[#5E5A72] mt-1">โปรเจกต์</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <Tabs
          active={tab}
          onChange={(id) => setTab(id as typeof tab)}
          tabs={[
            { id: 'review', label: 'งานรอตรวจอนุมัติ', count: totalPending },
            { id: 'content', label: 'แพลนบทความรายปี', count: clientContent.length },
            { id: 'projects', label: 'ความคืบหน้าโปรเจกต์', count: clientProjects.length },
            { id: 'websites', label: 'สถานะเว็บไซต์', count: clientWebsites.length },
          ]}
        />

        {/* TAB 1: CLIENT REVIEW & APPROVAL */}
        {tab === 'review' && (
          <div className="space-y-4">
            {totalPending === 0 ? (
              <Card className="p-12 text-center space-y-2">
                <CheckCircle2 className="w-11 h-11 text-[#39B982] mx-auto" />
                <h3 className="text-[16px] font-bold text-[#28243A]">ไม่มีงานค้างรอตรวจสอบ</h3>
                <p className="text-[13px] text-[#5E5A72]">
                  ขอบคุณครับ! ผลงานทุกรายการของ {client.brandName} ได้รับการตรวจสอบครบถ้วนแล้ว
                </p>
              </Card>
            ) : (
              <>
                {pendingArtworks.map((art) => {
                  const key = `art-${art.id}`;
                  return (
                    <Card key={key} className="overflow-hidden">
                      <div className="grid grid-cols-1 lg:grid-cols-12">
                        {art.imageUrl ? (
                          <div className="lg:col-span-5 p-4 bg-[#F8F6FD] border-b lg:border-b-0 lg:border-r border-[#ECE9F3]">
                            <ArtworkPinCanvas
                              imageUrl={art.imageUrl}
                              alt={art.name}
                              pins={art.pinComments ?? []}
                              authorName={`${client.brandName} (ลูกค้า)`}
                              onChangePins={(nextPins) => {
                                updateArtwork(art.id, { pinComments: nextPins });
                                pushToast('บันทึกหมุดจุดแก้แล้ว', 'ทีมดีไซเนอร์จะเห็นจุดที่คุณปักไว้ทันที');
                              }}
                              onOpenFullscreen={() => setFullscreenArtId(art.id)}
                              boxHeightClass="h-64"
                            />
                          </div>
                        ) : (
                          <div
                            style={{ background: art.previewGradient }}
                            className="lg:col-span-4 p-6 text-white flex flex-col justify-between min-h-[180px]"
                          >
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-medium">
                                งานกราฟิก
                              </span>
                              <span className="text-[11px] bg-black/20 px-2 py-0.5 rounded">
                                แก้ไข {art.usedRevisions}/{art.revisionQuota} ครั้ง
                              </span>
                            </div>
                            <div>
                              <p className="text-[11px] text-white/80">{art.artworkType} · {art.dimensions}</p>
                              <h3 className="text-[18px] font-bold leading-snug mt-0.5">{art.name}</h3>
                            </div>
                          </div>
                        )}

                        <div className={`${art.imageUrl ? 'lg:col-span-7' : 'lg:col-span-8'} p-5 flex flex-col justify-between gap-4`}>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <Badge tone="purple">{thLabel(art.status)}</Badge>
                              <span className="text-[12px] text-[#5E5A72] flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" /> กำหนดส่ง {formatDate(art.deadline)}
                              </span>
                            </div>
                            <p className="text-[13.5px] text-[#28243A] leading-relaxed">{art.description}</p>
                            {art.revisions.length > 0 && (
                              <p className="text-[12px] text-[#5E5A72] bg-[#F8F6FD] p-2.5 rounded-lg">
                                <strong>อัปเดตล่าสุด ({art.revisions[art.revisions.length - 1].version}):</strong>{' '}
                                {art.revisions[art.revisions.length - 1].notes}
                              </p>
                            )}
                          </div>

                          <div className="space-y-2.5 pt-3 border-t border-[#F1EEF7]">
                            <Input
                              value={feedbackMap[key] ?? ''}
                              onChange={(e) => setFeedbackMap((prev) => ({ ...prev, [key]: e.target.value }))}
                              placeholder="พิมพ์ความคิดเห็น หรือระบุจุดที่ต้องการให้แก้ไข..."
                            />
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  const note = feedbackMap[key]?.trim();
                                  if (!note) {
                                    pushToast('กรุณาระบุจุดที่ต้องการแก้ไข', 'พิมพ์รายละเอียดในช่องด้านบนก่อนส่งครับ', 'warning');
                                    return;
                                  }
                                  submitClientPortalDecision(client.id, 'Artwork', art.id, 'Revision Requested', note);
                                  setFeedbackMap((prev) => ({ ...prev, [key]: '' }));
                                }}
                              >
                                <RotateCcw className="w-4 h-4" /> ส่งจุดแก้ไข
                              </Button>
                              <Button
                                onClick={() => {
                                  submitClientPortalDecision(
                                    client.id,
                                    'Artwork',
                                    art.id,
                                    'Approved',
                                    feedbackMap[key] ?? ''
                                  );
                                  triggerCelebration();
                                  setFeedbackMap((prev) => ({ ...prev, [key]: '' }));
                                }}
                              >
                                <ThumbsUp className="w-4 h-4" /> อนุมัติงานนี้
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}

                {pendingTasks.map((task) => {
                  const key = `tsk-${task.id}`;
                  return (
                    <Card key={key} className="p-5 space-y-4">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge tone="info">งานส่งมอบ (Deliverable)</Badge>
                            <Badge tone="purple">{thLabel(task.department)}</Badge>
                          </div>
                          <h3 className="text-[16px] font-bold text-[#28243A] mt-1.5">{task.title}</h3>
                          <p className="text-[13px] text-[#5E5A72] mt-1">{task.description}</p>
                        </div>
                        <span className="text-[12px] text-[#5E5A72]">กำหนดส่ง {formatDate(task.deadline)}</span>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#F1EEF7]">
                        <Input
                          value={feedbackMap[key] ?? ''}
                          onChange={(e) => setFeedbackMap((prev) => ({ ...prev, [key]: e.target.value }))}
                          placeholder="ความเห็นหรือจุดที่ต้องการให้ปรับเพิ่มเติม..."
                          className="flex-1"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            variant="outline"
                            onClick={() => {
                              const note = feedbackMap[key]?.trim();
                              if (!note) {
                                pushToast('กรุณาระบุจุดที่ต้องการแก้ไข', undefined, 'warning');
                                return;
                              }
                              submitClientPortalDecision(client.id, 'Task', task.id, 'Revision Requested', note);
                              setFeedbackMap((prev) => ({ ...prev, [key]: '' }));
                            }}
                          >
                            <RotateCcw className="w-4 h-4" /> ขอแก้ไข
                          </Button>
                          <Button
                            onClick={() => {
                              submitClientPortalDecision(client.id, 'Task', task.id, 'Approved', feedbackMap[key] ?? '');
                              setFeedbackMap((prev) => ({ ...prev, [key]: '' }));
                            }}
                          >
                            <ThumbsUp className="w-4 h-4" /> อนุมัติผ่าน
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </>
            )}
          </div>
        )}

        {/* TAB 2: ANNUAL CONTENT PLAN & GOOGLE DOCS */}
        {tab === 'content' && (
          <div className="space-y-5">
            <Card className="p-5 flex flex-col md:flex-row items-center gap-6">
              <div className="relative w-40 h-40 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieSummary.chartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={70}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {pieSummary.chartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #ECE9F3', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[20px] font-bold text-[#28243A] leading-none">{pieSummary.pct}%</span>
                  <span className="text-[11px] text-[#5E5A72] mt-1">เป้ารายปี</span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-3">
                <div>
                  <h3 className="text-[16px] font-bold text-[#28243A]">ความคืบหน้าบทความรายปี</h3>
                  <p className="text-[12.5px] text-[#5E5A72]">
                    ดำเนินการแล้ว <strong>{pieSummary.plannedCount}</strong> จากเป้าหมาย{' '}
                    <strong>{pieSummary.annualTarget} เรื่อง/ปี</strong> (เผยแพร่แล้ว {pieSummary.publishedCount} เรื่อง)
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {pieSummary.statusCounts.map((st) => (
                    <div key={st.value} className="p-2.5 rounded-[10px] bg-[#F8F6FD] border border-[#ECE9F3] flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                        {st.label}
                      </span>
                      <strong className="text-[#28243A]">{st.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            <Card className="overflow-hidden">
              <div className="px-4 py-2.5 bg-[#FAF8FE] border-b border-[#ECE9F3] flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'All', label: 'ทั้งหมด', count: clientContent.length },
                    { id: 'New', label: 'บทความใหม่', count: clientContent.filter((c) => (c.articleType ?? 'New') === 'New').length },
                    { id: 'Rewrite', label: 'รีไรท์ (Rewrite)', count: clientContent.filter((c) => c.articleType === 'Rewrite').length },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setPortalArticleTypeTab(st.id)}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                      portalArticleTypeTab === st.id
                        ? 'bg-[#402D7F] text-white border-[#402D7F]'
                        : 'bg-white text-[#5E5A72] border-[#E4DFF2] hover:border-[#402D7F]/40'
                    }`}
                  >
                    <span>{st.label}</span>
                    <span className={`text-[10.5px] px-1.5 rounded-full ${portalArticleTypeTab === st.id ? 'bg-white/20 text-white' : 'bg-[#F3F0FA] text-[#5E5A72]'}`}>
                      {st.count}
                    </span>
                  </button>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#312166] text-white text-[12px] font-semibold">
                      <th className="py-2.5 px-3 text-center w-12">No</th>
                      <th className="py-2.5 px-4">หัวข้อบทความ (Titles)</th>
                      <th className="py-2.5 px-4">เอกสาร / ลิงก์บทความ (Articles)</th>
                      <th className="py-2.5 px-4">สถานะ</th>
                      <th className="py-2.5 px-4">กำหนดเผยแพร่</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECE9F3] text-[13px] bg-white">
                    {clientContent
                      .filter((c) => portalArticleTypeTab === 'All' || (c.articleType ?? 'New') === portalArticleTypeTab)
                      .map((item, idx) => (
                      <tr key={item.id} className="hover:bg-[#FAF8FF]">
                        <td className="py-3 px-3 text-center text-[#5E5A72]">{idx + 1}</td>
                        <td className="py-3 px-4 font-medium text-[#28243A]">{item.topic}</td>
                        <td className="py-3 px-4">
                          {item.articleUrl || item.docTitle ? (
                            <a
                              href={item.articleUrl || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F1F3F9] hover:bg-[#E7DFFC] border border-[#DFE3EE] text-[12px] text-[#28243A] max-w-xs"
                            >
                              <span className="h-4 w-4 rounded-[4px] bg-[#4285F4] text-white inline-flex items-center justify-center shrink-0">
                                <FileText className="w-2.5 h-2.5" />
                              </span>
                              <span className="truncate font-medium">{item.docTitle || item.articleUrl}</span>
                            </a>
                          ) : (
                            <span className="text-[12px] text-[#706C84]">อยู่ระหว่างจัดทำ</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge tone={statusTone(item.status)}>{thLabel(item.status)}</Badge>
                        </td>
                        <td className="py-3 px-4 text-[#5E5A72]">{formatDate(item.publishDate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* TAB 3: PROJECTS PROGRESS (NO INTERNAL BUDGET EXPOSED) */}
        {tab === 'projects' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clientProjects.map((p) => (
              <Card key={p.id} className="p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11.5px] font-semibold text-[#402D7F] flex items-center gap-1">
                      <FolderKanban className="w-3.5 h-3.5" /> {p.projectType}
                    </span>
                    <h3 className="text-[16px] font-bold text-[#28243A] mt-0.5">{p.name}</h3>
                  </div>
                  <Badge tone={statusTone(p.status)}>{thLabel(p.status)}</Badge>
                </div>
                <p className="text-[13px] text-[#5E5A72]">{p.description}</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[12px]">
                    <span className="text-[#5E5A72]">ความคืบหน้าโดยรวม</span>
                    <strong className="text-[#312166]">{p.progress}%</strong>
                  </div>
                  <ProgressBar value={p.progress} />
                </div>
                <p className="text-[11.5px] text-[#706C84] pt-2 border-t border-[#F1EEF7]">
                  ระยะเวลาโครงการ: {formatDate(p.startDate)} → {formatDate(p.endDate)}
                </p>
              </Card>
            ))}
          </div>
        )}

        {/* TAB 4: WEBSITE HEALTH (NO INTERNAL SERVER IP OR HOSTING COST EXPOSED) */}
        {tab === 'websites' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {clientWebsites.map((w) => (
              <Card key={w.id} className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-bold text-[#28243A] flex items-center gap-1.5">
                      <Globe className="w-4 h-4 text-[#402D7F]" /> {w.name}
                    </h3>
                    <a href={w.url} target="_blank" rel="noreferrer" className="text-[12.5px] text-[#402D7F] hover:underline inline-flex items-center gap-1 mt-0.5">
                      {w.url} <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <Badge tone={statusTone(w.health)}>{thLabel(w.health)}</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">Uptime</p>
                    <p className="text-[16px] font-bold text-[#39B982]">{w.monitor.uptimePercent}%</p>
                  </div>
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">ความปลอดภัย</p>
                    <p className="text-[16px] font-bold text-[#28243A]">{w.maintenance.securityScore}/100</p>
                  </div>
                  <div className="p-3 rounded-[11px] bg-[#F8F6FD]">
                    <p className="text-[11px] text-[#5E5A72]">ความเร็ว</p>
                    <p className="text-[16px] font-bold text-[#312166]">{w.maintenance.performanceScore}/100</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[12px] text-[#5E5A72] pt-2 border-t border-[#F1EEF7]">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#39B982]" /> ตรวจเช็กล่าสุด: {formatDate(w.maintenance.lastInspection)}
                  </span>
                  <span>SSL ถึง {formatDate(w.monitor.sslValidUntil)}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Subtle Branded Footer */}
      <footer className="py-5 text-center text-[11.5px] text-[#706C84] flex items-center justify-center gap-2">
        <span>Powered by</span>
        <img src="/logo.png" alt="Fastclick" className="h-4 w-auto object-contain opacity-80" />
        <span>· Fastflow</span>
      </footer>

      {/* Fullscreen Pin Studio for Mobile & Desktop Clients */}
      {fullscreenArtId && (() => {
        const fsArt = clientArtworks.find((a) => a.id === fullscreenArtId);
        if (!fsArt?.imageUrl) return null;
        return (
          <div
            onClick={() => setFullscreenArtId(null)}
            className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-6 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-6xl bg-white rounded-[18px] p-3.5 sm:p-5 shadow-2xl space-y-3 max-h-[94dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1EEF7]">
                <div className="min-w-0">
                  <h3 className="text-[14.5px] font-bold text-[#28243A] truncate">{fsArt.name}</h3>
                  <p className="text-[11px] text-[#5E5A72]">
                    แตะบนรูปเพื่อปักหมุดจุดแก้ · ถ่าง 2 นิ้วหรือหมุนลูกกลิ้งเพื่อซูม
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setFullscreenArtId(null)}>
                  ปิด
                </Button>
              </div>
              <ArtworkPinCanvas
                imageUrl={fsArt.imageUrl}
                alt={fsArt.name}
                pins={fsArt.pinComments ?? []}
                authorName={`${client.brandName} (ลูกค้า)`}
                onChangePins={(nextPins) => updateArtwork(fsArt.id, { pinComments: nextPins })}
                studioLayout={true}
              />
            </div>
          </div>
        );
      })()}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
