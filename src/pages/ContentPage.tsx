import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Calendar as CalendarIcon,
  AlertTriangle,
  Globe,
  Table2,
  Trash2,
  Download,
  CopyPlus,
  FileText,
  Columns3,
  X,
  Link2,
  BarChart3,
  Pencil,
  MoreHorizontal,
  Settings2,
  Upload,
  ArrowLeft,
  ArrowUpRight,
  Share2,
  ClipboardPaste,
  Sparkles,
} from 'lucide-react';
import { ArticleSeoModal } from '@/components/ArticleSeoModal';
import { LiveUrlAuditModal } from '@/components/LiveUrlAuditModal';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAgency } from '@/store/AgencyContext';
import {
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
  statusTone,
} from '@/components/ui';
import type { ContentItem, ContentWorkflowStatus } from '@/types/agency';
import { cn, formatDate } from '@/lib/utils';

const WORKFLOW_STAGES: { value: ContentWorkflowStatus; label: string; color: string; pillClass: string }[] = [
  { value: 'Idea', label: 'ไอเดีย', color: '#A5A1B2', pillClass: 'bg-[#F3F0FA] text-[#5E5A72] border-[#DCD6EB]' },
  { value: 'Planning', label: 'วางแผน', color: '#B39DF2', pillClass: 'bg-[#F2EDFC] text-[#312166] border-[#D8CBF8]' },
  { value: 'Writing', label: 'กำลังเขียน', color: '#402D7F', pillClass: 'bg-[#402D7F]/12 text-[#312166] border-[#402D7F]/30' },
  { value: 'Reviewing', label: 'รอตรวจทาน', color: '#E9AC50', pillClass: 'bg-[#E9AC50]/15 text-[#B57B1F] border-[#E9AC50]/35' },
  { value: 'Designing', label: 'ออกแบบภาพ', color: '#E87586', pillClass: 'bg-[#E87586]/14 text-[#C94B5F] border-[#E87586]/30' },
  { value: 'Scheduled', label: 'ตั้งเวลาลง', color: '#6D9CEB', pillClass: 'bg-[#6D9CEB]/14 text-[#3A6EC4] border-[#6D9CEB]/30' },
  { value: 'Published', label: 'เผยแพร่แล้ว', color: '#39B982', pillClass: 'bg-[#39B982]/14 text-[#238E60] border-[#39B982]/30' },
];

const STATUS_LABEL_TH: Record<ContentWorkflowStatus, string> = {
  Idea: 'ไอเดีย',
  Planning: 'วางแผน',
  Writing: 'กำลังเขียน',
  Reviewing: 'รอตรวจทาน',
  Designing: 'ออกแบบภาพ',
  Scheduled: 'ตั้งเวลาลง',
  Published: 'เผยแพร่แล้ว',
};

