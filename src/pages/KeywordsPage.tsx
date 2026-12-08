import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Sparkles,
  Plus,
  Send,
  BookmarkPlus,
  BookmarkCheck,
  Loader2,
  Lightbulb,
  AlertTriangle,
  Trash2,
  ClipboardPaste,
  Copy,
  Check,
  ArrowUpRight,
  Flame,
} from 'lucide-react';
import { useAgency } from '@/store/AgencyContext';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
} from '@/components/ui';
import { cn, generateId } from '@/lib/utils';
import { BrandAvatar } from '@/components/BrandAvatar';
import {
  calculateQuickWinScore,
  classifyKeywordIntent,
  generateArticleTitleIdeas,
  loadKeywordBank,
  saveKeywordBank,
  type KeywordIntentType,
  type SavedKeywordIdea,
} from '@/lib/keywordPlanner';

interface LiveSuggestion {
  keyword: string;
  intent: KeywordIntentType;
  isAeoQuestion: boolean;
  sourceGroup: 'core' | 'aeo' | 'commercial';
}

const INTENT_META: Record<KeywordIntentType, { label: string; className: string }> = {
  AEO: { label: 'คำถาม AEO', className: 'bg-[#402D7F]/12 text-[#402D7F] border-[#402D7F]/25' },
  Commercial: { label: 'Commercial / ใกล้ซื้อ', className: 'bg-[#E9AC50]/16 text-[#B57B1F] border-[#E9AC50]/35' },
  Informational: { label: 'ความรู้ทั่วไป', className: 'bg-[#6D9CEB]/14 text-[#3A6EC4] border-[#6D9CEB]/30' },
};