export const ContentPage: React.FC = () => {
  const {
    db,
    canAccessClient,
    addContentItem,
    updateContentItem,
    deleteContentItem,
    addSheetColumn,
    deleteSheetColumn,
    addWebsite,
    updateWebsite,
    updateClient,
    pushToast,
  } = useAgency();

  const { websiteId: routeWebsiteId } = useParams<{ websiteId?: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isDetailView = Boolean(routeWebsiteId);
  const selectedWebsiteId = routeWebsiteId === 'all' ? 'All' : routeWebsiteId ?? 'All';

  const [tab, setTab] = useState<'sheet' | 'seo_aeo' | 'calendar'>('sheet');
  const [articleTypeTab, setArticleTypeTab] = useState<'All' | 'New' | 'Rewrite'>('All');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Bulk Paste modal
  const [bulkPasteOpen, setBulkPasteOpen] = useState(false);
  const [bulkPasteText, setBulkPasteText] = useState('');
  const [bulkPasteType, setBulkPasteType] = useState<'New' | 'Rewrite'>('New');

  // Rank Math-style SEO / AEO Analyzer modal
  const [seoItemId, setSeoItemId] = useState<string | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditInitialUrl, setAuditInitialUrl] = useState('');

  // Add Row quick input
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDocUrl, setQuickDocUrl] = useState('');

  // Add Column modal
  const [colModalOpen, setColModalOpen] = useState(false);
  const [newColLabel, setNewColLabel] = useState('');

  // Edit Article / Google Docs chip modal
  const [editingDocItem, setEditingDocItem] = useState<ContentItem | null>(null);
  const [docTitleInput, setDocTitleInput] = useState('');
  const [docUrlInput, setDocUrlInput] = useState('');

  // Per-brand settings modal (triggered by "..." on each brand card or detail header)
  const [brandSettingsSiteId, setBrandSettingsSiteId] = useState<string | null>(null);
  const [bsName, setBsName] = useState('');
  const [bsDomain, setBsDomain] = useState('');
  const [bsAnnualTarget, setBsAnnualTarget] = useState(48);
  const [bsLogoUrl, setBsLogoUrl] = useState('');

  // Create new AEO / SEO content brand modal (independent from Website Maintenance)
  const [addBrandOpen, setAddBrandOpen] = useState(false);
  const [newBrandClientId, setNewBrandClientId] = useState(db.clients[0]?.id ?? '');
  const [newBrandName, setNewBrandName] = useState('');
  const [newBrandUrl, setNewBrandUrl] = useState('https://');
  const [newBrandTarget, setNewBrandTarget] = useState(48);
  const [newAlsoManageWebsite, setNewAlsoManageWebsite] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setTab('sheet');
      setSearchParams({}, { replace: true });
      if (!routeWebsiteId && db.websites[0]) {
        navigate(`/content/${db.websites[0].id}`, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, routeWebsiteId, db.websites, navigate]);

  const openBrandSettings = (siteId: string) => {
    const site = db.websites.find((w) => w.id === siteId);
    if (!site) return;
    const client = db.clients.find((c) => c.id === site.clientId);
    setBrandSettingsSiteId(site.id);
    setBsName(site.name);
    setBsDomain(site.domain.domainName);
    setBsAnnualTarget(site.annualArticleTarget ?? 48);
    setBsLogoUrl(client?.logoUrl ?? '');
  };

  const handleLogoFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result;
      if (typeof result === 'string') setBsLogoUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const saveBrandSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandSettingsSiteId) return;
    const site = db.websites.find((w) => w.id === brandSettingsSiteId);
    if (!site) return;
    updateWebsite(site.id, {
      name: bsName.trim() || site.name,
      url: bsDomain.startsWith('http') ? bsDomain : `https://${bsDomain}`,
      domain: { ...site.domain, domainName: bsDomain.replace(/^https?:\/\//, '').replace(/\/.*$/, '') },
      annualArticleTarget: Math.max(1, Number(bsAnnualTarget) || 1),
    });
    if (site.clientId) {
      updateClient(site.clientId, { logoUrl: bsLogoUrl.trim() || undefined });
    }
    setBrandSettingsSiteId(null);
    pushToast('บันทึกการตั้งค่าแบรนด์แล้ว', `${bsName} (เป้ารายปี ${bsAnnualTarget} เรื่อง/ปี)`);
  };

  const activeWebsite = useMemo(
    () => (selectedWebsiteId === 'All' ? null : db.websites.find((w) => w.id === selectedWebsiteId) ?? null),
    [selectedWebsiteId, db.websites]
  );

  const activeClient = useMemo(
    () => (activeWebsite ? db.clients.find((c) => c.id === activeWebsite.clientId) ?? null : null),
    [activeWebsite, db.clients]
  );

  const currentColumns = useMemo(() => {
    if (selectedWebsiteId === 'All') {
      return [
        { id: 'col-kw', label: 'คีย์เวิร์ดหลัก' },
        { id: 'col-status', label: 'สถานะ' },
        { id: 'col-date', label: 'วันที่ลง' },
      ];
    }
    return db.websiteSheetColumns?.[selectedWebsiteId] ?? [
      { id: 'col-kw', label: 'คีย์เวิร์ดหลัก' },
      { id: 'col-status', label: 'สถานะ' },
      { id: 'col-date', label: 'วันที่ลง' },
    ];
  }, [selectedWebsiteId, db.websiteSheetColumns]);

  const visibleWebsites = useMemo(
    () => db.websites.filter((w) => canAccessClient(w.clientId) && w.manageContent !== false),
    [db.websites, canAccessClient]
  );

  const handleCreateContentBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;
    const cleanUrl = newBrandUrl.trim()
      ? newBrandUrl.trim().startsWith('http')
        ? newBrandUrl.trim()
        : `https://${newBrandUrl.trim()}`
      : 'https://';
    const domainName = cleanUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || newBrandName.trim();
    const today = new Date().toISOString().slice(0, 10);
    const nextYear = `${new Date().getFullYear() + 1}-${today.slice(5)}`;
    addWebsite({
      clientId: newBrandClientId || db.clients[0]?.id || '',
      name: newBrandName.trim(),
      url: cleanUrl,
      websiteType: 'เว็บไซต์บริษัท',
      cms: 'WordPress',
      responsibleId: db.employees[0]?.id ?? '',
      health: 'Healthy',
      annualArticleTarget: Math.max(1, Number(newBrandTarget) || 48),
      manageContent: true,
      manageWebsite: newAlsoManageWebsite,
      monitor: {
        isOnline: true,
        httpStatus: 200,
        uptimePercent: 100,
        responseTimeMs: 200,
        sslValidUntil: nextYear,
        lastDowntime: 'ไม่มีประวัติล่ม',
      },
      domain: {
        domainName,
        registrar: 'Cloudflare',
        registrationDate: today,
        expirationDate: nextYear,
        annualCost: 950,
        autoRenewal: true,
      },
      hosting: {
        provider: 'อยู่ที่ลูกค้า',
        packageName: '-',
        serverIp: '-',
        startDate: today,
        expirationDate: nextYear,
        cost: 0,
        billingCycle: 'Annual',
        storageUsedGb: 0,
        storageTotalGb: 50,
      },
      maintenance: {
        lastInspection: today,
        nextInspection: nextYear,
        wpUpdated: true,
        pluginsUpdated: true,
        themeUpdated: true,
        backupStatus: 'Verified',
        securityScore: 95,
        performanceScore: 90,
      },
      launchChecklist: [],
      contentCollector: [],
    });
    setAddBrandOpen(false);
    setNewBrandName('');
    setNewBrandUrl('https://');
    setNewBrandTarget(48);
    setNewAlsoManageWebsite(false);
    pushToast('เพิ่มแบรนด์ทำบทความแล้ว', newBrandName.trim());
  };

  const siteContentAll = useMemo(
    () =>
      db.contentItems.filter((c) => {
        if (!canAccessClient(c.clientId)) return false;
        if (selectedWebsiteId !== 'All' && c.websiteId !== selectedWebsiteId) return false;
        return true;
      }),
    [db.contentItems, canAccessClient, selectedWebsiteId]
  );

  const newArticleCount = useMemo(
    () => siteContentAll.filter((c) => (c.articleType ?? 'New') === 'New').length,
    [siteContentAll]
  );
  const rewriteArticleCount = useMemo(
    () => siteContentAll.filter((c) => c.articleType === 'Rewrite').length,
    [siteContentAll]
  );

  const filtered = useMemo(() => {
    return siteContentAll.filter((c) => {
      const aType = c.articleType ?? 'New';
      if (articleTypeTab !== 'All' && aType !== articleTypeTab) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (
        search &&
        !c.topic.toLowerCase().includes(search.toLowerCase()) &&
        !(c.docTitle ?? '').toLowerCase().includes(search.toLowerCase()) &&
        !c.targetKeyword.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [siteContentAll, articleTypeTab, statusFilter, search]);

  const seoModalItem = useMemo(
    () => (seoItemId ? db.contentItems.find((c) => c.id === seoItemId) ?? null : null),
    [seoItemId, db.contentItems]
  );

  const handleBulkPasteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWeb = activeWebsite ?? visibleWebsites[0];
    if (!targetWeb) return;
    const rawLines = bulkPasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (rawLines.length === 0) return;

    const today = new Date().toISOString().slice(0, 10);
    const defaultWriter = db.employees.find((emp) => emp.department === 'SEO & Content')?.id ?? db.employees[0]?.id ?? '';

    for (const line of rawLines) {
      const parts = line.split('\t').map((p) => p.trim());
      const topic = parts[0];
      if (!topic) continue;
      const kw = parts[1] ?? '';
      const url = parts[2] && parts[2].startsWith('http') ? parts[2] : undefined;
      addContentItem({
        clientId: targetWeb.clientId,
        websiteId: targetWeb.id,
        articleType: bulkPasteType,
        topic,
        docTitle: url ? topic : undefined,
        articleUrl: url,
        objective: bulkPasteType === 'Rewrite' ? 'รีไรท์ปรับปรุงอันดับ SEO / AEO' : 'สร้างทราฟฟิก SEO / AEO',
        targetAudience: 'กลุ่มเป้าหมายหลัก',
        targetKeyword: kw,
        category: 'SEO',
        contentType: bulkPasteType === 'Rewrite' ? 'บทความ Rewrite' : 'บทความ AEO / SEO',
        platform: targetWeb.domain.domainName || 'Website',
        writerId: defaultWriter,
        publishDate: today,
        status: 'Planning',
        updateStatus: 'Up to date',
        metrics: { organicTraffic: 0, clicks: 0, impressions: 0, ctr: 0, keywordRank: 0, aiVisibility: 0, socialEngagement: 0 },
      });
    }

    setBulkPasteOpen(false);
    setBulkPasteText('');
    pushToast(
      `นำเข้าบทความสำเร็จ ${rawLines.length} แถว`,
      `ประเภท: ${bulkPasteType === 'Rewrite' ? 'รีไรท์ (Rewrite)' : 'บทความใหม่ (New)'}`
    );
  };

  const brandStats = useMemo(() => {
    return visibleWebsites.map((site) => {
      const client = db.clients.find((c) => c.id === site.clientId);
      const items = db.contentItems.filter((c) => c.websiteId === site.id);
      const writtenCount = items.filter((c) => Boolean(c.docTitle || c.articleUrl)).length;
      const publishedCount = items.filter((c) => c.status === 'Published').length;
      const traffic = items.reduce((s, i) => s + i.metrics.organicTraffic, 0);
      const clicks = items.reduce((s, i) => s + i.metrics.clicks, 0);
      const impressions = items.reduce((s, i) => s + i.metrics.impressions, 0);
      const avgCtr = impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(1)) : 0;
      const ranked = items.filter((i) => i.metrics.keywordRank > 0);
      const avgRank = ranked.length
        ? Number((ranked.reduce((s, i) => s + i.metrics.keywordRank, 0) / ranked.length).toFixed(1))
        : 0;
      const aiItems = items.filter((i) => i.metrics.aiVisibility > 0);
      const avgAi = aiItems.length
        ? Math.round(aiItems.reduce((s, i) => s + i.metrics.aiVisibility, 0) / aiItems.length)
        : 0;
      const annualTarget = site.annualArticleTarget ?? 48;
      const annualPct = annualTarget > 0 ? Math.min(100, Math.round((writtenCount / annualTarget) * 100)) : 0;
      const statusCounts = WORKFLOW_STAGES.map((st) => ({
        valueKey: st.value,
        name: st.label,
        value: items.filter((c) => c.status === st.value).length,
        color: st.color,
      }));
      const plannedCount = items.length;
      const remaining = Math.max(0, annualTarget - plannedCount);
      const plannedPct = annualTarget > 0 ? Math.min(100, Math.round((plannedCount / annualTarget) * 100)) : 0;
      const chartData = [
        ...statusCounts.filter((s) => s.value > 0),
        ...(remaining > 0 ? [{ valueKey: 'Remaining', name: 'คงเหลือ', value: remaining, color: '#ECE9F3' }] : []),
      ];
      return {
        websiteId: site.id,
        domain: site.domain.domainName,
        siteName: site.name,
        brandName: client?.brandName ?? site.name,
        brandColor: client?.logoColor ?? '#402D7F',
        brandLogo: client?.logoUrl,
        total: items.length,
        written: writtenCount,
        published: publishedCount,
        annualTarget,
        annualPct,
        plannedPct,
        remaining,
        statusCounts,
        chartData,
        traffic,
        clicks,
        impressions,
        avgCtr,
        avgRank,
        avgAi,
      };
    });
  }, [visibleWebsites, db.clients, db.contentItems]);

  // Pie Chart data synced 1-to-1 with all 7 article statuses + Remaining Annual Target
  const pieSummary = useMemo(() => {
    const scopeItems =
      selectedWebsiteId === 'All'
        ? db.contentItems
        : db.contentItems.filter((c) => c.websiteId === selectedWebsiteId);
    const annualTarget = activeWebsite
      ? activeWebsite.annualArticleTarget ?? 48
      : visibleWebsites.reduce((s, w) => s + (w.annualArticleTarget ?? 48), 0);

    const statusCounts = WORKFLOW_STAGES.map((st) => ({
      valueKey: st.value,
      name: st.label,
      value: scopeItems.filter((c) => c.status === st.value).length,
      color: st.color,
    }));

    const plannedCount = scopeItems.length;
    const publishedCount = statusCounts.find((s) => s.valueKey === 'Published')?.value ?? 0;
    const remaining = Math.max(0, annualTarget - plannedCount);
    const pct = annualTarget > 0 ? Math.min(100, Math.round((plannedCount / annualTarget) * 100)) : 0;

    const chartData = [
      ...statusCounts.filter((s) => s.value > 0),
      ...(remaining > 0 ? [{ valueKey: 'Remaining', name: 'คงเหลือตามเป้ารายปี', value: remaining, color: '#ECE9F3' }] : []),
    ];

    return { annualTarget, statusCounts, plannedCount, publishedCount, remaining, pct, chartData };
  }, [db.contentItems, db.websites, selectedWebsiteId, activeWebsite]);

  const handleQuickAddRow = (e?: React.FormEvent) => {
    e?.preventDefault();
    const targetWeb = activeWebsite ?? db.websites[0];
    if (!targetWeb) return;
    addContentItem({
      clientId: targetWeb.clientId,
      websiteId: targetWeb.id,
      articleType: articleTypeTab === 'Rewrite' ? 'Rewrite' : 'New',
      topic: quickTitle.trim() || 'หัวข้อบทความใหม่',
      docTitle: quickDocUrl.trim() ? quickTitle.trim() || 'เอกสารบทความ' : undefined,
      articleUrl: quickDocUrl.trim() || undefined,
      objective: '',
      targetAudience: '',
      targetKeyword: '',
      category: 'SEO',
      contentType: 'บทความ SEO/AEO',
      platform: 'Website Blog',
      writerId: db.employees.find((emp) => emp.department === 'SEO & Content')?.id ?? db.employees[0]?.id ?? '',
      publishDate: new Date().toISOString().slice(0, 10),
      status: quickDocUrl.trim() ? 'Reviewing' : 'Planning',
      updateStatus: 'Up to date',
      customFields: {},
      metrics: {
        organicTraffic: 0,
        clicks: 0,
        impressions: 0,
        ctr: 0,
        keywordRank: 0,
        aiVisibility: 0,
        socialEngagement: 0,
      },
    });
    setQuickTitle('');
    setQuickDocUrl('');
  };

  const handleAddColumnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetSiteId = selectedWebsiteId === 'All' ? db.websites[0]?.id : selectedWebsiteId;
    if (!targetSiteId || !newColLabel.trim()) return;
    addSheetColumn(targetSiteId, newColLabel.trim());
    setNewColLabel('');
    setColModalOpen(false);
  };

  const openEditDoc = (item: ContentItem) => {
    setEditingDocItem(item);
    setDocTitleInput(item.docTitle ?? item.topic);
    setDocUrlInput(item.articleUrl ?? '');
  };

  const saveEditDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDocItem) return;
    updateContentItem(editingDocItem.id, {
      docTitle: docTitleInput.trim() || undefined,
      articleUrl: docUrlInput.trim() || undefined,
    });
    setEditingDocItem(null);
    pushToast('อัปเดตลิงก์เอกสารบทความแล้ว');
  };

  const handleExportCsv = () => {
    const headers = ['No', 'เว็บไซต์', 'Titles (หัวข้อบทความ)', 'Articles (เอกสาร)', 'URL', ...currentColumns.map((c) => c.label)];
    const rows = filtered.map((item, i) => {
      const site = db.websites.find((w) => w.id === item.websiteId)?.domain.domainName ?? '-';
      const colVals = currentColumns.map((col) => {
        if (col.id === 'col-kw') return item.targetKeyword;
        if (col.id === 'col-status') return STATUS_LABEL_TH[item.status];
        if (col.id === 'col-date') return item.publishDate;
        return item.customFields?.[col.id] ?? '';
      });
      return [i + 1, site, item.topic, item.docTitle ?? '', item.articleUrl ?? '', ...colVals]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `articles-${activeWebsite ? activeWebsite.domain.domainName : 'all-brands'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('ส่งออกไฟล์ CSV สำเร็จ', 'เปิดใน Google Sheets ได้ทันที', 'info');
  };

  const isDuplicateTopic = (id: string, websiteId: string | undefined, topic: string) => {
    const clean = topic.trim().toLowerCase();
    if (clean.length < 5) return false;
    return db.contentItems.some(
      (other) => other.id !== id && other.websiteId === websiteId && other.topic.trim().toLowerCase() === clean
    );
  };

  const calendarDates = useMemo(() => {
    const dates: string[] = [];
    const start = new Date('2026-11-23');
    for (let i = 0; i < 21; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      dates.push(d.toISOString().slice(0, 10));
    }
    return dates;
  }, []);

  // Shared Modals
  const Modals = (
    <>
      <Modal
        open={colModalOpen}
        onClose={() => setColModalOpen(false)}
        title="เพิ่มคอลัมน์ใหม่ในตาราง"
        subtitle={activeWebsite ? `เพิ่มคอลัมน์เฉพาะเว็บไซต์ ${activeWebsite.domain.domainName}` : 'เพิ่มคอลัมน์ใหม่'}
      >
        <form onSubmit={handleAddColumnSubmit} className="space-y-4">
          <FieldLabel label="ชื่อคอลัมน์" required>
            <Input
              autoFocus
              value={newColLabel}
              onChange={(e) => setNewColLabel(e.target.value)}
              required
              placeholder="เช่น ผู้เขียน, กลุ่มเป้าหมาย, Search Volume, หมายเหตุ, ลิงก์รูปปก..."
            />
          </FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {['ผู้เขียน', 'Search Volume', 'ประเภทบทความ', 'ลิงก์รูปปก', 'หมายเหตุ'].map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => setNewColLabel(preset)}
                className="px-2.5 py-1 rounded-full bg-[#F2EDFC] text-[#312166] text-[11.5px] font-medium hover:bg-[#E7DFFC] cursor-pointer"
              >
                + {preset}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setColModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit">เพิ่มคอลัมน์</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(brandSettingsSiteId)}
        onClose={() => setBrandSettingsSiteId(null)}
        title="ตั้งค่าแบรนด์และเป้าหมายบทความรายปี"
        subtitle="กำหนดโลโก้ โดเมน เป้าหมายจำนวนบทความต่อปี และคอลัมน์ในตารางของเว็บไซต์นี้"
      >
        <form onSubmit={saveBrandSettings} className="space-y-4">
          <FieldLabel label="โลโก้แบรนด์ (Brand Logo)">
            <div className="flex items-center gap-3.5 p-3 rounded-[12px] bg-[#F8F6FD] border border-[#ECE9F3]">
              {bsLogoUrl ? (
                <img
                  src={bsLogoUrl}
                  alt="Brand Logo"
                  className="h-14 w-14 rounded-[12px] object-cover border border-[#ECE9F3] bg-white shrink-0"
                />
              ) : (
                <div className="h-14 w-14 rounded-[12px] bg-[#E7DFFC] text-[#312166] font-bold text-[15px] flex items-center justify-center shrink-0">
                  {(bsName || 'BR').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white border border-[#ECE9F3] hover:border-[#402D7F] text-[12px] font-medium text-[#28243A] cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#402D7F]" />
                    อัปโหลดรูปโลโก้
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => e.target.files?.[0] && handleLogoFileUpload(e.target.files[0])}
                    />
                  </label>
                  {bsLogoUrl && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => setBsLogoUrl('')}>
                      ลบโลโก้
                    </Button>
                  )}
                </div>
                <Input
                  value={bsLogoUrl.startsWith('data:') ? '' : bsLogoUrl}
                  onChange={(e) => setBsLogoUrl(e.target.value)}
                  placeholder="หรือวาง URL รูปโลโก้ (PNG / SVG / JPG)..."
                  className="h-8 text-[12px] bg-white"
                />
              </div>
            </div>
          </FieldLabel>

          <FieldLabel label="ชื่อเว็บไซต์ / แบรนด์" required>
            <Input value={bsName} onChange={(e) => setBsName(e.target.value)} required />
          </FieldLabel>
          <FieldLabel label="โดเมนเว็บไซต์ (Domain)" required>
            <Input value={bsDomain} onChange={(e) => setBsDomain(e.target.value)} required placeholder="example.co.th" />
          </FieldLabel>
          <FieldLabel label="เป้าหมายบทความรายปี (เรื่อง/ปี)" required>
            <div className="space-y-2">
              <Input
                type="number"
                min={1}
                max={999}
                value={bsAnnualTarget}
                onChange={(e) => setBsAnnualTarget(Number(e.target.value))}
                required
              />
              <div className="flex flex-wrap gap-1.5">
                {[12, 24, 36, 48, 60, 100].map((num) => (
                  <button
                    type="button"
                    key={num}
                    onClick={() => setBsAnnualTarget(num)}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border cursor-pointer transition-colors ${
                      bsAnnualTarget === num
                        ? 'bg-[#402D7F] text-white border-[#402D7F]'
                        : 'bg-[#F8F6FD] text-[#312166] border-[#E7DFFC] hover:bg-[#F2EDFC]'
                    }`}
                  >
                    {num} เรื่อง/ปี
                  </button>
                ))}
              </div>
            </div>
          </FieldLabel>

          {brandSettingsSiteId && (
            <div className="pt-3 border-t border-[#F1EEF7] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#28243A] flex items-center gap-1.5">
                  <Settings2 className="w-3.5 h-3.5 text-[#402D7F]" /> คอลัมน์ในตารางของเว็บนี้
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const target = brandSettingsSiteId;
                    setBrandSettingsSiteId(null);
                    navigate(`/content/${target}`);
                    setColModalOpen(true);
                  }}
                >
                  + เพิ่มคอลัมน์
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(db.websiteSheetColumns?.[brandSettingsSiteId] ?? []).map((col) => (
                  <span
                    key={col.id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F2EDFC] text-[#312166] text-[11.5px] font-medium"
                  >
                    {col.label}
                    <button
                      type="button"
                      onClick={() => deleteSheetColumn(brandSettingsSiteId, col.id)}
                      className="hover:text-[#D44F64] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F1EEF7]">
            {brandSettingsSiteId && (
              <Button
                type="button"
                size="sm"
                variant="danger"
                onClick={() => {
                  if (window.confirm('ซ่อนแบรนด์นี้ออกจากหน้าบทความ AEO / SEO? (ไม่ลบข้อมูลการดูแลเว็บไซต์)')) {
                    updateWebsite(brandSettingsSiteId, { manageContent: false });
                    setBrandSettingsSiteId(null);
                    pushToast('ซ่อนออกจากหน้าบทความแล้ว', undefined, 'info');
                  }
                }}
              >
                เอาออกจากหน้าบทความ
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button type="button" variant="outline" onClick={() => setBrandSettingsSiteId(null)}>ยกเลิก</Button>
              <Button type="submit">บันทึกการตั้งค่า</Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={addBrandOpen}
        onClose={() => setAddBrandOpen(false)}
        title="เพิ่มแบรนด์ / เว็บทำบทความ AEO / SEO"
        subtitle="แยกอิสระจากหน้าจัดการเว็บไซต์ (เลือกได้ว่าดูแลเว็บด้วยหรือไม่)"
      >
        <form onSubmit={handleCreateContentBrand} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldLabel label="ลูกค้า" required>
              <Select value={newBrandClientId} onChange={(e) => setNewBrandClientId(e.target.value)}>
                {db.clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.brandName}</option>
                ))}
              </Select>
            </FieldLabel>
            <FieldLabel label="ชื่อแบรนด์ / เว็บไซต์" required>
              <Input
                value={newBrandName}
                onChange={(e) => setNewBrandName(e.target.value)}
                required
                placeholder="เช่น เว็บบทความลูกค้า ABC"
              />
            </FieldLabel>
            <FieldLabel label="URL เว็บไซต์">
              <Input
                value={newBrandUrl}
                onChange={(e) => setNewBrandUrl(e.target.value)}
                placeholder="https://example.co.th"
              />
            </FieldLabel>
            <FieldLabel label="เป้าบทความรายปี (เรื่อง/ปี)">
              <Input
                type="number"
                min={1}
                value={newBrandTarget}
                onChange={(e) => setNewBrandTarget(Number(e.target.value) || 48)}
              />
            </FieldLabel>
          </div>
          <label className="flex items-center gap-2 text-[12.5px] text-[#28243A] cursor-pointer">
            <input
              type="checkbox"
              checked={newAlsoManageWebsite}
              onChange={(e) => setNewAlsoManageWebsite(e.target.checked)}
              className="accent-[#402D7F]"
            />
            <span>ดูแลเว็บไซต์ / ตรวจรายวันด้วย (ให้แสดงในหน้าจัดการเว็บไซต์ด้วย)</span>
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setAddBrandOpen(false)}>ยกเลิก</Button>
            <Button type="submit">เพิ่มแบรนด์ทำบทความ</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(editingDocItem)}
        onClose={() => setEditingDocItem(null)}
        title="แนบลิงก์เอกสารบทความ (Google Docs / URL)"
        subtitle="แสดงเป็นการ์ดเอกสารสีฟ้าแบบ Google Sheets ในคอลัมน์ Articles"
      >
        <form onSubmit={saveEditDoc} className="space-y-4">
          <FieldLabel label="ชื่อเอกสารที่แสดงบนแถบ (Articles Chip)">
            <Input
              value={docTitleInput}
              onChange={(e) => setDocTitleInput(e.target.value)}
              placeholder="เช่น Search Intent ในยุค AI Search คืออะไร?"
            />
          </FieldLabel>
          <FieldLabel label="ลิงก์ Google Docs หรือ URL บทความ">
            <Input
              value={docUrlInput}
              onChange={(e) => setDocUrlInput(e.target.value)}
              placeholder="https://docs.google.com/document/d/..."
            />
          </FieldLabel>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#F1EEF7]">
            <Button type="button" variant="outline" onClick={() => setEditingDocItem(null)}>ยกเลิก</Button>
            <Button type="submit">บันทึกลิงก์เอกสาร</Button>
          </div>
        </form>
      </Modal>

      {/* Bulk Paste Modal (Copy-Paste 10-50 rows from Google Sheets) */}
      <Modal
        open={bulkPasteOpen}
        onClose={() => setBulkPasteOpen(false)}
        title="วางหัวข้อบทความหลายแถวพร้อมกัน (Bulk Paste)"
        subtitle="ก๊อปปี้จาก Google Sheets / Excel แล้ววางได้เลย (1 บรรทัด = 1 บทความ · รองรับคั่น Tab: หัวข้อ ⇥ คีย์เวิร์ด ⇥ ลิงก์)"
        size="lg"
      >
        <form onSubmit={handleBulkPasteSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold text-[#5E5A72]">ประเภทบทความ:</span>
            {(['New', 'Rewrite'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setBulkPasteType(t)}
                className={cn(
                  'px-3 py-1 rounded-full text-[12px] font-semibold border transition-all cursor-pointer',
                  bulkPasteType === t
                    ? 'bg-[#402D7F] text-white border-[#402D7F]'
                    : 'bg-white text-[#5E5A72] border-[#E4DFF2] hover:border-[#402D7F]/40'
                )}
              >
                {t === 'New' ? 'บทความใหม่ (New)' : 'รีไรท์ (Rewrite)'}
              </button>
            ))}
          </div>
          <textarea
            value={bulkPasteText}
            onChange={(e) => setBulkPasteText(e.target.value)}
            rows={9}
            required
            placeholder={'ตัวอย่าง (วางจาก Google Sheets ได้เลย):\nAEO คืออะไร ทำไมธุรกิจต้องเริ่มทำปี 2026\tAEO คืออะไร\nวิธีทำ SEO ให้ติด AI Overview ของ Google\tทำ SEO ติด AI Overview\nรีวิวเครื่องมือวิเคราะห์คีย์เวิร์ดฟรี\tเครื่องมือหาคีย์เวิร์ด'}
            className="w-full rounded-[12px] border border-[#E4DFF2] bg-[#FAF8FE] p-3 text-[13px] text-[#28243A] focus:outline-none focus:border-[#402D7F]"
          />
          <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7]">
            <span className="text-[12px] text-[#5E5A72]">
              ตรวจพบ{' '}
              <strong className="text-[#402D7F]">
                {bulkPasteText.split(/\r?\n/).filter((l) => l.trim()).length}
              </strong>{' '}
              แถว
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setBulkPasteOpen(false)}>ยกเลิก</Button>
              <Button type="submit">นำเข้าทั้งหมด</Button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Rank Math-style SEO / AEO Editor & Thai Typo Checker */}
      <ArticleSeoModal
        open={Boolean(seoModalItem)}
        item={seoModalItem}
        domainName={
          seoModalItem?.websiteId
            ? db.websites.find((w) => w.id === seoModalItem.websiteId)?.domain.domainName
            : activeWebsite?.domain.domainName
        }
        siblingArticles={
          seoModalItem?.websiteId
            ? db.contentItems.filter((c) => c.websiteId === seoModalItem.websiteId && c.id !== seoModalItem.id)
            : []
        }
        onClose={() => setSeoItemId(null)}
        onSave={(patch) => {
          if (!seoModalItem) return;
          updateContentItem(seoModalItem.id, patch);
        }}
      />

      {/* Live On-Page SEO & AEO URL Audit Modal */}
      <LiveUrlAuditModal
        open={auditModalOpen}
        initialUrl={auditInitialUrl}
        onClose={() => setAuditModalOpen(false)}
      />
    </>
  );

  // =========================================================================
  // LEVEL 1: BRAND / WEBSITE HUB (/content) — Clean Cards Only
  // =========================================================================
  if (!isDetailView) {
    const visibleSiteIds = new Set(visibleWebsites.map((w) => w.id));
    const totalAnnualTarget = visibleWebsites.reduce((s, w) => s + (w.annualArticleTarget ?? 48), 0);
    const visibleContentItems = db.contentItems.filter((c) => Boolean(c.websiteId && visibleSiteIds.has(c.websiteId)));
    const totalPlanned = visibleContentItems.length;
    const totalPublished = visibleContentItems.filter((c) => c.status === 'Published').length;
    const totalRemaining = Math.max(0, totalAnnualTarget - totalPlanned);
    const totalPlannedPct = totalAnnualTarget > 0 ? Math.min(100, Math.round((totalPlanned / totalAnnualTarget) * 100)) : 0;
    const overviewStatusCounts = WORKFLOW_STAGES.map((st) => ({
      valueKey: st.value,
      name: st.label,
      value: visibleContentItems.filter((c) => c.status === st.value).length,
      color: st.color,
    }));
    const overviewChartData = [
      ...overviewStatusCounts.filter((s) => s.value > 0),
      ...(totalRemaining > 0 ? [{ valueKey: 'Remaining', name: 'คงเหลือ', value: totalRemaining, color: '#E5DFF5' }] : []),
    ];

    return (
      <div className="space-y-6">
        <PageHeader
          title="บทความ AEO / SEO"
          description="เลือกแบรนด์หรือเว็บไซต์เพื่อเข้าสู่ตารางรวมบทความ Google Sheet และดูความคืบหน้ารายปี"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setAuditInitialUrl('');
                  setAuditModalOpen(true);
                }}
              >
                <Search className="w-4 h-4" /> สแกน URL เว็บจริง
              </Button>
              <Button onClick={() => setAddBrandOpen(true)}>
                <Plus className="w-4 h-4" /> เพิ่มแบรนด์ทำบทความ
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* All Brands Overview Card with Mini Pie */}
          <div
            onClick={() => navigate('/content/all')}
            className="p-5 rounded-[16px] bg-gradient-banner border border-[#E7DFFC] hover:border-[#402D7F] hover:shadow-soft-md transition-all cursor-pointer flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-[12px] bg-gradient-primary text-white flex items-center justify-center shrink-0 shadow-purple-glow">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold text-[#402D7F]">ภาพรวมทุกแบรนด์</span>
                  <h2 className="text-[16px] font-bold text-[#28243A]">ทุกเว็บไซต์ ({visibleWebsites.length} แบรนด์)</h2>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#402D7F]" />
            </div>

            {/* Mini Donut Pie + Compact Status Summary */}
            <div className="flex items-center gap-3.5">
              <div className="relative w-[76px] h-[76px] shrink-0">
                <PieChart width={76} height={76}>
                  <Pie
                    data={overviewChartData.length > 0 ? overviewChartData : [{ name: 'ว่าง', value: 1, color: '#E5DFF5' }]}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    innerRadius={24}
                    outerRadius={36}
                    paddingAngle={overviewChartData.length > 1 ? 2 : 0}
                    strokeWidth={0}
                    isAnimationActive={false}
                  >
                    {(overviewChartData.length > 0 ? overviewChartData : [{ name: 'ว่าง', value: 1, color: '#E5DFF5' }]).map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[13px] font-bold text-[#28243A] leading-none">{totalPlannedPct}%</span>
                  <span className="text-[8.5px] text-[#5E5A72] mt-0.5">เป้ารายปี</span>
                </div>
              </div>

              <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                {overviewStatusCounts
                  .filter((s) => s.value > 0)
                  .slice(0, 4)
                  .map((s) => (
                    <div key={s.valueKey} className="flex items-center justify-between gap-1 bg-white/75 rounded-md px-2 py-0.5 border border-[#E7DFFC]">
                      <span className="inline-flex items-center gap-1 truncate text-[#5E5A72]">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                        <span className="truncate">{s.name}</span>
                      </span>
                      <strong className="text-[#28243A] shrink-0">{s.value}</strong>
                    </div>
                  ))}
                <div className="flex items-center justify-between gap-1 bg-white/60 rounded-md px-2 py-0.5 border border-dashed border-[#D8CBF8]">
                  <span className="inline-flex items-center gap-1 truncate text-[#5E5A72]">
                    <span className="w-2 h-2 rounded-full bg-[#DCD6EB] shrink-0" />
                    <span>คงเหลือ</span>
                  </span>
                  <strong className="text-[#402D7F] shrink-0">{totalRemaining}</strong>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[12px] text-[#5E5A72] pt-2 border-t border-[#E7DFFC]">
              <span>
                ดำเนินการ <strong className="text-[#28243A]">{totalPlanned}/{totalAnnualTarget}</strong> · เผยแพร่ <strong className="text-[#238E60]">{totalPublished}</strong>
              </span>
              <span className="font-medium text-[#312166]">เปิดดูทั้งหมด →</span>
            </div>
          </div>

          {/* Individual Brand / Website Cards with Mini Donut Pie */}
          {brandStats.map((bs) => {
            const activeStages = bs.statusCounts.filter((s) => s.value > 0);
            return (
              <div
                key={bs.websiteId}
                onClick={() => navigate(`/content/${bs.websiteId}`)}
                className="p-5 rounded-[16px] bg-white border border-[#ECE9F3] hover:border-[#402D7F] hover:shadow-soft-md transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    {bs.brandLogo ? (
                      <img
                        src={bs.brandLogo}
                        alt={bs.brandName}
                        className="h-11 w-11 rounded-[12px] object-cover border border-[#ECE9F3] bg-white shrink-0"
                      />
                    ) : (
                      <span
                        className="h-11 w-11 rounded-[12px] text-white text-[14px] font-bold inline-flex items-center justify-center shrink-0"
                        style={{ backgroundColor: bs.brandColor }}
                      >
                        {bs.brandName.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-bold text-[#28243A] truncate">{bs.brandName}</h2>
                      <p className="text-[12.5px] font-medium text-[#312166] truncate">{bs.domain}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openBrandSettings(bs.websiteId);
                    }}
                    className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-[#5E5A72] hover:bg-[#F2EDFC] hover:text-[#312166] transition-colors cursor-pointer shrink-0"
                    title="ตั้งค่าแบรนด์ / โลโก้ / เป้ารายปี"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>

                {/* Mini Donut Pie + Status Pills */}
                <div className="flex items-center gap-3.5">
                  <div className="relative w-[76px] h-[76px] shrink-0">
                    <PieChart width={76} height={76}>
                      <Pie
                        data={bs.chartData.length > 0 ? bs.chartData : [{ name: 'ว่าง', value: 1, color: '#ECE9F3' }]}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        innerRadius={24}
                        outerRadius={36}
                        paddingAngle={bs.chartData.length > 1 ? 2 : 0}
                        strokeWidth={0}
                        isAnimationActive={false}
                      >
                        {(bs.chartData.length > 0 ? bs.chartData : [{ name: 'ว่าง', value: 1, color: '#ECE9F3' }]).map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[13px] font-bold text-[#28243A] leading-none">{bs.plannedPct}%</span>
                      <span className="text-[8.5px] text-[#5E5A72] mt-0.5">เป้ารายปี</span>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
                    {activeStages.length > 0 ? (
                      activeStages.slice(0, 3).map((s) => (
                        <div key={s.valueKey} className="flex items-center justify-between gap-1 bg-[#FAF8FE] rounded-md px-2 py-0.5 border border-[#ECE9F3]">
                          <span className="inline-flex items-center gap-1 truncate text-[#5E5A72]">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                            <span className="truncate">{s.name}</span>
                          </span>
                          <strong className="text-[#28243A] shrink-0">{s.value}</strong>
                        </div>
                      ))
                    ) : (
                      <div className="col-span-2 flex items-center justify-between gap-1 bg-[#FAF8FE] rounded-md px-2 py-0.5 border border-[#ECE9F3] text-[#706C84]">
                        <span>เผยแพร่แล้ว</span>
                        <strong className="text-[#238E60]">0</strong>
                      </div>
                    )}
                    <div className={cn(
                      'flex items-center justify-between gap-1 bg-white rounded-md px-2 py-0.5 border border-dashed border-[#DCD6EB]',
                      activeStages.length === 0 && 'col-span-2'
                    )}>
                      <span className="inline-flex items-center gap-1 truncate text-[#5E5A72]">
                        <span className="w-2 h-2 rounded-full bg-[#DCD6EB] shrink-0" />
                        <span>คงเหลือ</span>
                      </span>
                      <strong className="text-[#402D7F] shrink-0">{bs.remaining}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[12px] text-[#5E5A72] pt-2 border-t border-[#F1EEF7]">
                  <span>
                    วางแผน <strong className="text-[#28243A]">{bs.total}/{bs.annualTarget}</strong> เรื่อง
                  </span>
                  <span>
                    เผยแพร่แล้ว <strong className="text-[#238E60]">{bs.published} เรื่อง</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {Modals}
      </div>
    );
  }

  // =========================================================================
  // LEVEL 2: BRAND ARTICLE WORKSPACE (/content/:websiteId) WITH PIE CHART
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Top Bar: Back + Brand Identity + Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="outline" size="sm" onClick={() => navigate('/content')}>
            <ArrowLeft className="w-4 h-4" /> กลับหน้าเลือกแบรนด์
          </Button>
          {activeClient ? (
            <div className="flex items-center gap-2.5 min-w-0">
              {activeClient.logoUrl ? (
                <img
                  src={activeClient.logoUrl}
                  alt={activeClient.brandName}
                  className="h-10 w-10 rounded-[11px] object-cover border border-[#ECE9F3] bg-white shrink-0"
                />
              ) : (
                <span
                  className="h-10 w-10 rounded-[11px] text-white text-[13px] font-bold inline-flex items-center justify-center shrink-0"
                  style={{ backgroundColor: activeClient.logoColor }}
                >
                  {activeClient.brandName.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <h1 className="text-[20px] font-bold text-[#28243A] leading-tight truncate">{activeClient.brandName}</h1>
                <p className="text-[12.5px] text-[#312166] truncate">{activeWebsite?.domain.domainName}</p>
              </div>
            </div>
          ) : (
            <div>
              <h1 className="text-[20px] font-bold text-[#28243A]">ภาพรวมบทความทุกแบรนด์</h1>
              <p className="text-[12.5px] text-[#5E5A72]">รวมทุกเว็บไซต์ ({visibleWebsites.length} แบรนด์)</p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeClient && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const siteParam = selectedWebsiteId !== 'All' ? `&site=${selectedWebsiteId}` : '';
                const url = `${window.location.origin}/portal/${activeClient.id}?view=content${siteParam}`;
                navigator.clipboard?.writeText(url);
                pushToast(
                  `คัดลอกลิงก์ตารางบทความ ${activeClient.brandName} แล้ว`,
                  'ลูกค้าสามารถเปิดอ่านลิงก์บทความและเปลี่ยนสถานะ/กดอนุมัติในตารางได้เลย'
                );
              }}
            >
              <Share2 className="w-4 h-4" /> แชร์ตารางให้ลูกค้า
            </Button>
          )}
          {activeClient && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const siteParam = selectedWebsiteId !== 'All' ? `&site=${selectedWebsiteId}` : '';
                window.open(`/portal/${activeClient.id}?view=content${siteParam}`, '_blank');
              }}
              title="เปิดดูตัวอย่างตารางที่ลูกค้าจะเห็น"
            >
              <ArrowUpRight className="w-4 h-4" /> ดูหน้าลูกค้า
            </Button>
          )}
          {activeWebsite && (
            <Button variant="outline" size="sm" onClick={() => openBrandSettings(activeWebsite.id)}>
              <Settings2 className="w-4 h-4" /> ตั้งค่าแบรนด์
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-4 h-4" /> ส่งออก CSV
          </Button>
          {selectedWebsiteId !== 'All' && (
            <Button variant="secondary" size="sm" onClick={() => setColModalOpen(true)}>
              <Columns3 className="w-4 h-4" /> เพิ่มคอลัมน์
            </Button>
          )}
          <Button size="sm" onClick={() => { setTab('sheet'); handleQuickAddRow(); }}>
            <Plus className="w-4 h-4" /> เพิ่มแถวบทความ
          </Button>
        </div>
      </div>

      {/* Annual Progress Pie Chart Card */}
      <Card className="p-5 bg-gradient-banner border-[#E7DFFC]">
        <div className="flex flex-col md:flex-row items-center gap-6">
          {/* Donut Pie Chart */}
          <div className="relative w-44 h-44 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieSummary.chartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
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
              <span className="text-[22px] font-bold text-[#28243A] leading-none">{pieSummary.pct}%</span>
              <span className="text-[10.5px] text-[#5E5A72] mt-1">ของเป้ารายปี</span>
            </div>
          </div>

          {/* Breakdown & Quick Details (Synced with all 7 statuses — clickable to filter) */}
          <div className="flex-1 w-full space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-bold text-[#28243A]">สถานะบทความและเป้ารายปี</h2>
                <p className="text-[12.5px] text-[#5E5A72]">
                  วางแผน/ดำเนินการแล้ว <strong className="text-[#312166]">{pieSummary.plannedCount}</strong> จากเป้าหมาย{' '}
                  <strong className="text-[#28243A]">{pieSummary.annualTarget} เรื่อง/ปี</strong> · เผยแพร่แล้ว{' '}
                  <strong className="text-[#39B982]">{pieSummary.publishedCount} เรื่อง</strong> · คงเหลือ{' '}
                  <strong className="text-[#28243A]">{pieSummary.remaining} เรื่อง</strong>
                </p>
              </div>
              {activeWebsite && (
                <Button size="sm" variant="ghost" onClick={() => openBrandSettings(activeWebsite.id)}>
                  แก้ไขเป้ารายปี
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {pieSummary.statusCounts.map((st) => {
                const isActive = statusFilter === st.valueKey;
                return (
                  <button
                    key={st.valueKey}
                    type="button"
                    onClick={() => setStatusFilter(isActive ? 'All' : st.valueKey)}
                    className={`p-2.5 rounded-[11px] border flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#F2EDFC] border-[#402D7F] ring-1 ring-[#402D7F]/30'
                        : 'bg-white/90 border-[#ECE9F3] hover:border-[#C7B7F5]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: st.color }} />
                      <span className="text-[12px] text-[#28243A] truncate">{st.name}</span>
                    </div>
                    <span className="text-[13.5px] font-bold text-[#28243A] shrink-0">{st.value}</span>
                  </button>
                );
              })}
              <div className="p-2.5 rounded-[11px] bg-white/70 border border-dashed border-[#D8D2E8] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#ECE9F3] border border-[#D4CFE2] shrink-0" />
                  <span className="text-[12px] text-[#5E5A72] truncate">คงเหลือ</span>
                </div>
                <span className="text-[13.5px] font-bold text-[#312166] shrink-0">{pieSummary.remaining}</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* View Switcher & Filters */}
      <Card className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <Tabs
          active={tab}
          onChange={(id) => setTab(id as 'sheet' | 'seo_aeo' | 'calendar')}
          tabs={[
            { id: 'sheet', label: 'หน้ารวมบทความ (Google Sheet)', count: filtered.length },
            { id: 'seo_aeo', label: 'สถิติ SEO & AEO' },
            { id: 'calendar', label: 'ปฏิทินเผยแพร่' },
          ]}
        />
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-[#706C84] absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาหัวข้อ / คีย์เวิร์ด..." className="pl-8" />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full sm:w-36">
            <option value="All">ทุกสถานะ</option>
            {WORKFLOW_STAGES.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
          </Select>
        </div>
      </Card>

      {/* TAB 1: GOOGLE SHEET ARTICLE TRACKER */}
      {tab === 'sheet' && (
        <Card className="overflow-hidden border-[#D9D1F2]">
          <div className="px-4 py-2.5 bg-[#F8F6FD] border-b border-[#E7DFFC] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <Table2 className="w-4 h-4 text-[#402D7F]" />
              <span className="font-semibold text-[#28243A]">
                {activeClient ? `${activeClient.brandName} — ${activeWebsite?.domain.domainName}` : 'รวมบทความทุกเว็บไซต์'}
              </span>
              {/* Sub-tabs: All / New / Rewrite */}
              <div className="inline-flex items-center rounded-full bg-white border border-[#E4DFF2] p-0.5 ml-1">
                {(
                  [
                    { id: 'All', label: 'ทั้งหมด', count: siteContentAll.length },
                    { id: 'New', label: 'บทความใหม่', count: newArticleCount },
                    { id: 'Rewrite', label: 'รีไรท์ (Rewrite)', count: rewriteArticleCount },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setArticleTypeTab(st.id)}
                    className={cn(
                      'px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold transition-all cursor-pointer inline-flex items-center gap-1',
                      articleTypeTab === st.id
                        ? 'bg-[#402D7F] text-white shadow-2xs'
                        : 'text-[#5E5A72] hover:text-[#28243A]'
                    )}
                  >
                    <span>{st.label}</span>
                    <span
                      className={cn(
                        'text-[10.5px] px-1 rounded-full',
                        articleTypeTab === st.id ? 'bg-white/20 text-white' : 'bg-[#F3F0FA] text-[#5E5A72]'
                      )}
                    >
                      {st.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setAuditInitialUrl(activeWebsite?.url ?? '');
                  setAuditModalOpen(true);
                }}
              >
                <Search className="w-3.5 h-3.5" /> สแกนเว็บจริง
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setBulkPasteType(articleTypeTab === 'Rewrite' ? 'Rewrite' : 'New');
                  setBulkPasteOpen(true);
                }}
              >
                <ClipboardPaste className="w-3.5 h-3.5" /> วางหลายแถว
              </Button>
              {selectedWebsiteId !== 'All' && (
                <Button size="sm" variant="secondary" onClick={() => setColModalOpen(true)}>
                  <Columns3 className="w-3.5 h-3.5" /> + เพิ่มคอลัมน์
                </Button>
              )}
              <Button size="sm" onClick={() => handleQuickAddRow()}>
                <Plus className="w-3.5 h-3.5" /> + เพิ่มแถว
              </Button>
            </div>
          </div>

          {/* Mobile Stacked Card View (< md) for Article Sheet (5.2) */}
          <div className="md:hidden divide-y divide-[#ECE9F3] bg-white">
            {filtered.map((item, idx) => {
              const dup = isDuplicateTopic(item.id, item.websiteId, item.topic);
              const stageMeta = WORKFLOW_STAGES.find((st) => st.value === item.status);
              const hasDoc = Boolean(item.docTitle || item.articleUrl);
              return (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center justify-center h-6 min-w-[24px] px-1.5 rounded-md bg-[#F2EDFC] text-[#402D7F] text-[11.5px] font-bold shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSeoItemId(item.id)}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {typeof item.seoScore === 'number' ? `${Math.round((item.seoScore + (item.aeoScore ?? item.seoScore)) / 2)}` : 'SEO/AEO'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`ทำซ้ำบทความ ${item.topic}`}
                        onClick={() =>
                          addContentItem({
                            ...item,
                            topic: `${item.topic} (สำเนา)`,
                            status: 'Planning',
                          })
                        }
                      >
                        <CopyPlus className="w-4 h-4 text-[#5E5A72]" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`ลบบทความ ${item.topic}`}
                        onClick={() => deleteContentItem(item.id)}
                      >
                        <Trash2 className="w-4 h-4 text-[#B83249]" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Input
                        aria-label={`หัวข้อบทความแถวที่ ${idx + 1}`}
                        value={item.topic}
                        onChange={(e) => updateContentItem(item.id, { topic: e.target.value })}
                        placeholder="พิมพ์หัวข้อบทความ..."
                      />
                      {dup && (
                        <span title="หัวข้อนี้ซ้ำกับบทความอื่นในเว็บเดียวกัน" className="text-[#9C6615] shrink-0">
                          <AlertTriangle className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      aria-label={`สถานะบทความแถวที่ ${idx + 1}`}
                      value={item.status}
                      onChange={(e) => updateContentItem(item.id, { status: e.target.value as ContentWorkflowStatus })}
                      className={`w-full h-11 px-3 rounded-[9px] text-[13px] font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#402D7F]/25 ${
                        stageMeta?.pillClass ?? 'bg-[#F3F0FA] text-[#5E5A72] border-[#ECE9F3]'
                      }`}
                    >
                      {WORKFLOW_STAGES.map((st) => (
                        <option key={st.value} value={st.value}>{st.label}</option>
                      ))}
                    </select>
                    <Input
                      aria-label={`วันที่เผยแพร่แถวที่ ${idx + 1}`}
                      type="date"
                      value={item.publishDate}
                      onChange={(e) => updateContentItem(item.id, { publishDate: e.target.value })}
                    />
                  </div>

                  <Input
                    aria-label={`คีย์เวิร์ดแถวที่ ${idx + 1}`}
                    value={item.targetKeyword}
                    onChange={(e) => updateContentItem(item.id, { targetKeyword: e.target.value })}
                    placeholder="คีย์เวิร์ดเป้าหมาย..."
                  />

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {hasDoc ? (
                      <a
                        href={item.articleUrl || '#'}
                        target={item.articleUrl ? '_blank' : undefined}
                        rel="noreferrer"
                        onClick={(e) => {
                          if (!item.articleUrl) {
                            e.preventDefault();
                            openEditDoc(item);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F1F3F9] hover:bg-[#E7DFFC] border border-[#DFE3EE] text-[12.5px] text-[#28243A] max-w-[75%] transition-colors"
                      >
                        <span className="h-4 w-4 rounded-[4px] bg-[#4285F4] text-white inline-flex items-center justify-center shrink-0">
                          <FileText className="w-2.5 h-2.5" />
                        </span>
                        <span className="truncate font-medium">{item.docTitle || item.articleUrl}</span>
                      </a>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => openEditDoc(item)}>
                        <Link2 className="w-3.5 h-3.5" /> เพิ่มลิงก์เอกสาร
                      </Button>
                    )}
                    {hasDoc && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDoc(item)}
                      >
                        <Pencil className="w-3.5 h-3.5" /> แก้ลิงก์
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Quick Add Row on Mobile */}
            <div className="p-4 bg-[#F8F6FD] space-y-2.5">
              <p className="text-[12.5px] font-semibold text-[#312166]">เพิ่มบทความใหม่ด่วน</p>
              <Input
                aria-label="หัวข้อบทความใหม่"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="พิมพ์หัวข้อบทความใหม่..."
              />
              <Input
                aria-label="ลิงก์ Google Docs บทความใหม่"
                value={quickDocUrl}
                onChange={(e) => setQuickDocUrl(e.target.value)}
                placeholder="วางลิงก์ Google Docs (ถ้ามี)..."
              />
              <Button onClick={() => handleQuickAddRow()} className="w-full justify-center">
                <Plus className="w-4 h-4" /> เพิ่มแถวใหม่
              </Button>
            </div>
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="bg-[#312166] text-white text-[12px] font-semibold">
                  <th className="py-2.5 px-2.5 text-center w-12 border-r border-white/15">No</th>
                  {selectedWebsiteId === 'All' && (
                    <th className="py-2.5 px-3 w-40 border-r border-white/15">เว็บไซต์ / แบรนด์</th>
                  )}
                  <th className="py-2.5 px-3 min-w-[300px] border-r border-white/15">Titles (หัวข้อบทความ)</th>
                  <th className="py-2.5 px-3 min-w-[310px] border-r border-white/15">Articles (เอกสาร / ลิงก์บทความ)</th>
                  {currentColumns.map((col) => (
                    <th key={col.id} className="py-2.5 px-3 min-w-[140px] border-r border-white/15 group">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="truncate">{col.label}</span>
                        {selectedWebsiteId !== 'All' && (
                          <button
                            onClick={() => deleteSheetColumn(selectedWebsiteId, col.id)}
                            className="opacity-50 hover:opacity-100 p-0.5 rounded hover:bg-white/20 cursor-pointer"
                            title={`ลบคอลัมน์ ${col.label}`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                  {selectedWebsiteId !== 'All' && (
                    <th className="py-2 px-2 w-10 text-center border-r border-white/15">
                      <button
                        onClick={() => setColModalOpen(true)}
                        className="p-1 rounded hover:bg-white/20 cursor-pointer"
                        title="เพิ่มคอลัมน์ใหม่"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </th>
                  )}
                  <th className="py-2.5 px-2 text-center w-32">SEO / จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E1F2] text-[12.5px] bg-white">
                {filtered.map((item, idx) => {
                  const dup = isDuplicateTopic(item.id, item.websiteId, item.topic);
                  const site = db.websites.find((w) => w.id === item.websiteId);
                  const hasDoc = Boolean(item.docTitle || item.articleUrl);
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF8FF] group">
                      <td className="py-1.5 px-2 text-center text-[11.5px] font-medium text-[#5E5A72] bg-[#F8F6FD]/80 border-r border-[#E6E1F2]">
                        {idx + 1}
                      </td>
                      {selectedWebsiteId === 'All' && (
                        <td className="py-1.5 px-3 text-[12px] font-medium text-[#312166] border-r border-[#E6E1F2] truncate">
                          {site?.domain.domainName ?? '—'}
                        </td>
                      )}
                      <td className="p-0 border-r border-[#E6E1F2]">
                        <div className="flex items-center">
                          <input
                            aria-label={`หัวข้อบทความแถวที่ ${idx + 1}`}
                            value={item.topic}
                            onChange={(e) => updateContentItem(item.id, { topic: e.target.value })}
                            placeholder="พิมพ์หัวข้อบทความ..."
                            className="w-full h-9 px-3 bg-transparent text-[#28243A] focus:bg-[#F2EDFC]/45 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#402D7F]"
                          />
                          {dup && (
                            <span title="หัวข้อนี้ซ้ำกับบทความอื่นในเว็บเดียวกัน" className="pr-2 text-[#E9AC50] shrink-0">
                              <AlertTriangle className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-1 px-2.5 border-r border-[#E6E1F2]">
                        {hasDoc ? (
                          <div className="flex items-center justify-between gap-2">
                            <a
                              href={item.articleUrl || '#'}
                              target={item.articleUrl ? '_blank' : undefined}
                              rel="noreferrer"
                              onClick={(e) => {
                                if (!item.articleUrl) {
                                  e.preventDefault();
                                  openEditDoc(item);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F1F3F9] hover:bg-[#E7DFFC] border border-[#DFE3EE] text-[12px] text-[#28243A] max-w-[270px] transition-colors"
                              title={item.articleUrl || 'คลิกเพื่อเพิ่มลิงก์'}
                            >
                              <span className="h-4 w-4 rounded-[4px] bg-[#4285F4] text-white inline-flex items-center justify-center shrink-0">
                                <FileText className="w-2.5 h-2.5" />
                              </span>
                              <span className="truncate font-medium">{item.docTitle || item.articleUrl}</span>
                            </a>
                            <button
                              onClick={() => openEditDoc(item)}
                              className="p-1 rounded text-[#706C84] hover:bg-[#F2EDFC] hover:text-[#402D7F] cursor-pointer shrink-0"
                              title="แก้ไขลิงก์เอกสาร"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => openEditDoc(item)}
                            className="w-full text-left px-2 py-1 rounded text-[12px] text-[#706C84] hover:text-[#402D7F] hover:bg-[#F8F6FD] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" /> เพิ่มลิงก์ Google Docs / บทความ
                          </button>
                        )}
                      </td>

                      {currentColumns.map((col) => {
                        if (col.id === 'col-kw') {
                          return (
                            <td key={col.id} className="p-0 border-r border-[#E6E1F2]">
                              <input
                                aria-label={`คีย์เวิร์ดแถวที่ ${idx + 1}`}
                                value={item.targetKeyword}
                                onChange={(e) => updateContentItem(item.id, { targetKeyword: e.target.value })}
                                placeholder="คีย์เวิร์ด..."
                                className="w-full h-9 px-2.5 bg-transparent text-[#28243A] focus:bg-[#F2EDFC]/45 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#402D7F]"
                              />
                            </td>
                          );
                        }
                        if (col.id === 'col-status') {
                          const stageMeta = WORKFLOW_STAGES.find((st) => st.value === item.status);
                          return (
                            <td key={col.id} className="p-1 border-r border-[#E6E1F2]">
                              <select
                                aria-label={`สถานะบทความแถวที่ ${idx + 1}`}
                                value={item.status}
                                onChange={(e) => updateContentItem(item.id, { status: e.target.value as ContentWorkflowStatus })}
                                className={`w-full h-7 px-2 rounded-full text-[11.5px] font-semibold border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#402D7F]/40 ${
                                  stageMeta?.pillClass ?? 'bg-[#F3F0FA] text-[#5E5A72] border-[#ECE9F3]'
                                }`}
                              >
                                {WORKFLOW_STAGES.map((st) => (
                                  <option key={st.value} value={st.value}>{st.label}</option>
                                ))}
                              </select>
                            </td>
                          );
                        }
                        if (col.id === 'col-date') {
                          return (
                            <td key={col.id} className="p-0 border-r border-[#E6E1F2]">
                              <input
                                aria-label={`วันที่เผยแพร่แถวที่ ${idx + 1}`}
                                type="date"
                                value={item.publishDate}
                                onChange={(e) => updateContentItem(item.id, { publishDate: e.target.value })}
                                className="w-full h-9 px-2 bg-transparent text-[12px] text-[#28243A] focus:bg-[#F2EDFC]/45 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#402D7F]"
                              />
                            </td>
                          );
                        }
                        return (
                          <td key={col.id} className="p-0 border-r border-[#E6E1F2]">
                            <input
                              aria-label={`${col.label} แถวที่ ${idx + 1}`}
                              value={item.customFields?.[col.id] ?? ''}
                              onChange={(e) =>
                                updateContentItem(item.id, {
                                  customFields: { ...(item.customFields ?? {}), [col.id]: e.target.value },
                                })
                              }
                              placeholder="พิมพ์ข้อมูล..."
                              className="w-full h-9 px-2.5 bg-transparent text-[#28243A] focus:bg-[#F2EDFC]/45 focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#402D7F]"
                            />
                          </td>
                        );
                      })}

                      {selectedWebsiteId !== 'All' && <td className="border-r border-[#E6E1F2]" />}

                      <td className="py-1 px-1.5 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSeoItemId(item.id)}
                            title="เปิดช่องใส่เนื้อหาและตรวจโครงสร้าง SEO / AEO + คำผิด"
                            className={cn(
                              'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10.5px] font-semibold cursor-pointer transition-colors',
                              typeof item.seoScore === 'number'
                                ? item.seoScore >= 80
                                  ? 'bg-[#39B982]/16 text-[#238E60]'
                                  : item.seoScore >= 55
                                  ? 'bg-[#E9AC50]/18 text-[#B57B1F]'
                                  : 'bg-[#E87586]/16 text-[#C94B5F]'
                                : 'bg-[#FAF8FE] border border-[#E4DFF2] text-[#402D7F] hover:bg-[#F2EDFC]'
                            )}
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>
                              {typeof item.seoScore === 'number'
                                ? Math.round((item.seoScore + (item.aeoScore ?? item.seoScore)) / 2)
                                : 'SEO'}
                            </span>
                          </button>
                          <button
                            onClick={() =>
                              addContentItem({
                                ...item,
                                topic: `${item.topic} (สำเนา)`,
                                status: 'Planning',
                              })
                            }
                            className="p-1 rounded text-[#706C84] hover:bg-[#F2EDFC] hover:text-[#402D7F] cursor-pointer"
                            title="ทำซ้ำแถว"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteContentItem(item.id)}
                            className="p-1 rounded text-[#706C84] hover:bg-[#E87586]/15 hover:text-[#D44F64] cursor-pointer"
                            title="ลบแถว"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                <tr className="bg-[#F8F6FD] border-t-2 border-[#E7DFFC]">
                  <td className="py-2 px-2 text-center font-bold text-[#402D7F] border-r border-[#E6E1F2]">+</td>
                  {selectedWebsiteId === 'All' && (
                    <td className="px-3 text-[11.5px] text-[#402D7F] border-r border-[#E6E1F2] truncate">
                      {db.websites[0]?.domain.domainName}
                    </td>
                  )}
                  <td className="p-0 border-r border-[#E6E1F2]">
                    <input
                      aria-label="เพิ่มหัวข้อบทความใหม่"
                      value={quickTitle}
                      onChange={(e) => setQuickTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && quickTitle.trim()) handleQuickAddRow();
                      }}
                      placeholder="+ พิมพ์หัวข้อบทความใหม่ แล้วกด Enter..."
                      className="w-full h-9 px-3 bg-transparent text-[#28243A] placeholder:text-[#706C84] focus:bg-white focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#402D7F]"
                    />
                  </td>
                  <td className="p-0 border-r border-[#E6E1F2]">
                    <input
                      aria-label="วางลิงก์ Google Docs บทความใหม่"
                      value={quickDocUrl}
                      onChange={(e) => setQuickDocUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && quickTitle.trim()) handleQuickAddRow();
                      }}
                      placeholder="วางลิงก์ Google Docs (ถ้ามี)..."
                      className="w-full h-9 px-3 bg-transparent text-[#402D7F] placeholder:text-[#706C84] focus:bg-white focus:outline-none focus:ring-1 focus:ring-inset focus:ring-[#402D7F]"
                    />
                  </td>
                  <td colSpan={currentColumns.length + (selectedWebsiteId !== 'All' ? 2 : 1)} className="px-3 py-1.5">
                    <Button size="sm" onClick={() => handleQuickAddRow()}>
                      <Plus className="w-3.5 h-3.5" /> เพิ่มแถวใหม่
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 2: SEO & AEO ANALYTICS */}
      {tab === 'seo_aeo' && (
        <div className="space-y-5">
          {selectedWebsiteId === 'All' ? (
            <>
              <Card className="p-5">
                <h3 className="text-[16px] font-semibold flex items-center gap-2 mb-4">
                  <BarChart3 className="w-4.5 h-4.5 text-[#402D7F]" /> เปรียบเทียบสถิติ SEO & AEO แยกตามแบรนด์
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={brandStats.map((b) => ({
                        แบรนด์: b.brandName,
                        Traffic: b.traffic,
                        คลิก: b.clicks,
                      }))}
                      margin={{ top: 5, right: 15, left: -10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#F1EEF7" />
                      <XAxis dataKey="แบรนด์" tick={{ fontSize: 12, fill: '#28243A' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#77738A' }} />
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #ECE9F3', fontSize: 12 }} />
                      <Bar dataKey="Traffic" fill="#402D7F" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="คลิก" fill="#39B982" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#F8F6FD] border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                        <th className="py-3 px-4">แบรนด์ / เว็บไซต์</th>
                        <th className="py-3 px-4 text-center">เป้ารายปี (เขียน / เป้า)</th>
                        <th className="py-3 px-4 text-right">Organic Traffic</th>
                        <th className="py-3 px-4 text-right">คลิกรวม</th>
                        <th className="py-3 px-4 text-center">อันดับเฉลี่ย</th>
                        <th className="py-3 px-4 text-center">AI Visibility (AEO)</th>
                        <th className="py-3 px-4 text-right">เปิดดู</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                      {brandStats.map((b) => (
                        <tr key={b.websiteId} className="hover:bg-[#F8F6FD]/60">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              {b.brandLogo ? (
                                <img src={b.brandLogo} alt={b.brandName} className="h-7 w-7 rounded-lg object-cover border border-[#ECE9F3]" />
                              ) : (
                                <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: b.brandColor }} />
                              )}
                              <div>
                                <p className="font-semibold text-[#28243A]">{b.brandName}</p>
                                <p className="text-[11.5px] text-[#402D7F]">{b.domain}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center font-semibold">{b.written} / {b.annualTarget} เรื่อง</td>
                          <td className="py-3.5 px-4 text-right font-bold">{b.traffic.toLocaleString()}</td>
                          <td className="py-3.5 px-4 text-right">{b.clicks.toLocaleString()}</td>
                          <td className="py-3.5 px-4 text-center"><Badge tone="purple">#{b.avgRank || '—'}</Badge></td>
                          <td className="py-3.5 px-4 text-center"><Badge tone={b.avgAi >= 75 ? 'success' : 'warning'}>{b.avgAi}%</Badge></td>
                          <td className="py-3.5 px-4 text-right">
                            <Button size="sm" variant="secondary" onClick={() => navigate(`/content/${b.websiteId}`)}>
                              ดูรายเว็บ
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </>
          ) : (
            <Card className="overflow-hidden">
              <div className="px-5 py-3 bg-[#F8F6FD] border-b border-[#ECE9F3] flex items-center justify-between">
                <span className="text-[13.5px] font-semibold text-[#28243A]">
                  ตัวเลข SEO & AEO รายบทความ ({activeWebsite?.domain.domainName}) — คลิกแก้ตัวเลขได้ทันที
                </span>
                <Button size="sm" variant="outline" onClick={() => navigate('/content/all')}>
                  เปรียบเทียบทุกแบรนด์
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8F6FD]/60 border-b border-[#ECE9F3] text-[11.5px] font-semibold text-[#5E5A72]">
                      <th className="py-3 px-4">หัวข้อบทความ</th>
                      <th className="py-3 px-3 text-right w-28">Traffic</th>
                      <th className="py-3 px-3 text-right w-28">คลิก</th>
                      <th className="py-3 px-3 text-right w-24">CTR (%)</th>
                      <th className="py-3 px-3 text-center w-24">อันดับ Google</th>
                      <th className="py-3 px-3 text-center w-28">AI Visibility (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1EEF7] text-[13px]">
                    {filtered.map((c) => (
                      <tr key={c.id} className="hover:bg-[#FAF8FF]">
                        <td className="py-2.5 px-4 font-medium text-[#28243A] max-w-sm truncate">{c.topic}</td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            value={c.metrics.organicTraffic}
                            onChange={(e) =>
                              updateContentItem(c.id, {
                                metrics: { ...c.metrics, organicTraffic: Number(e.target.value) || 0 },
                              })
                            }
                            className="w-full h-8 px-2 text-right rounded border border-transparent hover:border-[#ECE9F3] focus:border-[#402D7F] focus:outline-none font-semibold"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            value={c.metrics.clicks}
                            onChange={(e) =>
                              updateContentItem(c.id, {
                                metrics: { ...c.metrics, clicks: Number(e.target.value) || 0 },
                              })
                            }
                            className="w-full h-8 px-2 text-right rounded border border-transparent hover:border-[#ECE9F3] focus:border-[#402D7F] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#39B982] font-semibold">{c.metrics.ctr}%</td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            value={c.metrics.keywordRank}
                            onChange={(e) =>
                              updateContentItem(c.id, {
                                metrics: { ...c.metrics, keywordRank: Number(e.target.value) || 0 },
                              })
                            }
                            className="w-full h-8 px-2 text-center rounded border border-transparent hover:border-[#ECE9F3] focus:border-[#402D7F] focus:outline-none text-[#312166] font-semibold"
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="number"
                            max={100}
                            min={0}
                            value={c.metrics.aiVisibility}
                            onChange={(e) =>
                              updateContentItem(c.id, {
                                metrics: { ...c.metrics, aiVisibility: Math.min(100, Number(e.target.value) || 0) },
                              })
                            }
                            className="w-full h-8 px-2 text-center rounded border border-transparent hover:border-[#ECE9F3] focus:border-[#402D7F] focus:outline-none font-semibold text-[#402D7F]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: CALENDAR */}
      {tab === 'calendar' && (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold">
                ปฏิทินเผยแพร่บทความ {activeWebsite ? `— ${activeWebsite.domain.domainName}` : '(ทุกเว็บไซต์)'}
              </h2>
              <p className="text-[12px] text-[#5E5A72]">แสดงกำหนดการลงบทความช่วง พ.ย. – ธ.ค. 2026</p>
            </div>
            <CalendarIcon className="w-4.5 h-4.5 text-[#402D7F]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-3">
            {calendarDates.map((dateStr) => {
              const items = filtered.filter((c) => c.publishDate === dateStr);
              const isToday = dateStr === '2026-11-27';
              return (
                <div
                  key={dateStr}
                  className={`min-h-[110px] p-2.5 rounded-[12px] border ${
                    isToday ? 'bg-[#F2EDFC]/70 border-[#402D7F]' : 'bg-[#F8F6FD]/60 border-[#ECE9F3]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[11px] font-semibold ${isToday ? 'text-[#312166]' : 'text-[#5E5A72]'}`}>
                      {formatDate(dateStr)}
                    </span>
                    {isToday && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#402D7F] text-white font-semibold">วันนี้</span>}
                  </div>
                  <div className="space-y-1.5">
                    {items.map((item) => (
                      <div key={item.id} className="p-2 rounded-lg bg-white border border-[#ECE9F3] text-[11.5px]">
                        <Badge tone={statusTone(item.status)} className="text-[9px] px-1.5 py-0 mb-1">
                          {STATUS_LABEL_TH[item.status]}
                        </Badge>
                        <p className="font-medium text-[#28243A] line-clamp-2 leading-tight">{item.topic}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {Modals}
    </div>
  );
};