export const KeywordsPage: React.FC = () => {
  const { db, canAccessClient, addContentItem, pushToast } = useAgency();
  const navigate = useNavigate();

  const contentWebsites = useMemo(
    () => db.websites.filter((w) => canAccessClient(w.clientId) && w.manageContent !== false),
    [db.websites, canAccessClient]
  );

  const [selectedWebsiteId, setSelectedWebsiteId] = useState<string>(() => contentWebsites[0]?.id ?? '');
  const [activeTab, setActiveTab] = useState<'discover' | 'bank'>('discover');

  // Ensure selectedWebsiteId stays valid
  useEffect(() => {
    if (!selectedWebsiteId && contentWebsites[0]) {
      setSelectedWebsiteId(contentWebsites[0].id);
    }
  }, [selectedWebsiteId, contentWebsites]);

  const activeWebsite = useMemo(
    () => contentWebsites.find((w) => w.id === selectedWebsiteId) ?? contentWebsites[0] ?? null,
    [contentWebsites, selectedWebsiteId]
  );

  // Live Google Suggest Discover state
  const [seedInput, setSeedInput] = useState('');
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [ideaError, setIdeaError] = useState('');
  const [suggestions, setSuggestions] = useState<LiveSuggestion[]>([]);
  const [intentFilter, setIntentFilter] = useState<'All' | KeywordIntentType>('All');

  // Saved Keyword Bank (persisted)
  const [bank, setBank] = useState<SavedKeywordIdea[]>(() => loadKeywordBank());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Title Ideas Modal
  const [titleModalKeyword, setTitleModalKeyword] = useState<string | null>(null);
  const [copiedTitleIdx, setCopiedTitleIdx] = useState<number | null>(null);

  useEffect(() => {
    saveKeywordBank(bank);
  }, [bank]);

  // Existing keywords/topics in the selected website (for Cannibalization / Duplicate warning)
  const existingArticleKeywords = useMemo(() => {
    if (!activeWebsite) return new Set<string>();
    const set = new Set<string>();
    db.contentItems
      .filter((c) => c.websiteId === activeWebsite.id)
      .forEach((c) => {
        if (c.targetKeyword?.trim()) set.add(c.targetKeyword.trim().toLowerCase());
        if (c.topic?.trim()) set.add(c.topic.trim().toLowerCase());
      });
    return set;
  }, [db.contentItems, activeWebsite]);

  const isDuplicateInSite = (kw: string): boolean => {
    const norm = kw.trim().toLowerCase();
    if (!norm) return false;
    if (existingArticleKeywords.has(norm)) return true;
    for (const existing of existingArticleKeywords) {
      if (existing.length >= 6 && (existing.includes(norm) || norm.includes(existing))) {
        return true;
      }
    }
    return false;
  };

  const handleFetchIdeas = async (e?: React.FormEvent, customSeed?: string) => {
    e?.preventDefault();
    const seed = (customSeed ?? seedInput).trim();
    if (!seed) return;
    if (customSeed) setSeedInput(customSeed);
    setLoadingIdeas(true);
    setIdeaError('');
    try {
      const res = await fetch(`/api/keyword-ideas?seed=${encodeURIComponent(seed)}`);
      const json = (await res.json()) as {
        ok: boolean;
        data?: { seed: string; suggestions: LiveSuggestion[] };
        error?: string;
      };
      if (!json.ok || !json.data) {
        setIdeaError(json.error || 'ไม่สามารถดึงไอเดียคีย์เวิร์ดได้');
        return;
      }
      setSuggestions(json.data.suggestions);
    } catch {
      setIdeaError('ไม่สามารถเชื่อมต่อระบบดึงคีย์เวิร์ดจาก Google ได้');
    } finally {
      setLoadingIdeas(false);
    }
  };

  const isSavedInBank = (kw: string) =>
    bank.some(
      (b) =>
        b.websiteId === (activeWebsite?.id ?? 'all') &&
        b.keyword.trim().toLowerCase() === kw.trim().toLowerCase()
    );

  const handleSaveToBank = (kw: string, intent?: KeywordIntentType) => {
    const siteId = activeWebsite?.id ?? 'all';
    if (isSavedInBank(kw)) return;
    const item: SavedKeywordIdea = {
      id: generateId('kw'),
      websiteId: siteId,
      keyword: kw.trim(),
      volume: null,
      kd: null,
      intent: intent ?? classifyKeywordIntent(kw),
      status: 'Saved',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setBank((prev) => [item, ...prev]);
    pushToast('เก็บคีย์เวิร์ดเข้าคลังแล้ว', kw.trim());
  };

  const handleSendToContent = (keyword: string, customTitle?: string, bankItemId?: string) => {
    if (!activeWebsite) {
      pushToast('กรุณาเลือกแบรนด์/เว็บไซต์ก่อน', undefined, 'warning');
      return;
    }
    const defaultWriter =
      db.employees.find((e) => e.department === 'SEO & Content')?.id ?? db.employees[0]?.id ?? '';
    const today = new Date().toISOString().slice(0, 10);
    const topic = customTitle?.trim() || keyword.trim();

    addContentItem({
      clientId: activeWebsite.clientId,
      websiteId: activeWebsite.id,
      articleType: 'New',
      topic,
      targetKeyword: keyword.trim(),
      objective: 'สร้างทราฟฟิก SEO / AEO จากคลังคีย์เวิร์ด',
      targetAudience: 'กลุ่มเป้าหมายหลัก',
      category: 'SEO',
      contentType: 'บทความ AEO / SEO',
      platform: activeWebsite.domain.domainName || activeWebsite.name,
      writerId: defaultWriter,
      publishDate: today,
      status: 'Planning',
      updateStatus: 'Up to date',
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

    if (bankItemId) {
      setBank((prev) =>
        prev.map((b) => (b.id === bankItemId ? { ...b, status: 'SentToContent' } : b))
      );
    }

    pushToast(
      'ส่งเข้าตารางบทความ AEO / SEO แล้ว',
      `${topic} → ${activeWebsite.domain.domainName || activeWebsite.name}`
    );
  };

  const handleBulkPasteKeywords = (e: React.FormEvent) => {
    e.preventDefault();
    const siteId = activeWebsite?.id ?? 'all';
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const today = new Date().toISOString().slice(0, 10);
    const added: SavedKeywordIdea[] = [];
    for (const line of lines) {
      const parts = line.split('\t').map((p) => p.trim());
      const kw = parts[0];
      if (!kw) continue;
      const rawVol = (parts[1] ?? '').replace(/,/g, '').trim();
      const rawKd = (parts[2] ?? '').trim();
      const volume = rawVol !== '' && !Number.isNaN(Number(rawVol)) ? Math.max(0, Number(rawVol)) : null;
      const kd = rawKd !== '' && !Number.isNaN(Number(rawKd)) ? Math.min(100, Math.max(0, Number(rawKd))) : null;
      added.push({
        id: generateId('kw'),
        websiteId: siteId,
        keyword: kw,
        volume,
        kd,
        intent: classifyKeywordIntent(kw),
        status: 'Saved',
        createdAt: today,
      });
    }

    setBank((prev) => [...added, ...prev]);
    setBulkOpen(false);
    setBulkText('');
    setActiveTab('bank');
    pushToast(`นำเข้าคลังคีย์เวิร์ดสำเร็จ ${added.length} คำ`, 'คำนวณคะแนน Quick Win ให้แล้ว');
  };

  const filteredSuggestions = useMemo(
    () =>
      suggestions.filter((s) => intentFilter === 'All' || s.intent === intentFilter),
    [suggestions, intentFilter]
  );

  const siteBank = useMemo(() => {
    const list = activeWebsite
      ? bank.filter((b) => b.websiteId === activeWebsite.id || b.websiteId === 'all')
      : bank;
    return list
      .map((item) => ({
        ...item,
        scoring: calculateQuickWinScore({
          keyword: item.keyword,
          volume: item.volume,
          kd: item.kd,
          intent: item.intent,
        }),
      }))
      .sort((a, b) => (b.scoring.score ?? -1) - (a.scoring.score ?? -1));
  }, [bank, activeWebsite]);

  const titleIdeas = useMemo(
    () => (titleModalKeyword ? generateArticleTitleIdeas(titleModalKeyword) : []),
    [titleModalKeyword]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="ช่วยคิดและวางแผนคีย์เวิร์ด (SEO / AEO)"
        description="ดึงคำค้นหาจริงจาก Google ภาษาไทย คิดหัวข้อบทความ คัดกรอง Quick Win และส่งเข้าตารางบทความได้ใน 1 คลิก"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeWebsite && (
              <Button variant="outline" onClick={() => navigate(`/content/${activeWebsite.id}`)}>
                ไปตารางบทความ <ArrowUpRight className="w-4 h-4" />
              </Button>
            )}
            <Button variant="secondary" onClick={() => setBulkOpen(true)}>
              <ClipboardPaste className="w-4 h-4" /> วางคีย์เวิร์ด + Volume/KD
            </Button>
          </div>
        }
      />

      {/* Brand Selector + Tab Switcher */}
      <Card className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <Tabs
          active={activeTab}
          onChange={(id) => setActiveTab(id as 'discover' | 'bank')}
          tabs={[
            { id: 'discover', label: 'ค้นหาไอเดียจาก Google จริง', count: suggestions.length || undefined },
            { id: 'bank', label: 'คลังคีย์เวิร์ด & Quick Win', count: siteBank.length },
          ]}
        />

        <div className="flex items-center gap-2">
          {activeWebsite && (
            <BrandAvatar
              client={db.clients.find((c) => c.id === activeWebsite.clientId)}
              fallbackName={activeWebsite.name}
              size="sm"
            />
          )}
          <span className="text-[12px] font-semibold text-[#5E5A72] whitespace-nowrap">แบรนด์เป้าหมาย:</span>
          <Select
            value={selectedWebsiteId}
            onChange={(e) => setSelectedWebsiteId(e.target.value)}
            className="w-full sm:w-64 h-9 text-[12.5px]"
          >
            {contentWebsites.length === 0 ? (
              <option value="">ยังไม่มีแบรนด์ทำบทความ</option>
            ) : (
              contentWebsites.map((w) => {
                const client = db.clients.find((c) => c.id === w.clientId);
                return (
                  <option key={w.id} value={w.id}>
                    {client?.brandName ? `${client.brandName} · ` : ''}
                    {w.domain.domainName || w.name}
                  </option>
                );
              })
            )}
          </Select>
        </div>
      </Card>

      {/* ====================================================================
          TAB 1: LIVE GOOGLE SUGGEST KEYWORD & AEO EXPANDER
         ==================================================================== */}
      {activeTab === 'discover' && (
        <div className="space-y-4">
          <Card className="p-5 bg-gradient-to-br from-[#FAF8FE] via-white to-[#F4EFFC] border-[#E7DFFC] space-y-3.5">
            <form onSubmit={(e) => handleFetchIdeas(e)} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#706C84] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={seedInput}
                  onChange={(e) => setSeedInput(e.target.value)}
                  placeholder="พิมพ์คำตั้งต้น เช่น ยาคุมรักษาสิว, ฟิลเลอร์ปาก, รถยนต์ไฟฟ้า, รับทำเว็บไซต์..."
                  className="pl-10 h-11 bg-white text-[13.5px]"
                />
              </div>
              <Button type="submit" disabled={loadingIdeas} className="h-11 px-5 shrink-0">
                {loadingIdeas ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {loadingIdeas ? 'กำลังดึงจาก Google...' : 'ดึงคีย์เวิร์ดจาก Google'}
              </Button>
            </form>

            {/* Quick Example Chips */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#5E5A72]">
              <span>ลองกดดูตัวอย่าง:</span>
              {['ยาคุมรักษาสิว', 'ฟิลเลอร์ใต้ตา', 'ทำ SEO คืออะไร', 'รถ EV 2026'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => handleFetchIdeas(undefined, ex)}
                  className="px-2.5 py-0.5 rounded-full bg-white border border-[#E4DFF2] text-[#402D7F] hover:bg-[#F2EDFC] font-medium cursor-pointer transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>

            {ideaError && (
              <div className="p-3 rounded-xl bg-[#FFF5F7] border border-[#F5C6D0] text-[#C94B5F] text-[12.5px]">
                {ideaError}
              </div>
            )}
          </Card>

          {suggestions.length > 0 && (
            <Card className="p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1EEF7]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(
                    [
                      { id: 'All', label: 'ทั้งหมด', count: suggestions.length },
                      { id: 'AEO', label: 'คำถาม AEO', count: suggestions.filter((s) => s.intent === 'AEO').length },
                      { id: 'Commercial', label: 'Commercial / ใกล้ซื้อ', count: suggestions.filter((s) => s.intent === 'Commercial').length },
                      { id: 'Informational', label: 'ความรู้ทั่วไป', count: suggestions.filter((s) => s.intent === 'Informational').length },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setIntentFilter(f.id)}
                      className={cn(
                        'px-3 py-1 rounded-full text-[12px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-1.5',
                        intentFilter === f.id
                          ? 'bg-[#402D7F] text-white border-[#402D7F]'
                          : 'bg-white text-[#5E5A72] border-[#E4DFF2] hover:border-[#402D7F]/40'
                      )}
                    >
                      <span>{f.label}</span>
                      <span className={cn('text-[10.5px] px-1.5 rounded-full', intentFilter === f.id ? 'bg-white/20 text-white' : 'bg-[#F3F0FA] text-[#5E5A72]')}>
                        {f.count}
                      </span>
                    </button>
                  ))}
                </div>
                <span className="text-[12px] text-[#5E5A72]">พบ {filteredSuggestions.length} คำค้นหาจริงจาก Google</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredSuggestions.map((s) => {
                  const dup = isDuplicateInSite(s.keyword);
                  const saved = isSavedInBank(s.keyword);
                  const meta = INTENT_META[s.intent];
                  return (
                    <div
                      key={s.keyword}
                      className="p-3.5 rounded-[12px] border border-[#ECE9F3] bg-white hover:border-[#402D7F]/45 transition-all flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-bold text-[#28243A] leading-snug">{s.keyword}</p>
                          <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                            <span className={cn('px-2 py-0.5 rounded-full text-[10.5px] font-semibold border', meta.className)}>
                              {meta.label}
                            </span>
                            {dup && (
                              <span
                                title="พบคำที่คล้ายกันในตารางบทความของแบรนด์นี้แล้ว"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#E87586]/14 text-[#C94B5F] border border-[#E87586]/30"
                              >
                                <AlertTriangle className="w-3 h-3" /> เคยเขียนแล้ว
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2 border-t border-[#F5F2FA]">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setTitleModalKeyword(s.keyword)}
                          className="text-[11.5px]"
                        >
                          <Lightbulb className="w-3.5 h-3.5 text-[#E9AC50]" /> คิดหัวข้อ
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={saved}
                          onClick={() => handleSaveToBank(s.keyword, s.intent)}
                          className="text-[11.5px]"
                        >
                          {saved ? <BookmarkCheck className="w-3.5 h-3.5 text-[#39B982]" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                          {saved ? 'เก็บแล้ว' : 'เก็บเข้าคลัง'}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleSendToContent(s.keyword)}
                          className="ml-auto text-[11.5px]"
                        >
                          <Send className="w-3.5 h-3.5" /> ส่งไปเขียน
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 2: KEYWORD BANK & QUICK WIN PRIORITY PLANNER
         ==================================================================== */}
      {activeTab === 'bank' && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 bg-[#FAF8FE] border-b border-[#ECE9F3] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#E9AC50]" />
              <span className="text-[13.5px] font-bold text-[#28243A]">
                คลังคีย์เวิร์ดที่คัดไว้ ({siteBank.length} คำ · เรียงตามคะแนน Quick Win)
              </span>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setBulkOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> วางหลายคำพร้อม Volume / KD
            </Button>
          </div>

          {siteBank.length === 0 ? (
            <div className="p-10 text-center space-y-2.5">
              <p className="text-[14px] font-semibold text-[#28243A]">ยังไม่มีคีย์เวิร์ดในคลังของแบรนด์นี้</p>
              <p className="text-[12.5px] text-[#5E5A72]">
                ค้นหาจากแท็บ "ค้นหาไอเดียจาก Google จริง" แล้วกดเก็บเข้าคลัง หรือกด "วางคีย์เวิร์ด + Volume/KD" จาก Google Keyword Planner / Ahrefs
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-[#F6F2FD] text-[#312166] border-b border-[#E5DFF5] text-[11.5px]">
                    <th className="px-4 py-2.5 font-semibold">คีย์เวิร์ด</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-28">Volume</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-24">KD (0–100)</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-36">Intent</th>
                    <th className="px-3 py-2.5 font-semibold text-center w-36">Priority</th>
                    <th className="px-4 py-2.5 font-semibold text-right w-56">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1EEF7] bg-white">
                  {siteBank.map((item) => {
                    const dup = isDuplicateInSite(item.keyword);
                    const meta = INTENT_META[item.intent];
                    return (
                      <tr key={item.id} className="hover:bg-[#FAF8FE]">
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-[#28243A]">{item.keyword}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {item.status === 'SentToContent' && (
                              <Badge tone="success">ส่งเข้าตารางบทความแล้ว</Badge>
                            )}
                            {dup && item.status !== 'SentToContent' && (
                              <span className="text-[10.5px] text-[#C94B5F] font-semibold">⚠ คล้ายบทความเดิม</span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Input
                            type="number"
                            min={0}
                            value={item.volume ?? ''}
                            placeholder="ใส่ Vol"
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              const val = raw === '' ? null : Math.max(0, Number(raw) || 0);
                              setBank((prev) => prev.map((b) => (b.id === item.id ? { ...b, volume: val } : b)));
                            }}
                            className="h-8 text-center text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={item.kd ?? ''}
                            placeholder="ใส่ KD"
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              const val = raw === '' ? null : Math.min(100, Math.max(0, Number(raw) || 0));
                              setBank((prev) => prev.map((b) => (b.id === item.id ? { ...b, kd: val } : b)));
                            }}
                            className="h-8 text-center text-[12px]"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={cn('px-2 py-0.5 rounded-full text-[10.5px] font-semibold border whitespace-nowrap', meta.className)}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold',
                              item.scoring.tier === 'quick_win' && 'bg-[#39B982]/16 text-[#238E60]',
                              item.scoring.tier === 'good' && 'bg-[#402D7F]/12 text-[#402D7F]',
                              item.scoring.tier === 'later' && 'bg-[#F3F0FA] text-[#706C84]',
                              item.scoring.tier === 'pending' && 'bg-[#FAF8FE] text-[#8B86A0] border border-dashed border-[#DCD4F0] font-medium'
                            )}
                          >
                            {item.scoring.score !== null ? `${item.scoring.label} (${item.scoring.score})` : item.scoring.label}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setTitleModalKeyword(item.keyword)}
                              title="ช่วยคิดหัวข้อบทความ"
                            >
                              <Lightbulb className="w-3.5 h-3.5 text-[#E9AC50]" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleSendToContent(item.keyword, undefined, item.id)}
                            >
                              <Send className="w-3.5 h-3.5" /> ส่งไปเขียน
                            </Button>
                            <button
                              type="button"
                              onClick={() => setBank((prev) => prev.filter((b) => b.id !== item.id))}
                              className="p-1.5 rounded-lg text-[#8B86A0] hover:text-[#C94B5F] hover:bg-[#FFF5F7] cursor-pointer"
                              title="ลบออกจากคลัง"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {/* Title Idea Generator Modal */}
      <Modal
        open={Boolean(titleModalKeyword)}
        onClose={() => setTitleModalKeyword(null)}
        title="ช่วยคิดหัวข้อบทความ SEO / AEO"
        subtitle={titleModalKeyword ? `คีย์เวิร์ดหลัก: "${titleModalKeyword}" — กดส่งไปสร้างแถวบทความได้เลย` : undefined}
        size="lg"
      >
        <div className="space-y-2.5">
          {titleIdeas.map((idea, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-[12px] border border-[#ECE9F3] bg-[#FAF8FE]/70 hover:border-[#402D7F]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="text-[10.5px] font-bold text-[#402D7F]">{idea.style}</span>
                <p className="text-[13.5px] font-bold text-[#28243A] mt-0.5">{idea.title}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(idea.title);
                      setCopiedTitleIdx(idx);
                      setTimeout(() => setCopiedTitleIdx(null), 1500);
                    } catch {
                      // ignore
                    }
                  }}
                >
                  {copiedTitleIdx === idx ? <Check className="w-3.5 h-3.5 text-[#39B982]" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (titleModalKeyword) {
                      handleSendToContent(titleModalKeyword, idea.title);
                      setTitleModalKeyword(null);
                    }
                  }}
                >
                  <Send className="w-3.5 h-3.5" /> ใช้หัวข้อนี้
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Bulk Paste Keywords + Volume / KD Modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="วางคีย์เวิร์ดหลายคำพร้อม Volume & KD"
        subtitle="ก๊อปปี้จาก Google Keyword Planner / Ahrefs / Google Sheets (คั่นด้วย Tab: คีย์เวิร์ด ⇥ Volume ⇥ KD)"
        size="lg"
      >
        <form onSubmit={handleBulkPasteKeywords} className="space-y-4">
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={8}
            required
            placeholder={'ตัวอย่าง (1 บรรทัด = 1 คีย์เวิร์ด):\nกินยาคุมรักษาสิว สิวเห่อ ปกติไหม\t1200\t14\nคลินิกรักษาสิว ราคา\t2400\t28\nฟิลเลอร์ใต้ตา กี่วันเข้าที่\t880\t18'}
            className="w-full rounded-[12px] border border-[#E4DFF2] bg-[#FAF8FE] p-3 text-[13px] text-[#28243A] focus:outline-none focus:border-[#402D7F]"
          />
          <div className="flex items-center justify-between pt-2 border-t border-[#F1EEF7]">
            <span className="text-[12px] text-[#5E5A72]">
              ตรวจพบ <strong className="text-[#402D7F]">{bulkText.split(/\r?\n/).filter((l) => l.trim()).length}</strong> คีย์เวิร์ด
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setBulkOpen(false)}>ยกเลิก</Button>
              <Button type="submit">นำเข้าและคำนวณ Quick Win</Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
